package com.khushu.silence

import org.json.JSONArray
import org.json.JSONObject

// A schedule revision covers many sessions. Always pair by the original start.
internal data class HistoryEvent(
  val revision: Long, val start: Long, val end: Long, val active: Boolean,
  val at: Long, val confirmed: Boolean
)

internal fun updateHistory(
  previous: String, event: HistoryEvent, ids: String, zone: String
): String {
  val rows = runCatching { JSONArray(previous) }.getOrElse { JSONArray() }
  val key = "${event.revision}/${event.start}"
  val index = (0 until rows.length()).firstOrNull { rows.optJSONObject(it)?.optString("key") == key }
  if (event.active) {
    // Reboot, repeated callbacks and reopening the app must not rewrite the first observation.
    if (index != null) return previous
    val row = JSONObject().put("key", key).put("ids", ids).put("zone", zone)
      .put("start", event.start).put("end", event.end)
      .put("started", event.at).put("startConfirmed", event.confirmed)
    val result = JSONArray().put(row)
    for (i in 0 until minOf(29, rows.length())) result.put(rows.get(i))
    return result.toString()
  }
  // Never invent a start, including after clearing history during a period.
  if (index == null) return previous
  val row = rows.getJSONObject(index)
  if (row.has("ended")) return previous
  row.put("ended", event.at).put("endConfirmed", event.confirmed)
  return rows.toString()
}
