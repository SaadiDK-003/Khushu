package com.khushu.silence

import java.time.Instant
import java.time.format.DateTimeFormatter
import java.util.Locale

internal data class WidgetPlan(val prayer: String, val clock: String, val at: Long)

// A timetable snapshot has zero lead. Read unmerged rows so exclusions, pauses
// and overlapping quiet periods cannot change which Jamaat is next.
internal fun nextWidgetPlan(source: String, now: Long, use24Hour: Boolean): WidgetPlan? {
  if (source.isBlank()) return null
  val data = Daily(source)
  val today = Instant.ofEpochMilli(now).atZone(data.zone).toLocalDate()
  val next = (-1L..8L).asSequence()
    .flatMap { data.rows(today.plusDays(it)) {} }
    .filter { it.start > now }
    .minByOrNull { it.start } ?: return null
  val time = Instant.ofEpochMilli(next.start).atZone(data.zone)
  val prayer = when (val id = next.ids.single()) {
    "jumuah" -> "Jummah"
    else -> id.replaceFirstChar { it.uppercaseChar() }
  }
  val clock = time.format(DateTimeFormatter.ofPattern(if (use24Hour) "HH:mm" else "h:mm a", Locale.ENGLISH))
  return WidgetPlan(prayer, clock, next.start)
}

// Use short words instead of a stopwatch. The next label changes just after
// a minute boundary, or at the Jamaat itself for the final minute.
internal fun remainingLabel(ms: Long): String {
  if (ms <= 0) return "Starting now"
  val minutes = ms / 60000L
  if (minutes == 0L) return "Under 1 min left"
  val days = minutes / 1440
  val hours = minutes / 60 % 24
  val parts = mutableListOf<String>()
  if (days > 0) parts.add(if (days == 1L) "1 day" else "$days days")
  if (hours > 0) parts.add("$hours hr")
  if (days == 0L && minutes % 60 > 0) parts.add("${minutes % 60} min")
  return parts.joinToString(" ") + " left"
}

internal fun widgetRefreshAt(now: Long, at: Long): Long {
  val period = if (at - now > 86400000L) 3600000L else 60000L
  return minOf(at, now + (at - now) % period + 1L)
}
