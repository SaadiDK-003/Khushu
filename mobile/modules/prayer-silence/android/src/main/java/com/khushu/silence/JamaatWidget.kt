package com.khushu.silence

import android.app.AlarmManager
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import android.text.SpannableString
import android.text.format.DateFormat
import android.text.style.RelativeSizeSpan
import android.view.View
import android.widget.RemoteViews
import java.util.concurrent.Executors

class JamaatWidget : AppWidgetProvider() {
  override fun onReceive(context: Context, intent: Intent) {
    val pending = goAsync()
    worker.execute {
      try {
        refresh(context.applicationContext, intent.action == TICK)
      } finally {
        pending.finish()
      }
    }
  }

  companion object {
    private const val STORE = "next_jamaat_widget"
    private const val TICK = "com.khushu.app.WIDGET_NEXT"
    private var cached: WidgetPlan? = null
    private var cachedAt = 0L
    private val worker = Executors.newSingleThreadExecutor()

    @Synchronized
    internal fun publish(context: Context, source: String) {
      val store = context.getSharedPreferences(STORE, Context.MODE_PRIVATE)
      if (store.getString("source", null) != source)
        check(store.edit().putString("source", source).commit())
      refresh(context)
    }

    @Synchronized
    private fun refresh(context: Context, tick: Boolean = false) {
      val manager = AppWidgetManager.getInstance(context) ?: return
      val provider = ComponentName(context, JamaatWidget::class.java)
      val ids = manager.getAppWidgetIds(provider)
      val alarms = context.getSystemService(AlarmManager::class.java)
      val intent = Intent(context, JamaatWidget::class.java).setAction(TICK)
      if (ids.isEmpty()) {
        cached = null
        PendingIntent.getBroadcast(context, 0, intent,
          PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_NO_CREATE)?.let { alarms.cancel(it) }
        return
      }
      val boundary = PendingIntent.getBroadcast(context, 0, intent, PendingIntent.FLAG_IMMUTABLE)
      val now = System.currentTimeMillis()
      // Only the remaining time changes until the next Jamaat.
      // System broadcasts and edits always invalidate the cache.
      val current = cached
      if (tick && current != null && now in cachedAt until current.at) {
        val change = RemoteViews(context.packageName, R.layout.khushu_jamaat)
        change.setTextViewText(R.id.khushu_remaining, remainingLabel(current.at - now))
        schedule(alarms, boundary, widgetRefreshAt(now, current.at))
        manager.partiallyUpdateAppWidget(ids, change)
        return
      }
      val source = context.getSharedPreferences(STORE, Context.MODE_PRIVATE)
        .getString("source", null)
      val next = runCatching {
        nextWidgetPlan(source.orEmpty(), now, DateFormat.is24HourFormat(context))
      }.getOrNull()
      cached = next
      cachedAt = now
      val views = RemoteViews(context.packageName, R.layout.khushu_jamaat)
      context.packageManager.getLaunchIntentForPackage(context.packageName)?.let {
        views.setOnClickPendingIntent(R.id.khushu_card, PendingIntent.getActivity(context, 0, it,
          PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT))
      }
      if (next == null) {
        alarms.cancel(boundary)
        views.setTextViewText(R.id.khushu_title, when (source) {
          null -> "Open Khushu"
          "" -> "Set Jamaat times"
          else -> "Check timetable"
        })
        views.setTextViewText(R.id.khushu_hint, "Tap to open")
        views.setViewVisibility(R.id.khushu_remaining, View.GONE)
        views.setViewVisibility(R.id.khushu_hint, View.VISIBLE)
      } else {
        val title = SpannableString("${next.prayer}  ${next.clock}")
        title.setSpan(RelativeSizeSpan(0.76f), next.prayer.length, title.length, 0)
        views.setTextViewText(R.id.khushu_title, title)
        views.setViewVisibility(R.id.khushu_hint, View.GONE)
        views.setViewVisibility(R.id.khushu_remaining, View.VISIBLE)
        views.setTextViewText(R.id.khushu_remaining, remainingLabel(next.at - now))
        schedule(alarms, boundary, widgetRefreshAt(now, next.at))
      }
      manager.updateAppWidget(ids, views)
    }

    // One shared non-wakeup alarm, only while a widget exists. Never use
    // allow-while-idle, which is reserved for time-critical silence boundaries.
    private fun schedule(alarms: AlarmManager, token: PendingIntent, at: Long) {
      try {
        if (Build.VERSION.SDK_INT < 31 || alarms.canScheduleExactAlarms())
          alarms.setExact(AlarmManager.RTC, at, token)
        else alarms.set(AlarmManager.RTC, at, token)
      } catch (_: SecurityException) {
        alarms.set(AlarmManager.RTC, at, token)
      }
    }
  }
}
