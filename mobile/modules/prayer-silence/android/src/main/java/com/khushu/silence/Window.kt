package com.khushu.silence

internal enum class Phase { WAIT, APPLY, RELEASE }

internal data class Window(val start: Long, val end: Long, val cancelled: Boolean) {
  fun phase(now: Long): Phase = when {
    cancelled || now >= end -> Phase.RELEASE
    now < start -> Phase.WAIT
    else -> Phase.APPLY
  }

  fun valid(now: Long) = start > now && start <= now + 120_000 &&
    end - start in setOf(600_000L, 900_000L)
}

// Check the clock again after each potentially slow system call.
internal fun Window.prepare(
  clock: () -> Long,
  scheduleEnd: (Long) -> Unit,
  scheduleStart: (Long) -> Unit
): Phase {
  if (phase(clock()) == Phase.RELEASE) return Phase.RELEASE
  scheduleEnd(end)
  if (phase(clock()) == Phase.WAIT) scheduleStart(start)
  return phase(clock())
}
