import type { Status } from "../../modules/prayer-silence";

// Only native observations can establish activation. An expired time alone
// cannot establish that the rule was released.
export function sessionView(status?: Status) {
  const active = status?.state === "active";
  const pending = !!status && !status.cancelled && status.end > status.asOf;
  const future = pending && status.start > status.asOf;
  const ready = !!status?.policy && status.exact;
  const blocked = status?.state === "disabled" || status?.state === "missing";
  const uncertain =
    !!status?.revision && status.state === "unknown" && !status.cancelled;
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
    ready,
    canStop,
    showTimes: !!status?.revision && canStop,
    canSchedule: ready && !blocked && !canStop,
    stopLabel: future && !active ? "cancelSession" : "stop",
  } as const;
}
