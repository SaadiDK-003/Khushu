package com.khushu.silence

import com.batoulapps.adhan.CalculationMethod
import com.batoulapps.adhan.Coordinates
import com.batoulapps.adhan.Madhab
import com.batoulapps.adhan.PrayerTimes
import com.batoulapps.adhan.data.DateComponents
import org.json.JSONArray
import org.json.JSONObject
import java.time.DayOfWeek
import java.time.Instant
import java.time.LocalDate
import java.time.LocalTime
import java.time.ZoneId

internal data class Session(val start: Long, val end: Long, val ids: List<String>) {
  // Recheck the clock after AlarmManager returns. A late start must never
  // turn silence on after the protected interval.
  fun protectEnd(
    clock: () -> Long, armEnd: (Long) -> Unit, armRetry: (Long) -> Unit,
    protectAccessLoss: (Long) -> Unit = {}
  ): Boolean {
    if (clock() !in start until end) return false
    armEnd(end)
    if (clock() !in start until end) return false
    // If Android drops END after lock-screen cleanup, no receiver will be
    // running to arrange a retry. Reserve it before requesting silence.
    armRetry(end + 120_000L)
    if (clock() !in start until end) return false
    protectAccessLoss(end)
    return clock() in start until end
  }

  fun json() = JSONObject().put("start", start).put("end", end).put("ids", JSONArray(ids))
}

internal fun mergeSessions(rows: List<Session>): List<Session> {
  val result = mutableListOf<Session>()
  for (row in rows.sortedBy { it.start }) {
    val last = result.lastOrNull()
    if (last == null || last.end < row.start) result.add(row)
    else result[result.lastIndex] = Session(last.start, maxOf(last.end, row.end),
      (last.ids + row.ids).distinct())
  }
  return result
}

internal data class Coverage(val today: LocalDate, val sessions: List<Session>, val clockConflict: Boolean) {
  // Include a guard day on each side for intervals crossing midnight.
  val through get() = today.plusDays(7)
  fun next(now: Long, suppressedUntil: Long): Session? = sessions.firstOrNull {
    it.end > now && it.start >= suppressedUntil
  }
  fun json() = JSONArray(sessions.map { it.json() }).toString()
}

// This immutable copy is independent of SQLite and the React Native process.
internal class Daily(source: String) {
  private val data = JSONObject(source)
  val city = data.getString("city")
  val zone = ZoneId.of(data.getString("zone"))
  private val coordinates = Coordinates(data.getDouble("latitude"), data.getDouble("longitude"))
  private val method = when (data.getString("method")) {
    "Karachi" -> CalculationMethod.KARACHI
    "MuslimWorldLeague" -> CalculationMethod.MUSLIM_WORLD_LEAGUE
    "UmmAlQura" -> CalculationMethod.UMM_AL_QURA
    else -> throw IllegalArgumentException("method")
  }
  private val params = method.parameters.apply {
    madhab = if (data.getBoolean("hanafi")) Madhab.HANAFI else Madhab.SHAFI
  }
  private val plans = data.getJSONObject("plans")
  private val special = data.optJSONObject("special")
  private val friday = special?.optJSONObject("jumuah")
  private val ramadan = special?.optJSONObject("ramadan")?.takeIf { it.getBoolean("enabled") }
  private val first = ramadan?.let { LocalDate.parse(it.getString("first")) }
  private val days = ramadan?.getInt("days") ?: 0
  private val names = listOf("fajr", "dhuhr", "asr", "maghrib", "isha")

  init {
    require(data.getInt("version") == 1 && city.isNotBlank())
    require(ramadan == null || days in 29..30)
    require(names.any { plans.has(it) } || friday != null)
  }

  private fun local(date: LocalDate, clock: String): Long? {
    require(clock.matches(Regex("([01][0-9]|2[0-3]):[0-5][0-9]")))
    val time = date.atTime(LocalTime.parse(clock))
    // Reject both gaps and folds. Never silently shift a mosque time.
    val offsets = zone.rules.getValidOffsets(time)
    if (offsets.size != 1) return null
    return time.toInstant(offsets.single()).toEpochMilli()
  }

  fun rows(date: LocalDate, onConflict: () -> Unit = { throw IllegalArgumentException("Clock conflict") }): List<Session> {
    val solar by lazy {
      val t = PrayerTimes(coordinates, DateComponents(date.year, date.monthValue, date.dayOfMonth), params)
      listOf(t.fajr, t.dhuhr, t.asr, t.maghrib, t.isha)
    }
    return names.mapIndexedNotNull { i, name ->
      val replace = name == "dhuhr" && friday != null && date.dayOfWeek == DayOfWeek.FRIDAY
      val fast = if (name == "isha") date.plusDays(1) else date
      val seasonal = first != null && !fast.isBefore(first) && fast.isBefore(first.plusDays(days.toLong()))
      val plan = (if (replace) friday else
        (if (seasonal) ramadan?.getJSONObject("overrides")?.optJSONObject(name) else null)
          ?: plans.optJSONObject(name)) ?: return@mapIndexedNotNull null
      val lead = plan.getInt("lead")
      val duration = plan.getInt("duration")
      require(lead in 0..60 && duration in 1..120)
      fun clock(field: String): Long? {
        val value = local(date, plan.getString(field))
        if (value == null) onConflict()
        return value
      }
      val anchor = if (plan.has("jamaat")) {
        require(!plan.has("offset") && !plan.has("azaan"))
        clock("jamaat") ?: return@mapIndexedNotNull null
      } else {
        val delay = plan.getInt("offset")
        require(delay in 0..120)
        val base = if (plan.has("azaan")) {
          require(delay > 0)
          clock("azaan") ?: return@mapIndexedNotNull null
        } else solar[i].time / 60000 * 60000
        base + delay * 60000L
      }
      Session(anchor - lead * 60000L, anchor + duration * 60000L,
        listOf(if (replace) "jumuah" else name))
    }
  }

  fun resolve(now: Long, cutoff: Long = 0): Coverage {
    val today = Instant.ofEpochMilli(now).atZone(zone).toLocalDate()
    var conflict = false
    // A skipped Friday may be the only configured prayer this week.
    val lastDay = if (cutoff > now && names.none { plans.has(it) }) 15L else 8L
    val sessions = mergeSessions((-1L..lastDay).flatMap { rows(today.plusDays(it)) { conflict = true } })
    return Coverage(today, sessions.filter { it.end > now }, conflict)
  }

  // Bind the choice to the day and merged interval the user actually saw.
  fun pauseUntil(choice: PauseChoice, now: Long, revision: Long, ended: Long, paused: Long): Long? {
    if (choice.revision != revision || choice.seenAt > now) return null
    if (choice.mode == "resume") return if (paused > now) 0L else null
    if (paused > now) return null
    val coverage = resolve(now, ended)
    val next = coverage.next(now, ended) ?: return null
    if (next.start <= now || next.start != choice.start ||
        Instant.ofEpochMilli(choice.seenAt).atZone(zone).toLocalDate() != coverage.today) return null
    return when (choice.mode) {
      "skip" -> next.end
      "tomorrow" -> coverage.today.plusDays(1).atStartOfDay(zone).toInstant().toEpochMilli()
        .takeIf { next.start < it }
      else -> null
    }
  }

  fun verify(review: JSONObject, now: Long) {
    val at = review.getLong("now")
    require(at <= now && now - at < 300000)
    val expected = resolve(at)
    require(!expected.clockConflict)
    require(expected.today.toString() == review.getString("today"))
    val windows = review.getJSONArray("windows")
    require(expected.sessions.isNotEmpty() && windows.length() == expected.sessions.size)
    expected.sessions.forEachIndexed { i, item ->
      val row = windows.getJSONObject(i)
      require(row.getLong("start") == item.start && row.getLong("end") == item.end)
      require(row.getJSONArray("ids").toString() == JSONArray(item.ids).toString())
    }
    require(expected.sessions.first().end > now)
  }
}

// Keep later prayers independent of delivery of the preceding start or end.
// Slots are reused within a revision, so Android replaces rather than stacks alarms.
internal const val START_SLOTS = 6

internal fun Coverage.upcomingStarts(now: Long, suppressedUntil: Long): List<Long> =
  sessions.filter { it.start > now && it.start >= suppressedUntil }
    .take(START_SLOTS).map { it.start }

// Only the already published, unsuppressed first window can take this path.
// Every other delivery recomputes the city schedule, including stale callbacks.
internal fun Window.fastStart(now: Long, suppressedUntil: Long, applied: Boolean) =
  !applied && start >= suppressedUntil && phase(now) == Phase.APPLY

internal data class PauseChoice(val mode: String, val revision: Long, val start: Long, val seenAt: Long)
