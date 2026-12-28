import { prepareUpcoming } from "./daily.ts";
import { seasonalReminders } from "./seasonal.ts";
import { previewForDay } from "./silencePreview.ts";

// Tabs unmount on navigation. Keep one result per display calculation across
// visits. The preferences store replaces edited objects, and each call includes
// the city date. Never cache the current instant or a review used to set alarms.
function lastDisplay<Args extends unknown[], Result>(
  calculate: (...args: Args) => Result,
) {
  let last: { args: Args; result: Result } | undefined;
  return (...args: Args): Result => {
    if (
      last &&
      args.length === last.args.length &&
      args.every((value, i) => Object.is(value, last?.args[i]))
    )
      return last.result;
    const result = calculate(...args);
    last = { args, result };
    return result;
  };
}

export const upcomingForDisplay = lastDisplay(prepareUpcoming);
export const seasonalForDisplay = lastDisplay(seasonalReminders);
export const silenceForDisplay = lastDisplay(previewForDay);
