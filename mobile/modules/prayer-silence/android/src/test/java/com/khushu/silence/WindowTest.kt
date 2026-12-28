package com.khushu.silence

import org.junit.Assert.*
import org.junit.Test

class WindowTest {
  private val window = Window(120000, 720000, false)

  @Test fun recoveryOnlyForExpiredAppliedWindowWithLostAccess() {
    assertTrue(window.recoveryDue(window.end, window.end, true, false))
    assertFalse(window.recoveryDue(window.end - 1, window.end, true, false))
    assertFalse(window.recoveryDue(window.end, window.end, false, false))
    assertFalse(window.recoveryDue(window.end, window.end, true, true))
    val later = Window(window.end + 1, window.end + 60000, false)
    assertFalse(later.recoveryDue(later.end, window.end, true, false))
  }

  @Test fun boundaries() {
    assertEquals(Phase.WAIT, window.phase(119999))
    repeat(2) { assertEquals(Phase.APPLY, window.phase(120000)) }
    assertEquals(Phase.RELEASE, window.phase(720000))
    assertEquals(Phase.RELEASE, window.phase(900000))
    assertEquals(Phase.RELEASE, window.copy(cancelled = true).phase(200000))
  }

  @Test fun cancellationSurvivesReloadAndOldCallbacks() {
    // Reconstruct the window from persisted values, as the receiver does.
    for (cancelAt in listOf(100000L, 180000L)) {
      val restored = Window(window.start, window.end, cancelled = true)
      for (event in listOf(cancelAt, maxOf(cancelAt, window.start), window.end - 1, window.end)) {
        assertEquals(Phase.RELEASE, restored.prepare({ event }, { fail() }, { fail() }))
      }
      val next = Window(window.end + 120000, window.end + 720000, cancelled = false)
      assertEquals(Phase.WAIT, next.phase(window.end))
      assertEquals(Phase.APPLY, next.phase(next.start))
    }
  }

  @Test fun developerDurations() {
    for (minutes in listOf(1, 2, 3, 10, 15)) {
      val session = window.copy(end = window.start + minutes * 60000L)
      assertTrue(session.valid(0))
      assertEquals(Phase.APPLY, session.phase(session.end - 1))
      assertEquals(Phase.RELEASE, session.phase(session.end))
    }
    for (minutes in listOf(0, 4, 9, 16))
      assertFalse(window.copy(end = window.start + minutes * 60000L).valid(0))
  }

  @Test fun validate() {
    assertTrue(window.valid(0))
    assertTrue(window.copy(end = 1020000).valid(0))
    assertFalse(window.valid(120000))
    assertFalse(window.copy(end = 0).valid(0))
  }

  @Test fun recoveryComesFirst() {
    val alarms = mutableListOf<Long>()
    assertEquals(Phase.WAIT, window.prepare({ 0 }, { alarms.add(it) }, { alarms.add(it) }))
    assertEquals(listOf(window.end, window.start), alarms)
    assertThrows(SecurityException::class.java) {
      window.prepare({ 0 }, { throw SecurityException() }, { fail("unsafe start") })
    }
  }

  @Test fun staleDuringRegistration() {
    var now = window.start
    val phase = window.prepare({ now }, { now = it }, { fail("expired") })
    assertEquals(Phase.RELEASE, phase)
    val cancelled = window.copy(cancelled = true)
    assertEquals(Phase.RELEASE, cancelled.prepare({ 0 }, { fail() }, { fail() }))
  }
}
