package com.khushu.silence

import android.app.AlarmManager
import android.app.AutomaticZenRule
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.SharedPreferences
import android.net.Uri
import android.os.Build
import android.service.notification.Condition
import android.service.notification.ZenPolicy

private const val START = "com.khushu.app.START"
private const val RETRY = "com.khushu.app.RETRY"
private const val END = "com.khushu.app.END"
private val lock = Any()

// All receivers and bridge calls share the default process and this single writer.
internal class Scheduler(private val context: Context) {
  private val store = context.getSharedPreferences("quiet.v1", Context.MODE_PRIVATE)
  private val nm = context.getSystemService(NotificationManager::class.java)
  private val alarms = context.getSystemService(AlarmManager::class.java)
  private val component = ComponentName(context, RuleActivity::class.java)
  private val condition = Uri.parse("condition://${context.packageName}/test")
  private val policy get() = nm.isNotificationPolicyAccessGranted
  private val exact get() = Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()
  private val id get() = store.getString("id", null)
  private fun time(key: String) = store.getLong(key, 0)
  private val revision get() = time("revision")
  private val window get() = Window(time("start"), time("end"), store.getBoolean("cancel", false))
  private fun save(edit: SharedPreferences.Editor) { check(edit.commit()) }
  private fun now() = System.currentTimeMillis()
  private var error: String? = null
  private var state = "unknown"
  private var exceptions = true

  private fun pending(action: String): PendingIntent {
    val intent = Intent(context, BoundaryReceiver::class.java).setAction(action)
      .putExtra("revision", revision)
    return PendingIntent.getBroadcast(context, revision.toInt(), intent,
      PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
  }

  private fun arm(action: String, at: Long) {
    alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending(action))
  }

  private fun createRule() {
    val settings = ZenPolicy.Builder().disallowAllSounds().allowAlarms(true).allowMedia(true).build()
    val rule = AutomaticZenRule("Khushu", null, component, condition, settings,
      NotificationManager.INTERRUPTION_FILTER_PRIORITY, true)
    val key = checkNotNull(nm.addAutomaticZenRule(rule))
    save(store.edit().putString("id", key))
  }

  private fun observed(key: String): String {
    if (Build.VERSION.SDK_INT < 35) return "unknown"
    return when (nm.getAutomaticZenRuleState(key)) {
      Condition.STATE_TRUE -> "active"
      Condition.STATE_FALSE -> "inactive"
      else -> "unknown"
    }
  }

  private fun inspect(key: String): Boolean {
    val rule = nm.automaticZenRules[key]
    if (rule == null || rule.configurationActivity != component || rule.conditionId != condition) {
      state = "missing"
      error = "removed"
      return false
    }
    if (!rule.isEnabled) {
      state = "disabled"
      error = "disabled"
      return false
    }
    val settings = rule.zenPolicy
    exceptions = rule.interruptionFilter != NotificationManager.INTERRUPTION_FILTER_PRIORITY ||
      settings?.priorityCategoryCalls != ZenPolicy.STATE_DISALLOW ||
      settings.priorityCategoryRepeatCallers != ZenPolicy.STATE_DISALLOW
    state = observed(key)
    return true
  }

  private fun request(key: String, active: Boolean) {
    val target = if (active) "active" else "inactive"
    if (state != target) {
      nm.setAutomaticZenRuleState(key, Condition(condition, "Khushu",
        if (active) Condition.STATE_TRUE else Condition.STATE_FALSE))
      state = observed(key)
    }
    val field = if (active) "on" else "off"
    if (state == target && time(field) == 0L) save(store.edit().putLong(field, now()))
    if (state != target) error = "unverified"
  }

  private fun reconcile() {
    val w = window
    val key = id
    if (key == null) { state = "none"; return }
    if (!policy) { error = "access"; return }
    if (!inspect(key)) return
    if (store.getBoolean("finished", false) || revision == 0L) {
      if (window.cancelled && state == "active") request(key, false)
      return
    }
    if (w.phase(now()) == Phase.RELEASE) {
      // Keep one bounded fallback if the release command fails or cannot be observed.
      if (state != "inactive" && time("retry") == 0L) {
        val at = now() + 120_000
        try {
          alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending(RETRY))
          save(store.edit().putLong("retry", at))
        } catch (_: Exception) {
          error = "failed"
        }
      }
      request(key, false)
      if (state == "inactive") {
        alarms.cancel(pending(RETRY))
        alarms.cancel(pending(START))
        alarms.cancel(pending(END))
        save(store.edit().putBoolean("finished", true))
      }
      return
    }
    if (!exact) {
      request(key, false)
      error = "access"
      return
    }
    // Recovery must be accepted before either an activation or a start wakeup.
    val phase = try {
      w.prepare(::now, { arm(END, it) }, { arm(START, it) })
    } catch (failure: Exception) {
      save(store.edit().putBoolean("cancel", true))
      request(key, false)
      throw failure
    }
    if (phase != Phase.APPLY) {
      if (phase == Phase.RELEASE || state == "active" || store.getBoolean("applied", false)) {
        request(key, false)
      }
      return
    }
    // Don't override a manual deactivation following a successful activation.
    if (state == "inactive" && time("on") != 0L) {
      save(store.edit().putBoolean("cancel", true))
      request(key, false)
      return
    }
    save(store.edit().putBoolean("applied", true))
    request(key, now() < w.end)
  }

  fun run(replacement: Window? = null, cancel: Boolean = false,
          expected: Long? = null, event: String? = null): Map<String, Any?> = synchronized(lock) {
    val receivedAt = now()
    if (expected != null && revision != expected) return@synchronized emptyMap()
    try {
      if (event == START || event == END) {
        val field = if (event == START) "startEvent" else "endEvent"
        if (time(field) == 0L) save(store.edit().putLong(field, receivedAt))
      }
      if (cancel && id != null) save(store.edit().putBoolean("cancel", true))
      if (replacement != null) {
        when {
          !replacement.valid(now()) -> error = "invalid"
          !policy || !exact -> error = "access"
          revision > 0 && window.phase(now()) != Phase.RELEASE -> error = "busy"
          else -> {
            if (id == null) createRule()
            val key = checkNotNull(id)
            if (inspect(key)) {
              if (state == "active") error = "busy"
              else {
                val next = revision + 1
                save(store.edit().clear().putString("id", key).putLong("revision", next)
                  .putLong("start", replacement.start).putLong("end", replacement.end))
                check(revision == next && window == replacement)
              }
            }
          }
        }
      }
      if (error == null) reconcile()
    } catch (_: SecurityException) {
      error = "access"
    } catch (_: Exception) {
      error = "failed"
    }
    if (error != null) store.edit().putString("lastIssue", error).apply()
    mapOf("policy" to policy, "exact" to exact, "state" to state, "error" to error,
      "asOf" to now().toDouble(),
      "exceptions" to exceptions, "lastIssue" to store.getString("lastIssue", null),
      "cancelled" to window.cancelled, "revision" to revision.toDouble(),
      "start" to time("start").toDouble(), "end" to time("end").toDouble(),
      "on" to time("on").toDouble(), "off" to time("off").toDouble(),
      "startEvent" to time("startEvent").toDouble(), "endEvent" to time("endEvent").toDouble())
  }
}
