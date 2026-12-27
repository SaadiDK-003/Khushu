import { requireOptionalNativeModule } from "expo";
import { useEffect } from "react";
import { AppState, Platform } from "react-native";
import { create } from "zustand";
import { reminderSource, type ReminderMinutes } from "../domain/reminders";
import { usePreferences } from "./preferences";

type Status = {
  minutes: ReminderMinutes;
  issue: "" | "empty" | "notifications" | "alarms" | "failed";
};
type Bridge = {
  testReminder(): Promise<"notifications" | "alarms" | "scheduled">;
  sync(source: string, minutes: ReminderMinutes | -1): Promise<Status>;
  openSettings(alarms: boolean): Promise<void>;
};
export const reminders =
  Platform.OS === "android"
    ? requireOptionalNativeModule<Bridge>("PrayerReminders")
    : null;

export const useReminderStatus = create<Status>(() => ({
  minutes: 0,
  issue: "",
}));
let pending = Promise.resolve();
// Serialize edits, resume checks and permission results. Only a Save tap
// supplies a new minute choice. Always read the latest committed timetable.
export function syncReminders(minutes: ReminderMinutes | -1 = -1) {
  pending = pending
    .then(async () => {
      if (!reminders) return;
      const data = usePreferences.getState().data;
      if (!data && minutes !== 0) throw Error("Timetable unavailable");
      const result = await reminders.sync(
        data && minutes !== 0 ? reminderSource(data) : "",
        minutes,
      );
      useReminderStatus.setState(result);
    })
    .catch(() => useReminderStatus.setState({ issue: "failed" }));
  return pending;
}

export function useReminderSync() {
  useEffect(() => {
    if (!reminders) return;
    void syncReminders();
    const unsubscribe = usePreferences.subscribe((next, previous) => {
      if (next.data !== previous.data) void syncReminders();
    });
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") void syncReminders();
    });
    return () => {
      unsubscribe();
      listener.remove();
    };
  }, []);
}
