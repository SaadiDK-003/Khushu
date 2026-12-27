package com.khushu.silence

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class PrayerReminderModule : Module() {
  private val context get() = requireNotNull(appContext.reactContext).applicationContext

  override fun definition() = ModuleDefinition {
    Name("PrayerReminders")
    AsyncFunction("testReminder") { Reminders.test(context) }
    AsyncFunction("sync") { source: String, minutes: Int ->
      Reminders.sync(context, source, minutes)
    }
    AsyncFunction("openSettings") { alarms: Boolean ->
      Reminders.openSettings(context, alarms)
    }
  }
}
