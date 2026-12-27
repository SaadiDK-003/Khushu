import type { Status } from "../../modules/prayer-silence";

// Only native observations can establish activation. An expired time alone
// cannot establish that the rule was released.
export function sessionView(status?: Status) {
  const dailyOff =
    !!status?.dailySource && !status.dailyEnabled && !status.applied;
  const active = status?.state === "active";
  const pending = !!status && !status.cancelled && status.end > status.asOf;
  const future = pending && status.start > status.asOf;
  const ready = !!status?.policy && status.exact;
  const blocked = status?.state === "disabled" || status?.state === "missing";
  // Older Android can accept a rule request without exposing its activation.
  // Only the current native call is evidence. Never use lastIssue or elapsed time.
  const request =
    status?.supportsRuleState === false &&
    status.revision > 0 &&
    status.state === "unknown" &&
    status.error === "unverified" &&
    ready
      ? (status.requestedState ?? null)
      : null;
  const releaseRequested = request === "inactive" && !pending;
  const uncertain =
    !!status?.revision &&
    status.state === "unknown" &&
    !releaseRequested &&
    !dailyOff;
  const canStop = active || pending || uncertain;
  const heading = active
    ? "active"
    : future && ready && !blocked && !status.error
      ? "scheduled"
      : status?.cancelled
        ? "cancelled"
        : canStop
          ? "unknown"
          : "title";
  return {
    heading,
    request,
    releaseRequested,
    ready,
    canStop,
    showTimes: !!status?.revision && canStop,
    canSchedule:
      !status?.dailyEnabled &&
      ready &&
      !blocked &&
      !canStop &&
      (!status?.cancelled ||
        status.state === "inactive" ||
        releaseRequested ||
        dailyOff),
    stopLabel: future && !active ? "cancelSession" : "stop",
  } as const;
}

// A resume read or an alarm event can finish arriving after a newer toggle.
// A disable keeps the schedule revision, so revision alone cannot order them.
export function acceptStatus(current: Status | undefined, result: Status) {
  if (!current) return result;
  if (result.revision !== current.revision)
    return result.revision > current.revision ? result : current;
  // Only publishing a NEW revision can re-enable a disabled daily schedule.
  if (current.dailySource && !current.dailyEnabled && result.dailyEnabled)
    return current;
  return result;
}
