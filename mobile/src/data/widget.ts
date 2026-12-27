import { requireOptionalNativeModule } from "expo";
import { useEffect } from "react";
import { AppState, Platform } from "react-native";
import { reminderSource } from "../domain/reminders";
import { usePreferences } from "./preferences";

const widget =
  Platform.OS === "android"
    ? requireOptionalNativeModule<{ publish(source: string): Promise<void> }>(
        "JamaatWidget",
      )
    : null;

// Publish only the local timetable. Notification access and silence status
// are intentionally irrelevant to the widget.
export function useJamaatWidget() {
  useEffect(() => {
    if (!widget) return;
    const bridge = widget;
    let previous: string | undefined;
    let pending = Promise.resolve();
    function refresh(force = false) {
      const { data } = usePreferences.getState();
      if (!data) return;
      const source = reminderSource(data);
      if (!force && previous === source) return;
      previous = source;
      pending = pending
        .then(() => bridge.publish(source))
        .catch(() => {
          previous = undefined;
          console.warn("Could not refresh the Jamaat widget.");
        });
    }
    refresh();
    const unsubscribe = usePreferences.subscribe(() => refresh());
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh(true);
    });
    return () => {
      unsubscribe();
      listener.remove();
    };
  }, []);
}
