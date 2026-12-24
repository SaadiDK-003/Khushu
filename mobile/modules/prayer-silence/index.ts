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
  policy: boolean;
  exact: boolean;
  state: "none" | "active" | "inactive" | "unknown" | "disabled" | "missing";
  exceptions: boolean;
  error: Issue | null;
  lastIssue: Issue | null;
  cancelled: boolean;
  revision: number;
  start: number;
  end: number;
  on: number;
  off: number;
  startEvent: number;
  endEvent: number;
};
interface Bridge {
  addListener(
    event: "onStatus",
    listener: (status: Status) => void,
  ): { remove(): void };
  getStatus(): Promise<Status>;
  replaceSchedule(start: number, end: number): Promise<Status>;
  endCurrentWindow(): Promise<Status>;
  openSettings(alarms: boolean): Promise<void>;
}

export const silence =
  Platform.OS === "android"
    ? requireOptionalNativeModule<Bridge>("PrayerSilence")
    : null;
