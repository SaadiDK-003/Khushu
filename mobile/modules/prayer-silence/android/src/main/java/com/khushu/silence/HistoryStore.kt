package com.khushu.silence

import android.content.Context
import org.json.JSONArray

// Separate storage survives timetable replacements. No alarm, rule or schedule writes.
internal object HistoryStore {
  private fun prefs(context: Context) =
    context.getSharedPreferences("silence.history.v1", Context.MODE_PRIVATE)

  private fun read(context: Context) = prefs(context).getString("periods", null) ?: "[]"

  @Synchronized fun record(context: Context, event: HistoryEvent, ids: String, zone: String) {
    val before = read(context)
    val after = updateHistory(before, event, ids, zone)
    if (before != after) prefs(context).edit().putString("periods", after).apply()
  }

  @Synchronized fun entries(context: Context): List<Map<String, Any>> {
    val rows = JSONArray(read(context))
    return (0 until rows.length()).map { index ->
      val row = rows.getJSONObject(index)
      row.keys().asSequence().associateWith { key ->
        val value = row.get(key)
        if (value is Number) value.toDouble() else value
      }
    }
  }

  @Synchronized fun clear(context: Context) {
    check(prefs(context).edit().remove("periods").commit())
  }
}
