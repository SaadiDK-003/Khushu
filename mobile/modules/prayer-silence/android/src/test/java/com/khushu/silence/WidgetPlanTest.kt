package com.khushu.silence

import org.junit.Test
import org.junit.Assert.*
import org.json.JSONObject
import java.time.Instant

class WidgetPlanTest {
  private val source = """{"version":1,"city":"Karachi","latitude":24.8607,"longitude":67.0011,
    "zone":"Asia/Karachi","method":"Karachi","hanafi":true,
    "plans":{"fajr":{"jamaat":"06:30","lead":0,"duration":1},
    "dhuhr":{"jamaat":"13:30","lead":0,"duration":1},
    "asr":{"azaan":"16:15","offset":30,"lead":0,"duration":1}},
    "special":{"jumuah":{"jamaat":"13:01","lead":0,"duration":1}}}"""
  private fun at(time: String) = Instant.parse("2026-12-25T${time}:00+05:00").toEpochMilli()

  @Test fun emptyAndExactBoundary() {
    assertNull(nextWidgetPlan("", at("05:30"), false))
    assertEquals(WidgetPlan("Fajr","6:30 AM",at("06:30")),
      nextWidgetPlan(source, at("06:29"),false))
    assertEquals(WidgetPlan("Jummah","1:01 PM",at("13:01")),
      nextWidgetPlan(source, at("06:30"),false))
    assertEquals(WidgetPlan("Asr","16:45",at("16:45")),
      nextWidgetPlan(source, at("13:01"),true))
  }

  @Test fun localMidnightAndFridayOnly() {
    val next = nextWidgetPlan(source, at("23:59"), true)!!
    assertEquals(at("06:30") + 86400000L, next.at)
    assertEquals("06:30", next.clock)
    val only = JSONObject(source).put("plans",JSONObject()).toString()
    val friday = nextWidgetPlan(only,at("13:01"), true)!!
    assertEquals("Jummah", friday.prayer)
    assertEquals(at("13:01")+7*86400000L,friday.at)
  }

  @Test fun ramadanEveningAndEditedTime() {
    val data = JSONObject(source)
    data.getJSONObject("special").put("ramadan", JSONObject("""{"enabled":true,
      "days":29,"first":"2026-12-26","overrides":{"isha":{"jamaat":"20:00","lead":0,"duration":1}}}"""))
    assertEquals(at("20:00"),nextWidgetPlan(data.toString(),at("18:00"),false)!!.at)
    assertEquals(at("06:45"),nextWidgetPlan(source.replace("06:30","06:45"),at("06:31"),true)!!.at)
  }

  @Test fun plainRemainingTimeAndRefresh() {
    assertEquals("10 hr 34 min left", remainingLabel(38090000))
    assertEquals("1 hr left", remainingLabel(3600000))
    assertEquals("8 min left", remainingLabel(480000))
    assertEquals("Under 1 min left", remainingLabel(30000))
    assertEquals("1 day 2 hr left", remainingLabel(26*3600000L))
    assertEquals("Starting now", remainingLabel(0))
    assertEquals(60000L,widgetRefreshAt(35000L,60000L))
    assertEquals(60001L,widgetRefreshAt(35000L,120000L))
  }
}
