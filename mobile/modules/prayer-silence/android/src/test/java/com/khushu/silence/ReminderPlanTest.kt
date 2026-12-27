package com.khushu.silence

import org.junit.Assert.*
import org.junit.Test
import java.time.Instant

class ReminderPlanTest {
  private val source = """{"version":1,"city":"Karachi","latitude":24.8607,"longitude":67.0011,
    "zone":"Asia/Karachi","method":"Karachi","hanafi":true,
    "plans":{"fajr":{"jamaat":"00:03","lead":0,"duration":1},
    "dhuhr":{"jamaat":"13:30","lead":0,"duration":1},
    "asr":{"azaan":"16:15","offset":15,"lead":0,"duration":1}},
    "special":{"jumuah":{"jamaat":"13:45","lead":0,"duration":1}}}"""
  private fun at(time: String) = Instant.parse("2026-12-25T${time}:00+05:00").toEpochMilli()

  @Test fun remindersUseCityMidnightJummahAndAzaan() {
    for (minutes in listOf(5, 10, 15)) {
      val rows = reminderPlan(source, minutes, at("00:00"))
      assertEquals(at("00:03") - minutes * 60000L, rows[0].at)
      assertEquals("jumuah", rows[1].ids.single())
      assertEquals(at("13:45") - minutes * 60000L, rows[1].at)
      assertEquals(at("16:30") - minutes * 60000L, rows[2].at)
      assertEquals("dhuhr", rows[4].ids.single())
    }
  }

  @Test fun onlyCurrentUndeliveredRemindersBeforeJamaatMayFire() {
    val item = reminderPlan(source, 10, at("12:00")).first()
    assertTrue(item.deliverable(at("13:35"), item.at, 0))
    assertFalse(item.deliverable(at("13:34"), item.at, 0))
    assertFalse(item.deliverable(at("13:45"), item.at, 0))
    assertFalse(item.deliverable(at("13:36"), item.at, item.jamaat))
    assertFalse(item.deliverable(at("13:36"), item.at - 60000, 0))
  }

  @Test(expected = IllegalArgumentException::class)
  fun rejectsUnexpectedLead() { reminderPlan(source, 8, at("12:00")) }
}
