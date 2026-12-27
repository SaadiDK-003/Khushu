import type { Status } from "../../modules/prayer-silence";
import { dailyReview, dailySource } from "./automation.ts";
import type { Plans } from "./daily.ts";
import type { PrayerId, Settings } from "./prayers.ts";
import type { Special } from "./special.ts";

type Schedule = {
  settings: Settings;
  plans: Plans;
  special?: Special;
  excluded?: PrayerId[];
};

export function editMode(
  status: Status | undefined,
  schedule: Schedule,
  remove: boolean,
) {
  if (!status?.dailyEnabled) return "save";
  if (status.applied || status.state === "active") return "active";
  const previousRelease =
    status.error === "unverified" &&
    status.supportsRuleState === false &&
    status.requestedState === "inactive";
  if (
    !status.policy ||
    !status.exact ||
    (status.error && !previousRelease) ||
    status.state === "disabled" ||
    status.state === "missing"
  )
    return "review";
  const { settings, plans, special } = schedule;
  if (
    (status.pauseUntil ?? 0) > status.asOf ||
    remove ||
    status.dailyCity !== settings.city ||
    status.dailySource !==
      dailySource(settings, plans, special, schedule.excluded)
  )
    return "review";
  return "update";
}

// Build from verified storage after the edit, never from a stale React render.
export function editReview(previous: Status, saved: Schedule, now: number) {
  const { settings, plans, special } = saved;
  if (!previous.dailyEnabled || previous.dailyCity !== settings.city) return;
  const review = dailyReview(settings, plans, special, now, saved.excluded);
  // Immediate activation requires the explicit warning and approval in Silence.
  if (!review.windows.length || review.windows[0]!.start <= now) return;
  return { ...review, editingRevision: previous.revision };
}

export function updateConfirmed(
  result: Status,
  review: NonNullable<ReturnType<typeof editReview>>,
) {
  return (
    result.dailyEnabled &&
    result.dailySource === review.source &&
    result.revision === review.editingRevision + 1 &&
    !result.error
  );
}
