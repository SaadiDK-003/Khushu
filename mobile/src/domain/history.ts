import type { SilencePeriod } from "../../modules/prayer-silence";

export function periodStatus(row: SilencePeriod, now: number) {
  if (!row.ended) {
    if (now >= row.end) return "End not recorded";
    return row.startConfirmed ? "Start confirmed" : "Start requested";
  }
  if (row.startConfirmed && row.endConfirmed) return "Confirmed";
  if (!row.startConfirmed && !row.endConfirmed) return "Requests sent";
  return row.endConfirmed ? "End confirmed" : "End requested";
}
