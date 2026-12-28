package com.khushu.silence

import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.*
import org.junit.Test
import java.time.Instant
import java.time.LocalDate

class DailyTest {
  private val base = """{"version":1,"city":"Karachi","latitude":24.8607,"longitude":67.0011,
    "zone":"Asia/Karachi","method":"Karachi","hanafi":true,
    "plans":{"fajr":{"azaan":"06:00","offset":30,"lead":0,"duration":15},
    "dhuhr":{"jamaat":"13:30","lead":0,"duration":15},
    "asr":{"azaan":"16:15","offset":15,"lead":5,"duration":15},
    "maghrib":{"offset":2,"lead":0,"duration":10},
    "isha":{"jamaat":"19:30","lead":0,"duration":15}},
    "special":{"jumuah":{"jamaat":"13:45","lead":0,"duration":15}}}"""
  private fun at(time: String) = Instant.parse("2026-12-25T${time}:00+05:00").toEpochMilli()

  @Test fun inlineEditRequiresSameIdleScheduleAndFutureStart() {
    val w = Window(100,200,false)
    assertTrue(w.canEditDaily(90,true,3,3,true,false,120))
    assertFalse(w.canEditDaily(90,false,3,3,true,false,120))
    assertFalse(w.canEditDaily(90,true,4,3,true,false,120))
    assertFalse(w.canEditDaily(90,true,3,3,false,false,120))
    assertFalse(w.canEditDaily(90,true,3,3,true,true,120))
    assertFalse(w.canEditDaily(90,true,3,3,true,false,90))
    assertFalse(w.canEditDaily(100,true,3,3,true,false,120))
  }

  @Test fun jummahIsRegisteredBeforeFajrEvenIfBothFajrCallbacksAreLost() {
    val data = JSONObject(base)
    data.getJSONObject("special").getJSONObject("jumuah").put("jamaat","13:01").put("duration",49)
    val coverage = Daily(data.toString()).resolve(at("05:30"))
    val starts = coverage.upcomingStarts(at("05:30"),0)
    assertEquals(6,starts.size)
    assertEquals(listOf(at("06:30"),at("13:01"),at("16:25")),starts.take(3))
    val jummah = coverage.next(starts[1],0)!!
    assertEquals(at("13:50"),jummah.end)
    assertEquals(listOf("jumuah"),jummah.ids)
    assertEquals(at("16:25"),coverage.upcomingStarts(at("13:02"),jummah.end).first())
  }

  @Test fun coldStartRejectsCancelledSuppressedDuplicateAndExpiredDeliveries() {
    val w = Window(at("13:01"),at("13:50"),false)
    assertTrue(w.fastStart(w.start,0,false))
    assertFalse(w.fastStart(w.start-1,0,false))
    assertFalse(w.fastStart(w.end,0,false))
    assertFalse(w.fastStart(w.start,w.end,false))
    assertFalse(w.fastStart(w.start,0,true))
    assertFalse(w.copy(cancelled=true).fastStart(w.start,0,false))
  }

  @Test fun activationRequiresAValidEndAfterRegistration() {
    val session = Session(100,200,listOf("isha"))
    var now = 100L
    val armed = mutableListOf<Long>()
    assertTrue(session.protectEnd({ now }, { armed.add(it) }, { armed.add(it) }))
    assertEquals(listOf(200L, 120200L), armed)
    assertThrows(SecurityException::class.java) {
      session.protectEnd({ now }, { throw SecurityException() }, { fail("no end") })
    }
    assertThrows(SecurityException::class.java) {
      session.protectEnd({ now }, {}, { throw SecurityException() })
    }
    assertFalse(session.protectEnd({ now }, { now = it }, { fail("expired") }))
    assertFalse(session.protectEnd({ now }, { fail("expired") }, { fail("expired") }))
    now = 100L
    assertFalse(session.protectEnd({ now }, {}, { now = session.end }))
  }

  @Test fun droppedFajrEndHasAnIndependentRecoveryBeforeJummah() {
    val daily = Daily(base)
    val fajr = daily.resolve(at("06:30")).next(at("06:30"), 0)!!
    var retry = 0L
    assertTrue(fajr.protectEnd({ at("06:30") }, {}, { retry = it }))
    assertEquals(at("06:47"), retry)
    // Re-resolve after process death, including a retry delayed into Jummah.
    assertEquals(at("13:45"), Daily(base).resolve(retry).next(retry,0)!!.start)
    val delayed = at("13:46")
    val current = Daily(base).resolve(delayed).next(delayed,0)!!
    assertTrue(delayed in current.start until current.end)
    assertEquals(listOf("jumuah"),current.ids)
  }

  @Test fun revokingExactAlarmsLeavesAnIndependentReleaseAndNeverExtendsAWindow() {
    val session = Session(100L, 200L, listOf("fajr"))
    var now = session.start
    val exact = mutableListOf<Long>()
    val fallback = mutableListOf<Long>()
    assertTrue(session.protectEnd({ now }, { exact.add(it) }, { exact.add(it) }, { fallback.add(it) }))
    assertEquals(listOf(200L, 120200L), exact)
    exact.clear()
    assertEquals(listOf(session.end), fallback)
    assertThrows(SecurityException::class.java) {
      session.protectEnd({ now }, {}, {}, { throw SecurityException() })
    }
    assertFalse(session.protectEnd({ now }, {}, {}, { now = session.end }))
    now = session.start
    assertFalse(session.protectEnd({ now }, {}, { now = session.end }, { fail("already expired") }))
  }

  @Test fun ambiguousFutureDateDoesNotDropIndependentPrayers() {
    val saved = JSONObject(base).put("zone","Europe/London").put("city","London").put("latitude",51.5074).put("longitude",-0.1278)
    saved.getJSONObject("plans").getJSONObject("dhuhr").put("jamaat","01:30")
    val at = Instant.parse("2027-03-28T00:00:00Z").toEpochMilli()
    val resolved = Daily(saved.toString()).resolve(at)
    assertTrue(resolved.clockConflict)
    val ids = resolved.sessions.filter { it.start < at + 22 * 3600000 }.flatMap { it.ids }
    assertEquals(listOf("fajr","asr","maghrib","isha"),ids)
  }

  @Test fun fivePrayersAndFriday() {
    val coverage = Daily(base).resolve(at("00:00"))
    assertEquals("2027-01-01", coverage.through.toString())
    val rows = coverage.sessions
    assertEquals(listOf("fajr","jumuah","asr","maghrib","isha"), rows.take(5).flatMap { it.ids })
    assertEquals(listOf("06:30","13:45","16:25","17:52","19:30").map(::at), rows.take(5).map { it.start })
    assertEquals(at("16:45"), rows[2].end)
    assertEquals(listOf("dhuhr"), rows[6].ids)
  }

  @Test fun rollingReconstructionFarBeyondFirstWeek() {
    val later = at("00:00") + 400L * 86400000
    val coverage = Daily(base).resolve(later)
    assertTrue(coverage.sessions.size >= 40)
    assertEquals(later + 390 * 60000L, coverage.next(later, 0)!!.start)
  }

  @Test fun ninetyDaysOfBoundaryRebuildsKeepFivePrayersAndUniqueAlarms() {
    val midnight = at("00:00")
    var boundary = midnight
    repeat(90) { day ->
      val date = LocalDate.of(2026,12,25).plusDays(day.toLong())
      val noon = if (date.dayOfWeek == java.time.DayOfWeek.FRIDAY) "jumuah" else "dhuhr"
      for (prayer in listOf("fajr", noon, "asr", "maghrib", "isha")) {
        // Each end receiver starts with only the saved source and current time.
        val coverage = Daily(base).resolve(boundary)
        val starts = coverage.upcomingStarts(boundary, 0)
        assertEquals(6, starts.size)
        assertTrue(starts.zipWithNext().all { (a,b) -> a < b })
        val session = coverage.next(boundary, 0)!!
        assertEquals(starts.first(), session.start)
        assertEquals(listOf(prayer), session.ids)
        assertEquals(day.toLong(), (session.start - midnight) / 86_400_000L)
        assertEquals(starts[1], coverage.next(session.end, 0)!!.start)
        boundary = session.end
      }
    }
    assertEquals(midnight + 90L * 86_400_000L + 390 * 60_000L,
      Daily(base).resolve(boundary).next(boundary, 0)!!.start)
  }

  @Test fun mergedEndSuppressionSurvivesReconstruction() {
    val saved = JSONObject(base)
    saved.getJSONObject("plans").getJSONObject("asr").put("azaan","13:50")
    val at = at("13:50")
    val active = Daily(saved.toString()).resolve(at).next(at, 0)!!
    assertEquals(listOf("jumuah","asr"),active.ids)
    assertEquals(at("14:20"),active.end)
    val reopened = Daily(saved.toString()).resolve(at)
    assertEquals(listOf("maghrib"),reopened.next(at, active.end)!!.ids)
    assertEquals(listOf("maghrib"),reopened.next(active.end, 0)!!.ids)
  }

  @Test fun firstNightAndFridayPrecedence() {
    val saved = JSONObject(base)
    val overrides = JSONObject("""{"isha":{"jamaat":"20:00","duration":90,"lead":0},
      "dhuhr":{"jamaat":"14:00","duration":15,"lead":0}}""")
    saved.getJSONObject("special").put("ramadan",JSONObject().put("enabled",true)
      .put("days",29).put("first","2026-12-25").put("overrides",overrides))
    val daily = Daily(saved.toString())
    val first = LocalDate.parse("2026-12-25")
    assertEquals(5400000L,daily.rows(first.minusDays(1)).last().let { it.end-it.start })
    assertEquals(listOf("jumuah"),daily.rows(first)[1].ids)
    assertEquals(900000L,daily.rows(first.plusDays(28)).last().let { it.end-it.start })
  }

  @Test fun finalTaraweehCrossesMidnightAndRegularIshaReturnsWithoutRepublishing() {
    val day = 86_400_000L // Karachi has no seasonal clock change.
    for (days in listOf(29, 30)) {
      val saved = JSONObject(base)
      val overrides = JSONObject("""{"isha":{"jamaat":"23:40","duration":60,"lead":0},
        "fajr":{"jamaat":"05:30","lead":0,"duration":15}}""")
      saved.getJSONObject("special").put("ramadan", JSONObject().put("enabled", true)
        .put("days", days).put("first", "2026-12-25").put("overrides", overrides))
      val source = saved.toString()
      val offset = (days - 1) * day
      val during = at("00:15") + offset
      val night = Daily(source).resolve(during).next(during, 0)!!
      assertEquals(listOf("isha"), night.ids)
      assertEquals(at("23:40") + offset - day, night.start)
      assertEquals(at("00:40") + offset, night.end)

      // Reconstruct as the end receiver would with no app launch or new save.
      val starts = Daily(source).resolve(night.end).upcomingStarts(night.end, 0)
      assertEquals(at("05:30") + offset, starts.first())
      assertEquals(at("19:30") + offset, starts[4])
      assertEquals(at("06:30") + offset + day, starts[5])
    }
  }

  @Test fun gapsAndFoldsRejected() {
    val saved = JSONObject(base).put("zone","Europe/London").put("city","London").put("latitude",51.5074).put("longitude",-0.1278)
    saved.getJSONObject("plans").getJSONObject("dhuhr").put("jamaat","01:30")
    for (date in listOf("2027-03-28","2027-10-31")) {
      assertThrows(IllegalArgumentException::class.java) { Daily(saved.toString()).rows(LocalDate.parse(date)) }
    }
  }

  @Test fun invalidOrStaleReviewCannotReplaceAnExistingSchedule() {
    val daily = Daily(base)
    val now = at("12:00")
    val saved = daily.resolve(now)
    val rows = JSONArray(saved.json())
    val review = JSONObject().put("now",now).put("today",saved.today.toString()).put("windows",rows)
    daily.verify(review,now)
    assertThrows(IllegalArgumentException::class.java) { daily.verify(review,now+300000) }
    rows.getJSONObject(0).put("end",1)
    assertThrows(IllegalArgumentException::class.java) { daily.verify(review,now) }
  }

  @Test fun skipSurvivesReloadAndRejectsStaleOrActiveRequests() {
    val now = at("05:30")
    val skip = PauseChoice("skip", 4, at("06:30"), now)
    val daily = Daily(base)
    val until = daily.pauseUntil(skip, now, 4, 0, 0)!!
    assertEquals(at("06:45"), until)
    assertNull(daily.pauseUntil(skip, now, 5, 0, 0))
    assertNull(daily.pauseUntil(skip.copy(start = at("06:31")), now, 4, 0, 0))
    assertNull(daily.pauseUntil(skip, at("06:30"), 4, 0, 0))
    assertNull(daily.pauseUntil(skip, now, 4, 0, until))
    val during = at("06:32")
    val coverage = Daily(base).resolve(during, until)
    assertEquals(at("13:45"), coverage.next(during, until)!!.start)
    assertFalse(Window(skip.start, until, false).fastStart(during, until, false))
    val resume = skip.copy(mode = "resume")
    assertEquals(0L,daily.pauseUntil(resume, during, 4, 0, until))
    assertNull(daily.pauseUntil(resume, until, 4, 0, until))
    assertEquals(at("06:30"),coverage.next(during,0)!!.start)
    assertEquals(at("13:45"),coverage.next(during,until)!!.start)
  }

  @Test fun tomorrowUsesCityMidnightAndArmsNextMorningWithoutReopening() {
    val now = at("14:00")
    val daily = Daily(base)
    val pause = PauseChoice("tomorrow", 1, at("16:25"), now)
    val until = daily.pauseUntil(pause,now,1,0,0)!!
    assertEquals(Instant.parse("2026-12-25T19:00:00Z").toEpochMilli(),until)
    val starts = daily.resolve(now,until).upcomingStarts(now,until)
    assertEquals(at("06:30")+86400000,starts.first())
    assertTrue(starts.all { it >= until })
    assertEquals(6,starts.size)
    assertNull(daily.pauseUntil(pause.copy(seenAt=now-86400000),now,1,0,0))
    assertNull(daily.pauseUntil(pause.copy(start=starts.first()),at("20:00"),1,0,0))
  }

  @Test fun skipCoversWholeMergedSessionAndLeavesLaterAlarms() {
    val daily = Daily(base.replace("16:15","13:45"))
    val now = at("13:00")
    val until = daily.pauseUntil(PauseChoice("skip",1,at("13:45"),now),now,1,0,0)!!
    assertEquals(at("14:15"),until)
    val next = daily.resolve(now,until).next(now,until)!!
    assertEquals(listOf("maghrib"),next.ids)
  }

  @Test fun fridayOnlyStillHasAnotherAlarmAfterSkip() {
    val daily = Daily(JSONObject(base).put("plans",JSONObject()).toString())
    val now = at("14:15")
    val next = at("13:45")+7*86400000L
    val until = daily.pauseUntil(PauseChoice("skip",1,next,now),now,1,0,0)!!
    assertEquals(next+7*86400000L,daily.resolve(now,until).next(now,until)!!.start)
  }

  @Test fun midnightDoesNotStartHalfOfAnOvernightPeriod() {
    val midnight = at("00:00")+86400000L
    val overnight = Session(midnight-60000,midnight+60000,listOf("isha"))
    val morning = Session(midnight+60000*30,midnight+60000*45,listOf("fajr"))
    val coverage = Coverage(LocalDate.parse("2026-12-26"),listOf(overnight,morning),false)
    assertEquals(morning,coverage.next(midnight,midnight))
    assertEquals(listOf(morning.start),coverage.upcomingStarts(midnight-120000,midnight))
    assertFalse(Window(overnight.start,overnight.end,false).fastStart(midnight,midnight,false))
  }
}
