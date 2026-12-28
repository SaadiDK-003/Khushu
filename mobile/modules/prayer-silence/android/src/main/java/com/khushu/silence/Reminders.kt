package com.khushu.silence

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.provider.Settings
import java.util.concurrent.Executors

private const val CHANNEL = "jamaat_reminders"
private const val TEST = "com.khushu.app.TEST_REMINDER"
private const val FIRE = "com.khushu.app.JAMAAT_REMINDER"
private const val FLAGS = PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT

class ReminderReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val pending = goAsync()
    worker.execute {
      try {
        if (intent.action == TEST) {
          Reminders.deliverTest(context, intent.getLongExtra("due", 0))
        } else Reminders.sync(context,
          delivery = if (intent.action == FIRE) intent.getLongExtra("at", 0) else 0L,
          clockChanged = intent.action == Intent.ACTION_TIME_CHANGED)
      } finally {
        pending.finish()
      }
    }
  }

  companion object { private val worker = Executors.newSingleThreadExecutor() }
}

// Separate persistence, alarm identity and channel. Never touch the Zen rule,
// ringer, silence PendingIntents or the allow-while-idle dispatch quota.
internal object Reminders {
  private val names = mapOf("fajr" to "Fajr", "dhuhr" to "Dhuhr", "asr" to "Asr",
    "maghrib" to "Maghrib", "isha" to "Isha", "jumuah" to "Jummah")

  fun openSettings(context: Context, alarms: Boolean) {
    val intent = if (alarms && Build.VERSION.SDK_INT >= 31)
      Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + context.packageName))
    else Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
      .putExtra(Settings.EXTRA_APP_PACKAGE, context.packageName)
    context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
  }

  // Developer-only notification. A second tap replaces this test alone.
  fun test(context: Context): String {
    val alarms = context.getSystemService(AlarmManager::class.java)
    val notifications = context.getSystemService(NotificationManager::class.java)
    notifications.createNotificationChannel(NotificationChannel(CHANNEL, "Prayer reminders",
      NotificationManager.IMPORTANCE_DEFAULT))
    if (!notifications.areNotificationsEnabled() ||
      notifications.getNotificationChannel(CHANNEL)?.importance == NotificationManager.IMPORTANCE_NONE)
      return "notifications"
    if (Build.VERSION.SDK_INT >= 31 && !alarms.canScheduleExactAlarms()) return "alarms"
    val due = android.os.SystemClock.elapsedRealtime() + 60000L
    val intent = Intent(context, ReminderReceiver::class.java).setAction(TEST).putExtra("due", due)
    alarms.setExact(AlarmManager.ELAPSED_REALTIME_WAKEUP, due,
      PendingIntent.getBroadcast(context, 1, intent, FLAGS))
    return "scheduled"
  }

  fun deliverTest(context: Context, due: Long) {
    val delay = android.os.SystemClock.elapsedRealtime() - due
    if (due <= 0 || delay !in 0L until 60000L) return
    val notifications = context.getSystemService(NotificationManager::class.java)
    if (!notifications.areNotificationsEnabled()) return
    try {
      notifications.notify(TEST, 1, Notification.Builder(context, CHANNEL)
        .setSmallIcon(R.drawable.khushu_bell)
        .setContentTitle("Khushu test reminder")
        .setContentText("Your one-minute notification test worked.")
        .setAutoCancel(true).setTimeoutAfter(60000L).build())
    } catch (_: SecurityException) {
      // Notification access can be withdrawn between checking and posting.
    }
  }

  private fun post(context: Context, notifications: NotificationManager, item: Reminder, daily: Daily) {
    val clock = item.clock(daily.zone, android.text.format.DateFormat.is24HourFormat(context))
    val left = item.jamaat - System.currentTimeMillis()
    if (left <= 0) return
    val title = item.ids.joinToString(" & ") { names.getValue(it) } + " Jamaat"
    val notification = Notification.Builder(context, CHANNEL)
      .setSmallIcon(R.drawable.khushu_bell)
      .setContentTitle(title)
      .setContentText("Starts at $clock · ${daily.city}")
      .setCategory(Notification.CATEGORY_REMINDER)
      .setVisibility(Notification.VISIBILITY_PRIVATE)
      .setAutoCancel(true)
      .setTimeoutAfter(left)
    context.packageManager.getLaunchIntentForPackage(context.packageName)?.let {
      notification.setContentIntent(PendingIntent.getActivity(context, 0, it, FLAGS))
    }
    notifications.notify(CHANNEL, item.ids.first().hashCode(), notification.build())
  }

  // -1 refreshes an existing choice only. No broadcast or timetable edit opts in.
  @Synchronized
  fun sync(context: Context, source: String? = null, minutes: Int = -1,
           delivery: Long = 0L, clockChanged: Boolean = false): Map<String, Any> {
    val prefs = context.getSharedPreferences(CHANNEL, Context.MODE_PRIVATE)
    val old = prefs.getInt("minutes", 0)
    var selected = old
    fun status(issue: String = "") = mapOf<String, Any>("minutes" to selected, "issue" to issue)
    if (old == 0 && minutes == -1) return status()
    return try {
      val alarms = context.getSystemService(AlarmManager::class.java)
      val notifications = context.getSystemService(NotificationManager::class.java)
      fun token(at: Long) = PendingIntent.getBroadcast(context, 0,
        Intent(context, ReminderReceiver::class.java).setAction(FIRE).putExtra("at", at), FLAGS)
      val saved = prefs.getString("source", "").orEmpty()
      val current = source ?: saved
      val choice = if (minutes == -1) old else minutes
      val changed = current != saved || old != choice
      fun dismiss() {
        names.keys.forEach { notifications.cancel(CHANNEL, it.hashCode()) }
      }
      fun clear() {
        alarms.cancel(token(0))
        dismiss()
      }
      if (choice == 0) {
        check(prefs.edit().clear().commit())
        selected = 0
        clear()
        return status()
      }
      require(choice in listOf(5, 10, 15))
      if (changed && minutes == -1) {
        check(prefs.edit().putString("source", current).remove("next").remove("last").commit())
        clear()
      }
      if (current.isBlank()) return status("empty")
      notifications.createNotificationChannel(NotificationChannel(CHANNEL, "Prayer reminders",
        NotificationManager.IMPORTANCE_DEFAULT))
      if (!notifications.areNotificationsEnabled() ||
        notifications.getNotificationChannel(CHANNEL)?.importance == NotificationManager.IMPORTANCE_NONE)
        return status("notifications")
      if (Build.VERSION.SDK_INT >= 31 && !alarms.canScheduleExactAlarms()) return status("alarms")
      val now = System.currentTimeMillis()
      val daily = Daily(current)
      val rows = reminderPlan(daily, choice, now)
      val expected = prefs.getLong("next", 0)
      val recorded = prefs.getLong("last", 0)
      val last = lastReminderWithinLead(recorded, now)
      // Notification timeouts use elapsed time, so moving the clock past a
      // Jamaat can leave its old reminder on screen after the prayer begins.
      if (recorded != last || (clockChanged && recorded in 1L..now)) dismiss()
      val due = rows.firstOrNull { it.deliverable(now, expected, last) }
      // A foreground refresh must not skip an alarm already in transit.
      if (source != null && !changed && due != null && delivery == 0L) return status()
      val fire = due?.takeIf { delivery == expected && !changed }
      val next = rows.first { it.at > now && it.jamaat > last }
      if (changed && minutes > 0) clear()
      alarms.setExact(AlarmManager.RTC_WAKEUP, next.at, token(next.at))
      val edit = prefs.edit().putInt("minutes", choice).putString("source", current).putLong("next", next.at)
      if (fire != null) edit.putLong("last", fire.jamaat)
      else if (recorded != last) edit.remove("last")
      check(edit.commit())
      selected = choice
      if (fire != null) post(context, notifications, fire, daily)
      status()
    } catch (_: Exception) {
      status("failed")
    }
  }
}
