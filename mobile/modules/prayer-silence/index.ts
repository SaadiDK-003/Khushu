import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

export type Issue =
  | "failed"
  | "access"
  | "invalid"
  | "busy"
  | "disabled"
  | "removed"
  | "unverified";
export type Status = {
  asOf: number;
  dailySource: string | null;
  dailyEnabled: boolean;
  pauseUntil?: number;
  pauseMode?: "skip" | "tomorrow" | null;
  dailyCity: string | null;
  clockConflict: boolean;
  through: string | null;
  contributors: string | null;
  applied: boolean;
  dndOff?: boolean;
  policy: boolean;
  exact: boolean;
  state: "none" | "active" | "inactive" | "unknown" | "disabled" | "missing";
  supportsRuleState: boolean;
  requestedState: "active" | "inactive" | null;
  exceptions: boolean;
  error: Issue | null;
  lastIssue: Issue | null;
  cancelled: boolean;
  revision: number;
  start: number;
  end: number;
  on: number;
  off: number;
  startRequest: number;
  endRequest: number;
  startEvent: number;
  endEvent: number;
};
export type SilencePeriod = {
  key: string;
  ids: string;
  zone: string;
  start: number;
  end: number;
  started: number;
  startConfirmed: boolean;
  ended?: number;
  endConfirmed?: boolean;
};

interface Bridge {
  getHistory?(): Promise<SilencePeriod[]>;
  clearHistory?(): Promise<void>;
  addListener(
    event: "onStatus",
    listener: (status: Status) => void,
  ): { remove(): void };
  isBackgroundRestricted?(): Promise<boolean>;
  getStatus(): Promise<Status>;
  publishDaily(review: string): Promise<Status>;
  changePause?(
    mode: "skip" | "tomorrow" | "resume",
    revision: number,
    start: number,
    seenAt: number,
  ): Promise<Status>;
  disableDaily(): Promise<Status>;
  endDaily(end: number): Promise<Status>;
  replaceSchedule(start: number, end: number): Promise<Status>;
  endCurrentWindow(): Promise<Status>;
  openSettings(alarms: boolean): Promise<void>;
}

export const silence =
  Platform.OS === "android"
    ? requireOptionalNativeModule<Bridge>("PrayerSilence")
    : null;
