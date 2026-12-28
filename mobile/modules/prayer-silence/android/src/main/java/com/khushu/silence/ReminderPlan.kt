package com.khushu.silence

import java.time.Instant
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

internal data class Reminder(val at: Long, val jamaat: Long, val ids: List<String>) {
  fun deliverable(now: Long, expected: Long, last: Long) =
    expected == at && jamaat > last && now in at until jamaat

  fun clock(zone: ZoneId, use24Hour: Boolean): String =
    Instant.ofEpochMilli(jamaat).atZone(zone).format(
      DateTimeFormatter.ofPattern(if (use24Hour) "HH:mm" else "h:mm a", Locale.ENGLISH))
}

// A delivered Jamaat cannot be farther away than the longest supported lead.
// A clock correction must not let a future watermark suppress earlier prayers.
internal fun lastReminderWithinLead(last: Long, now: Long): Long =
  if (last > now + 15 * 60_000L) 0L else last

// Include yesterday for offsets crossing midnight and next Friday for a
// Friday-only timetable. Never merge neighbouring Jamaats like quiet periods.
internal fun reminderPlan(source: String, minutes: Int, now: Long): List<Reminder> {
  return reminderPlan(Daily(source), minutes, now)
}

internal fun reminderPlan(daily: Daily, minutes: Int, now: Long): List<Reminder> {
  require(minutes in listOf(5, 10, 15))
  val today = Instant.ofEpochMilli(now).atZone(daily.zone).toLocalDate()
  return (-1L..8L).flatMap { daily.rows(today.plusDays(it)) {} }
    .filter { it.start > now }
    .groupBy { it.start }.toSortedMap()
    .map { (start, rows) -> Reminder(start - minutes * 60000L, start, rows.flatMap { it.ids }) }
}
