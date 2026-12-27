package com.khushu.silence

import java.time.Instant

internal data class Reminder(val at: Long, val jamaat: Long, val ids: List<String>) {
  fun deliverable(now: Long, expected: Long, last: Long) =
    expected == at && jamaat > last && now in at until jamaat
}

// Include yesterday for offsets crossing midnight and next Friday for a
// Friday-only timetable. Never merge neighbouring Jamaats like quiet periods.
internal fun reminderPlan(source: String, minutes: Int, now: Long): List<Reminder> {
  require(minutes in listOf(5, 10, 15))
  val daily = Daily(source)
  val today = Instant.ofEpochMilli(now).atZone(daily.zone).toLocalDate()
  return (-1L..8L).flatMap { daily.rows(today.plusDays(it)) {} }
    .filter { it.start > now }
    .groupBy { it.start }.toSortedMap()
    .map { (start, rows) -> Reminder(start - minutes * 60000L, start, rows.flatMap { it.ids }) }
}
