package com.khushu.silence

import org.json.JSONObject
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
private const val FALLBACK = "com.khushu.app.FALLBACK"
private val lock = Any()

// All receivers and bridge calls share the default process and this single writer.
internal class Scheduler(private val context: Context, private val recoveryEnd: Long? = null) {
  private val store = context.getSharedPreferences("quiet.v1", Context.MODE_PRIVATE)
  private val nm = context.getSystemService(NotificationManager::class.java)
  private val alarms = context.getSystemService(AlarmManager::class.java)
  private val component = ComponentName(context, RuleActivity::class.java)
  private val condition = Uri.parse("condition://${context.packageName}/test")
  private val policy get() = nm.isNotificationPolicyAccessGranted
  private val exact get() = Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms()
  private val id get() = store.getString("id", null)
  private fun time(key: String) = store.getLong(key, 0)
  private val cutoff get() = maxOf(time("suppressed"), time("pauseUntil"))
  private val revision get() = time("revision")
  private val window get() = Window(time("start"), time("end"), store.getBoolean("cancel", false))
  private fun save(edit: SharedPreferences.Editor) { check(edit.commit()) }
  private fun now() = System.currentTimeMillis()
  private var error: String? = null
  private var state = "unknown"
  private var exceptions = true
  // Evidence for this snapshot only. Never infer an applied state from the clock.
  private var historyEvent: HistoryEvent? = null
  private var originalWindow: Window? = null
  private var requestedState: String? = null

  private fun pending(action: String, rev: Long = revision, slot: Int = 0): PendingIntent {
    val intent = Intent(context, BoundaryReceiver::class.java).setAction(action)
      .putExtra("revision", rev)
    if (slot > 0) intent.identifier = "daily-start-$slot"
    return PendingIntent.getBroadcast(context, rev.toInt(), intent,
      PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
  }

  private fun arm(action: String, at: Long) {
    alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending(action))
  }

  // Android 12+ can remove every exact alarm and kill the process on revocation.
  // Keep a separate inexact wakeup only while our rule may be active.
  private fun protectAccessLoss(end: Long) {
    if (Build.VERSION.SDK_INT >= 31) {
      // Give the ordinary end receiver time to cancel this before it wakes the phone.
      alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, end + 5_000L, pending(FALLBACK))
      // Job quotas or a missing service must not break ordinary silence.
      runCatching { ReleaseJob.schedule(context, revision, end) }
    }
  }

  private fun cancelFallback() {
    if (Build.VERSION.SDK_INT >= 31) {
      alarms.cancel(pending(FALLBACK))
      // A running recovery job finishes itself after the release is committed.
      if (recoveryEnd == null) runCatching { ReleaseJob.cancel(context) }
    }
  }

  private fun cancelStarts(rev: Long = revision) {
    for (slot in 0 until START_SLOTS) alarms.cancel(pending(START, rev, slot))
  }

  private fun scheduleStarts(coverage: Coverage, at: Long, rev: Long = revision, after: Long = cutoff) {
    val starts = coverage.upcomingStarts(at, after)
    for (slot in 0 until START_SLOTS) {
      val token = pending(START, rev, slot)
      val start = starts.getOrNull(slot)
      if (start == null) alarms.cancel(token)
      else alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, start, token)
    }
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
      requestedState = target
      if (source != null && (active || store.getBoolean("applied", false) ||
          store.getBoolean("activating", false) || state == "active")) {
        store.edit().putLong(if (active) "startRequest" else "endRequest", now()).apply()
      }
      state = observed(key)
    }
    val field = if (active) "on" else "off"
    if (state == target && time(field) == 0L) save(store.edit().putLong(field, now()))
    if (state != target && error == null) error = "unverified"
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
          cancelFallback()
        } catch (_: Exception) {
          error = "failed"
        }
      }
      request(key, false)
      if (state == "inactive") {
        cancelFallback()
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
    protectAccessLoss(w.end)
    save(store.edit().putBoolean("applied", true))
    request(key, now() < w.end)
  }

  private val source get() = store.getString("daily", null)
  private val dailyEnabled get() = store.getBoolean("enabled", false)

  // Arm the first boundary under a new revision before retiring the old one.
  private fun publish(review: String) {
    val payload = JSONObject(review)
    // Inline edits may only replace the exact enabled snapshot the editor saw.
    val editing = payload.has("editingRevision")
    val raw = payload.getString("source")
    val daily = Daily(raw)
    val at = now()
    if (dailyEnabled && time("pauseUntil") > at) { error = "busy"; return }
    daily.verify(payload, at)
    val coverage = daily.resolve(at)
    val suppressed = time("suppressed")
    val next = requireNotNull(coverage.next(at, suppressed))
    if (!policy || !exact) { error = "access"; return }
    if ((source == null && revision > 0 && window.phase(at) != Phase.RELEASE) ||
        (source != null && store.getBoolean("applied", false))) {
      error = "busy"; return
    }
    if (editing && id == null) {
      error = "busy"; return
    }
    if (id == null) createRule()
    val key = checkNotNull(id)
    if (!inspect(key)) return
    if (state == "active") { error = "busy"; return }
    if (editing && !window.canEditDaily(
        now(), dailyEnabled, revision, payload.getLong("editingRevision"),
        daily.city == store.getString("city", null), store.getBoolean("activating", false), next.start
      )) {
      error = "busy"; return
    }
    install(key, raw, daily, coverage, next, at, suppressed, 0L, null)
  }

  private fun changePause(choice: PauseChoice) {
    val raw = source
    val key = id
    if (!dailyEnabled || raw == null || key == null || store.getBoolean("applied", false) ||
        store.getBoolean("activating", false)) { error = "busy"; return }
    if (!policy || !exact) { error = "access"; return }
    if (!inspect(key)) return
    if (state == "active") { error = "busy"; return }
    val daily = Daily(raw)
    val at = now()
    val ended = time("suppressed")
    val until = daily.pauseUntil(choice, at, revision, ended, time("pauseUntil"))
    if (until == null) { error = "busy"; return }
    val after = maxOf(ended, until)
    val coverage = daily.resolve(at, after)
    val next = requireNotNull(coverage.next(at, after))
    install(key, raw, daily, coverage, next, at, ended, until, choice)
  }

  // Stage a new revision before retiring any previously armed boundaries.
  private fun install(key: String, raw: String, daily: Daily, coverage: Coverage, next: Session,
                      at: Long, suppressed: Long, until: Long, choice: PauseChoice?) {
    val old = revision
    val rev = old + 1
    try {
      alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next.end, pending(END, rev))
      scheduleStarts(coverage, at, rev, maxOf(until, suppressed))
      if (choice != null && choice.mode != "resume") require(now() < choice.start)
    } catch (failure: Exception) {
      cancelStarts(rev)
      alarms.cancel(pending(END, rev))
      throw failure
    }
    save(store.edit().clear().putString("id", key).putLong("revision", rev)
      .putLong("pauseUntil", until).putString("pauseMode", if (until > 0) choice?.mode else null)
      .putString("daily", raw).putString("city", daily.city).putBoolean("enabled", true).putLong("suppressed", suppressed)
      .putString("sessions", coverage.json()).putString("through", coverage.through.toString())
      .putLong("start", next.start).putLong("end", next.end))
    check(revision == rev && source == raw && store.getString("sessions", null) == coverage.json())
    cancelStarts(old)
    for (name in listOf(END, RETRY, FALLBACK)) alarms.cancel(pending(name, old))
  }

  private fun releaseDaily(key: String, event: String?) {
    if (state != "inactive" && event != RETRY && time("retry") == 0L) {
      val at = now() + 120000
      try {
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pending(RETRY))
        save(store.edit().putLong("retry", at))
        cancelFallback()
      } catch (_: Exception) {
        error = "failed"
      }
    }
    val issue = error
    request(key, false)
    // Reconciliation can already have advanced the stored window by this point.
    originalWindow?.let { previous ->
      val at = if (requestedState == "inactive") time("endRequest") else now()
      historyEvent = HistoryEvent(revision, previous.start, previous.end, false, at, state == "inactive")
    }
    if (issue != null) error = issue
    if (state == "inactive") {
      cancelFallback()
      alarms.cancel(pending(RETRY))
      alarms.cancel(pending(END))
      save(store.edit().remove("retry").remove("releasePending").remove("activating").putBoolean("applied", false))
    } else if (requestedState == "inactive" && Build.VERSION.SDK_INT < 35) {
      // Retain recovery information, but allow the next independent session.
      save(store.edit().remove("activating").putBoolean("applied", false).putBoolean("releasePending", true))
    }
  }

  private fun activate(key: String, next: Session, event: String?) {
    if (!next.protectEnd(::now, { arm(END, it) }, { arm(RETRY, it) }, ::protectAccessLoss)) {
      releaseDaily(key, event)
      arm(START, now() + 1000)
      return
    }
    // An interrupted write/request pair must be retried on the next reconciliation.
    save(store.edit().putBoolean("activating", true).remove("retry").remove("releasePending"))
    if (now() !in next.start until next.end) {
      releaseDaily(key, event)
      arm(START, now() + 1000)
      return
    }
    request(key, true)
    val at = if (requestedState == "active") time("startRequest") else now()
    historyEvent = HistoryEvent(revision, next.start, next.end, true, at, state == "active")
    save(store.edit().putBoolean("applied", true).remove("activating"))
    // Keep the prearmed RETRY until releaseDaily cancels or replaces it.
  }

  private fun reconcileDaily(raw: String, event: String?) {
    val key = checkNotNull(id)
    if (!policy) { error = "access"; return }
    if (!inspect(key)) return
    val applied = store.getBoolean("applied", false) || store.getBoolean("activating", false)
    if (applied || state == "active") originalWindow = window
    var recover = applied || state == "active" ||
      (store.getBoolean("releasePending", false) && (event == RETRY || !dailyEnabled))
    if (!dailyEnabled || !exact) {
      if (recover || (!dailyEnabled && state == "unknown" && event == null)) releaseDaily(key, event)
      if (dailyEnabled && !exact) error = "access"
      return
    }
    try {
      // An alarm may cold-start a process that the device immediately cleans up.
      // Use the committed first interval without calculating ten days of solar times.
      val w = window
      if (event == START && w.fastStart(now(), cutoff, applied)) {
        activate(key, Session(w.start, w.end, emptyList()), event)
        return
      }
      // Release before expensive calculations at the expected end. A late end
      // that overlaps another period must first resolve the current schedule.
      if ((event == END || event == RETRY) && recover && w.end <= now() &&
          now() < time("followingStart") && time("followingStart") > w.end) {
        releaseDaily(key, event)
        recover = false
      }
      val daily = Daily(raw)
      val at = now()
      val coverage = daily.resolve(at, cutoff)
      // Respect a user switching off an already observed active rule.
      if (applied && state == "inactive" && time("on") > 0 && at < window.end) {
        save(store.edit().putLong("suppressed", window.end))
      }
      val next = requireNotNull(coverage.next(at, cutoff))
      val current = next.start <= at
      val changed = next.start != window.start || next.end != window.end
      val following = coverage.sessions.firstOrNull { it.start > next.end }
      val edit = store.edit().putString("sessions", coverage.json())
        .putLong("followingStart", following?.start ?: 0L)
        .putString("through", coverage.through.toString())
        .putBoolean("conflict", coverage.clockConflict)
        .putString("contributors", next.ids.joinToString(","))
        .putLong("start", next.start).putLong("end", next.end)
      if (changed) edit.remove("on").remove("off")
      if (!changed && state == "active" && applied && time("on") == 0L) edit.putLong("on", at)
      save(edit)
      if (current) {
        if (!applied || changed || state == "inactive" || store.getBoolean("activating", false) ||
            event == Intent.ACTION_BOOT_COMPLETED || event == Intent.ACTION_MY_PACKAGE_REPLACED) {
          activate(key, next, event)
        } else {
          arm(END, next.end)
          // Job delays count elapsed time, whereas prayer boundaries use wall time.
          if (event == Intent.ACTION_TIME_CHANGED && Build.VERSION.SDK_INT >= 31) {
            runCatching { ReleaseJob.schedule(context, revision, next.end) }
          }
        }
      } else {
        if (recover) releaseDaily(key, event)
        // Protect the first end even if the start process is interrupted.
        arm(END, next.end)
      }
      scheduleStarts(coverage, at)
    } catch (failure: Exception) {
      // Never let a bad calculation or a failed end alarm strand an active rule.
      if (recover || store.getBoolean("applied", false) || store.getBoolean("activating", false)) {
        releaseDaily(key, event)
      }
      throw failure
    }
  }

  fun run(replacement: Window? = null, cancel: Boolean = false,
          expected: Long? = null, event: String? = null,
          pause: PauseChoice? = null, review: String? = null, disable: Boolean = false, stopEnd: Long? = null): Map<String, Any?> = synchronized(lock) {
    historyEvent = null
    originalWindow = null
    val receivedAt = now()
    if (expected != null && revision != expected) return@synchronized emptyMap()
    // Daily windows share a revision. A delayed job must never affect a later window.
    if (recoveryEnd != null && !window.recoveryDue(receivedAt, recoveryEnd,
        store.getBoolean("applied", false) || store.getBoolean("activating", false),
        exact)) return@synchronized emptyMap()
    try {
      if (event == START || event == END) {
        val field = if (event == START) "startEvent" else "endEvent"
        if (dailyEnabled || time(field) == 0L) store.edit().putLong(field, receivedAt).apply()
      }
      if (pause != null) changePause(pause)
      if (disable && source != null) {
        save(store.edit().putBoolean("enabled", false).putBoolean("cancel", true).remove("pauseUntil").remove("pauseMode"))
        cancelStarts()
        if (!store.getBoolean("applied", false) && !store.getBoolean("activating", false))
          alarms.cancel(pending(END))
      }
      if (stopEnd != null && dailyEnabled && stopEnd == window.end &&
          now() in window.start until window.end) {
        save(store.edit().putLong("suppressed", window.end))
      }
      if (cancel && id != null && !dailyEnabled) save(store.edit().putBoolean("cancel", true))
      if (review != null) {
        try { publish(review) }
        catch (_: IllegalArgumentException) { error = "invalid" }
        catch (_: org.json.JSONException) { error = "invalid" }
      }
      if (replacement != null) {
        when {
          dailyEnabled || store.getBoolean("applied", false) && source != null -> error = "busy"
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
                val suppression = time("suppressed")
                save(store.edit().clear().putString("id", key).putLong("revision", next)
                  .putLong("suppressed", suppression).putLong("start", replacement.start).putLong("end", replacement.end))
                check(revision == next && window == replacement)
              }
            }
          }
        }
      }
      if (error == null) {
        val raw = source
        if (raw != null) reconcileDaily(raw, event) else reconcile()
      }
    } catch (_: SecurityException) {
      error = "access"
    } catch (_: Exception) {
      error = "failed"
    }
    // Only after all time-critical work. History failure must never change the rule or its status.
    historyEvent?.let { event ->
      runCatching {
        val ids = store.getString("contributors", null).orEmpty()
        val zone = if (event.active) JSONObject(checkNotNull(source)).getString("zone") else ""
        HistoryStore.record(context, event, ids, zone)
      }
    }
    if (error != null) store.edit().putString("lastIssue", error).apply()
    // Android can snooze a true rule when the user turns DND off. Report the
    // filter separately so release/recovery still tracks our own condition.
    val dndOff = state == "active" && requestedState == null &&
      runCatching { nm.currentInterruptionFilter == NotificationManager.INTERRUPTION_FILTER_ALL }
        .getOrDefault(false)
    mapOf("policy" to policy, "exact" to exact, "state" to state, "error" to error,
      "dndOff" to dndOff,
      "asOf" to now().toDouble(),
      "dailyCity" to store.getString("city", null), "clockConflict" to store.getBoolean("conflict", false),
      "pauseUntil" to time("pauseUntil").toDouble(), "pauseMode" to store.getString("pauseMode", null),
      "dailySource" to source, "dailyEnabled" to dailyEnabled,
      "through" to store.getString("through", null),
      "contributors" to store.getString("contributors", null),
      "applied" to store.getBoolean("applied", false),
      "supportsRuleState" to (Build.VERSION.SDK_INT >= 35),
      "requestedState" to requestedState,
      "exceptions" to exceptions, "lastIssue" to store.getString("lastIssue", null),
      "cancelled" to window.cancelled, "revision" to revision.toDouble(),
      "start" to time("start").toDouble(), "end" to time("end").toDouble(),
      "on" to time("on").toDouble(), "off" to time("off").toDouble(),
      "startRequest" to time("startRequest").toDouble(), "endRequest" to time("endRequest").toDouble(),
      "startEvent" to time("startEvent").toDouble(), "endEvent" to time("endEvent").toDouble())
  }
}
