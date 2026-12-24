package com.khushu.silence

import org.junit.Assert.*
import org.junit.Test

class WindowTest {
  private val window = Window(120000, 720000, false)

  @Test fun boundaries() {
    assertEquals(Phase.WAIT, window.phase(119999))
    repeat(2) { assertEquals(Phase.APPLY, window.phase(120000)) }
    assertEquals(Phase.RELEASE, window.phase(720000))
    assertEquals(Phase.RELEASE, window.phase(900000))
    assertEquals(Phase.RELEASE, window.copy(cancelled = true).phase(200000))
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
