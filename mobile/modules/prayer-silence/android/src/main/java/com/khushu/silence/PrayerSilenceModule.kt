package com.khushu.silence

import java.lang.ref.WeakReference
import android.app.ActivityManager
import android.content.Intent
import android.net.Uri
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class PrayerSilenceModule : Module() {
  private val context get() = requireNotNull(appContext.reactContext).applicationContext

  override fun definition() = ModuleDefinition {
    Name("PrayerSilence")
    Events("onStatus")
    OnStartObserving("onStatus") {
      val module = WeakReference(this@PrayerSilenceModule)
      StatusUpdates.listener = { status -> module.get()?.sendEvent("onStatus", status) }
    }
    OnStopObserving("onStatus") { StatusUpdates.listener = null }
    // A read-only UI check. Never run schedule reconciliation for a battery query.
    AsyncFunction("isBackgroundRestricted") {
      context.getSystemService(ActivityManager::class.java).isBackgroundRestricted
    }
    AsyncFunction("getHistory") { HistoryStore.entries(context) }
    AsyncFunction("clearHistory") { HistoryStore.clear(context) }
    AsyncFunction("getStatus") { Scheduler(context).run() }
    AsyncFunction("replaceSchedule") { start: Double, end: Double ->
      Scheduler(context).run(Window(start.toLong(), end.toLong(), false))
    }
    AsyncFunction("publishDaily") { review: String -> Scheduler(context).run(review = review) }
    AsyncFunction("changePause") { mode: String, revision: Double, start: Double, seenAt: Double ->
      Scheduler(context).run(pause = PauseChoice(mode, revision.toLong(), start.toLong(), seenAt.toLong()))
    }
    AsyncFunction("disableDaily") { Scheduler(context).run(disable = true) }
    AsyncFunction("endDaily") { end: Double -> Scheduler(context).run(stopEnd = end.toLong()) }
    AsyncFunction("endCurrentWindow") { Scheduler(context).run(cancel = true) }
    AsyncFunction("openSettings") { alarms: Boolean ->
      val intent = if (alarms && android.os.Build.VERSION.SDK_INT >= 31)
        Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:" + context.packageName))
      else Intent(Settings.ACTION_NOTIFICATION_POLICY_ACCESS_SETTINGS)
      context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
  }
}
