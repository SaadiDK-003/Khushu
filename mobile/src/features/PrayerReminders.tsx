import { useState } from "react";
import { PermissionsAndroid, Platform, Pressable, View } from "react-native";
import { reminders, syncReminders, useReminderStatus } from "../data/reminders";
import { usePreferences } from "../data/preferences";
import { reminderChoices, type ReminderMinutes } from "../domain/reminders";
import { hasRecurringPrayer } from "../domain/selection";
import { Action, Copy, styles, useUI } from "./presentation";
import { Icon } from "./art";
import { Notice } from "./Notice";
import { SettingRow } from "./SettingRow";
import { Sheet } from "./Sheet";

const messages = {
  empty: "Save a regular Jamaat or Jummah time in Prayers to get reminders.",
  notifications:
    "Allow notifications for Khushu and turn on Prayer reminders in Android settings.",
  alarms: "Allow Alarms & reminders for Khushu in Android settings.",
  failed: "Couldn’t confirm your reminders. Please try again.",
};

export function PrayerReminders() {
  const { colors: c } = useUI();
  const data = usePreferences((state) => state.data);
  const { minutes, issue } = useReminderStatus();
  const [draft, select] = useState<ReminderMinutes>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!data) return null;
  const city = data.settings.city;
  const ready = hasRecurringPrayer(
    data.plans[city] ?? {},
    data.special?.[city],
    [],
  );
  const blocked = issue === "notifications" || issue === "alarms";
  const problem = error || (issue && messages[issue]);
  const close = () => {
    if (!busy) select(undefined);
  };

  async function save() {
    if (busy || !reminders || draft === undefined) return;
    setBusy(true);
    setError("");
    try {
      if (draft && blocked) {
        await reminders.openSettings(issue === "alarms");
        return;
      }
      if (draft) await requestAccess();
      await syncReminders(draft);
      if (!useReminderStatus.getState().issue) select(undefined);
    } catch {
      setError(messages.failed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <SettingRow
        icon="bell"
        title="Prayer reminders"
        value={
          issue && (minutes || issue === "failed")
            ? "Needs attention"
            : minutes
              ? minutes + " min before"
              : "Off"
        }
        press={() => {
          setError("");
          select(minutes);
        }}
      />
      {draft !== undefined && (
        <Sheet title="Prayer reminders" close={close} busy={busy}>
          <Copy color={c.muted} size={15}>
            Get a notification before each saved Jamaat in {city}. Your silence
            settings stay the same.
          </Copy>
          <View style={{ gap: 8 }}>
            {reminderChoices.map((value) => {
              const active = value === draft;
              return (
                <Pressable
                  accessibilityRole="radio"
                  accessibilityState={{ checked: active }}
                  key={value}
                  onPress={() => {
                    select(value);
                    setError("");
                  }}
                  style={[
                    styles.row,
                    {
                      minHeight: 54,
                      paddingHorizontal: 16,
                      borderWidth: 1,
                      borderRadius: 16,
                      borderColor: active ? c.accent : c.line,
                      backgroundColor: active ? c.tint : c.surface,
                    },
                  ]}
                >
                  <Icon
                    name={value ? "bell" : "quiet"}
                    color={active ? c.accent : c.muted}
                    size={20}
                  />
                  <View style={{ flex: 1 }}>
                    <Copy bold={active} color={active ? c.accent : c.ink}>
                      {value ? value + " minutes before" : "Off"}
                    </Copy>
                  </View>
                  {active && <Icon name="check" color={c.accent} size={21} />}
                </Pressable>
              );
            })}
          </View>
          {!reminders ? (
            <Notice tone="info" icon="info">
              Preview only. Reminders work in the Khushu Android app.
            </Notice>
          ) : draft && !ready ? (
            <Notice icon="clock">{messages.empty}</Notice>
          ) : problem && (draft || error || issue === "failed") ? (
            <Notice icon="issue">{problem}</Notice>
          ) : null}
          <Action
            title={draft && blocked ? "Open Android settings" : "Save"}
            disabled={
              !reminders ||
              busy ||
              (!!draft && !ready) ||
              (draft === minutes && !issue)
            }
            press={() => void save()}
          />
        </Sheet>
      )}
    </>
  );
}

async function requestAccess() {
  if (Number(Platform.Version) >= 33) {
    const permission = PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS;
    if (!(await PermissionsAndroid.check(permission))) {
      await PermissionsAndroid.request(permission);
    }
  }
}

export function ReminderTest() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<
    "scheduled" | "notifications" | "alarms" | "failed"
  >();
  async function start() {
    if (!reminders || busy) return;
    setBusy(true);
    try {
      if (result === "notifications" || result === "alarms") {
        await reminders.openSettings(result === "alarms");
        setResult(undefined);
      } else {
        await requestAccess();
        setResult(await reminders.testReminder());
      }
    } catch {
      setResult("failed");
    } finally {
      setBusy(false);
    }
  }
  return (
    <View style={{ gap: 10 }}>
      <Copy heading bold size={19}>
        Test notification
      </Copy>
      <Copy size={15}>
        Send one test notification in a minute. Your daily reminders and silence
        schedule stay the same.
      </Copy>
      {result && (
        <Notice tone={result === "scheduled" ? "info" : "review"} icon="bell">
          {result === "scheduled"
            ? "Test scheduled for one minute from now. Android may delay it in deep sleep."
            : messages[result]}
        </Notice>
      )}
      <Action
        disabled={busy || !reminders}
        title={
          result === "notifications" || result === "alarms"
            ? "Open Android settings"
            : "Send in 1 minute"
        }
        press={() => void start()}
      />
    </View>
  );
}
