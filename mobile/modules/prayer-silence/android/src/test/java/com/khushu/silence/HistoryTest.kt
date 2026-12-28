package com.khushu.silence

import org.json.JSONArray
import org.junit.Assert.*
import org.junit.Test

class HistoryTest {
  private val start = HistoryEvent(2, 100, 200, true, 101, false)
  private val end = start.copy(active = false, at = 205)
  private fun add(before: String, event: HistoryEvent) =
    updateHistory(before, event, "dhuhr,asr", "Asia/Karachi")

  @Test fun retainsFirstRequestsAcrossRetriesAndReload() {
    val open = add("[]", start)
    assertEquals(open, add(open, start.copy(at = 140)))
    val done = add(open, end)
    assertEquals(done, add(done, end.copy(at = 340)))
    val row = JSONArray(done).getJSONObject(0)
    assertEquals(101L, row.getLong("started"))
    assertEquals(205L, row.getLong("ended"))
    assertFalse(row.getBoolean("startConfirmed"))
    assertFalse(row.getBoolean("endConfirmed"))
    assertEquals("dhuhr,asr", row.getString("ids"))
    assertEquals("Asia/Karachi", row.getString("zone"))
  }

  @Test fun recordedObservationsAndEarlyEnd() {
    val open = add("[]", start.copy(confirmed = true))
    val row = JSONArray(add(open, end.copy(at = 151, confirmed = true))).getJSONObject(0)
    assertTrue(row.getBoolean("startConfirmed"))
    assertTrue(row.getBoolean("endConfirmed"))
    assertEquals(151L, row.getLong("ended"))
    assertEquals(200L, row.getLong("end"))
  }

  @Test fun clearOrOtherWindowCannotCreateOrCloseAnEntry() {
    assertEquals("[]", add("[]", end))
    val open = add("[]", start)
    assertEquals(open, add(open, end.copy(revision = 3)))
    assertEquals(open, add(open, end.copy(start = 300)))
    assertFalse(JSONArray(open).getJSONObject(0).has("ended"))
  }

  @Test fun boundsHistoryAndRecoversFromBrokenData() {
    var data = "broken"
    repeat(40) { data = add(data, start.copy(revision = it.toLong())) }
    val rows = JSONArray(data)
    assertEquals(30, rows.length())
    assertEquals("39/100", rows.getJSONObject(0).getString("key"))
    assertEquals("10/100", rows.getJSONObject(29).getString("key"))
  }
}
