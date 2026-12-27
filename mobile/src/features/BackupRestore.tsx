import { useState, useContext } from "react";
import { Pressable, View } from "react-native";
import { exportBackup, importBackup, shareBackup } from "../data/backupFiles";
import { regularReview } from "../domain/daily";
import { dateAt, dateLabel, places } from "../domain/prayers";
import { words } from "./prayerLabels";
import { usePreferences } from "../data/preferences";
import { summary, type Backup, type Preferences } from "../domain/backup";
import { SilenceContext } from "./useSilence";
import { Action, Copy, styles, useTimeFormat, useUI } from "./presentation";
import { Icon } from "./art";
import { Divider, SettingRow } from "./SettingRow";
import { Notice } from "./Notice";
import { Sheet } from "./Sheet";

function IncomingTimes({ data }: { data: Backup["data"] }) {
  const { city } = data.settings;
  const format = useTimeFormat(places[city][2]);
  const { colors: c } = useUI();
  const [date] = useState(() => dateAt(Date.now(), city));
  const plans = data.plans[city];
  if (!plans || !Object.keys(plans).length) return null;
  let rows;
  try {
    rows = regularReview(data.settings, date, plans);
  } catch {
    return <Copy size={14}>Regular times unavailable for this date.</Copy>;
  }
  return (
    <>
      <Copy bold size={14}>
        Regular times · {dateLabel(date, "en")}
      </Copy>
      {rows.map(
        ({ row, plan, timing }) =>
          plan && (
            <View
              key={row.id}
              style={[
                styles.row,
                { justifyContent: "space-between", flexWrap: "wrap" },
              ]}
            >
              <Copy size={14} color={c.muted}>
                {words.en[row.id]}
              </Copy>
              <Copy size={14}>
                {timing ? format(timing.anchor) : "Check time"}
              </Copy>
            </View>
          ),
      )}
    </>
  );
}

type Mode = "times" | "full";
type State =
  | { step: "home" }
  | { step: "saved"; name: string }
  | { step: "review"; mode: Mode; file: Backup; before: Preferences }
  | { step: "restored"; mode: Mode; before: Preferences; after: Preferences }
  | { step: "undone" };

export function BackupRestore({ close }: { close: () => void }) {
  const { colors: c } = useUI();
  const { data, restore, undoRestore } = usePreferences();
  const [state, set] = useState<State>({ step: "home" });
  const [busy, wait] = useState(false);
  const [error, fail] = useState("");
  const enabled = useContext(SilenceContext)?.status?.dailyEnabled;
  if (!data) return null;
  const incoming = state.step === "review" ? state.file : undefined;
  const source = incoming?.data ?? data;
  const { cities, count } = summary(source);
  const timesOnly =
    (state.step === "review" || state.step === "restored") &&
    state.mode === "times";
  const local = state.step === "review" ? state.before.settings : data.settings;
  const hasTimes = !!Object.keys(source.plans[local.city] ?? {}).length;
  const title =
    state.step === "review"
      ? timesOnly
        ? "Review Jamaat times"
        : "Review full backup"
      : state.step === "restored"
        ? timesOnly
          ? "Jamaat times updated"
          : "Backup restored"
        : state.step === "saved"
          ? "Backup saved"
          : "Backup & restore";
  async function pick(mode: "save" | "open" | "share") {
    if (!data || busy) return;
    wait(true);
    fail("");
    try {
      if (mode === "share") {
        await shareBackup(data);
      } else if (mode === "save") {
        const name = await exportBackup(data);
        if (name) set({ step: "saved", name });
      } else {
        const file = await importBackup();
        if (file) set({ step: "review", mode: "times", file, before: data });
      }
    } catch {
      fail(
        mode === "share"
          ? "Couldn’t open sharing. Create a backup and share it from your files instead."
          : mode === "save"
            ? "Couldn’t verify the backup. Choose a writable folder and try again."
            : "Choose a valid Khushu .json backup up to 64 KB. Your settings haven’t changed.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <Sheet
      title={title}
      close={() => {
        if (!busy) close();
      }}
      busy={busy}
    >
      {state.step === "home" && (
        <>
          <Copy size={15} color={c.muted}>
            Save your setup or share it with a friend. They can review the times
            and adjust their own copy.
          </Copy>
          <View
            style={[
              styles.panel,
              {
                gap: 0,
                borderColor: c.line,
                paddingVertical: 4,
                paddingHorizontal: 14,
              },
            ]}
          >
            <SettingRow
              icon="exportFile"
              title="Create backup"
              press={() => void pick("save")}
            />
            <Divider />
            <SettingRow
              icon="share"
              title="Share setup"
              press={() => void pick("share")}
            />
            <Divider />
            <SettingRow
              icon="importFile"
              title="Restore from file"
              press={() => void pick("open")}
            />
          </View>
          <View style={[styles.row, { alignItems: "flex-start" }]}>
            <Icon name="info" size={18} color={c.muted} />
            <View style={{ flex: 1 }}>
              <Copy size={14} color={c.muted}>
                The file includes Jamaat times, special schedules and silence
                preferences for{" "}
                {cities.length === 1
                  ? source.settings.city
                  : "all " +
                    cities.length +
                    " cities (" +
                    cities.join(", ") +
                    ")"}
                .
              </Copy>
            </View>
          </View>
        </>
      )}
      {state.step === "saved" && (
        <>
          <Notice tone="info" icon="saved" title="Saved in your chosen folder">
            {state.name}
          </Notice>
          <Copy size={15} color={c.muted}>
            On another phone, open Settings → Backup &amp; restore → Restore
            from file in Khushu and select this file.
          </Copy>
        </>
      )}
      {state.step === "review" && (
        <>
          {timesOnly && !hasTimes ? (
            <Notice icon="info" title={"No regular times for " + local.city}>
              This file covers {cities.join(", ")}. Check your city in Settings
              or review the full backup.
            </Notice>
          ) : (
            <View
              style={{
                gap: 8,
                backgroundColor: c.tint,
                padding: 16,
                borderRadius: 18,
              }}
            >
              <View style={styles.row}>
                <Icon name="archive" color={c.accent} />
                <Copy bold size={18}>
                  {timesOnly ? local.city : source.settings.city}
                </Copy>
              </View>
              {!timesOnly && (
                <Copy size={15}>
                  {count} regular {count === 1 ? "Jamaat" : "Jamaats"} ·{" "}
                  {cities.length} {cities.length === 1 ? "city" : "cities"}
                </Copy>
              )}
              {!timesOnly && cities.length > 1 && (
                <Copy size={14}>{cities.join(", ")}</Copy>
              )}
              <Copy size={14} color={c.muted}>
                Created{" "}
                {new Date(state.file.createdAt).toLocaleDateString("en", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </Copy>
              <IncomingTimes
                key={state.mode}
                data={
                  timesOnly ? { settings: local, plans: source.plans } : source
                }
              />
            </View>
          )}
          {timesOnly ? (
            hasTimes && (
              <Copy size={15} color={c.muted}>
                Only the times shown will change. Your silence settings, special
                schedules and other cities stay the same.
              </Copy>
            )
          ) : (
            <Notice icon="info" title="Replace saved settings?">
              This replaces prayer settings for all cities. Your phone’s current
              silence schedule stays unchanged. You can edit times later in
              Prayers.
            </Notice>
          )}
          {(!timesOnly || hasTimes) && (
            <Action
              title={
                timesOnly ? "Use Jamaat times only" : "Restore complete setup"
              }
              press={() => {
                try {
                  const after = restore(
                    state.before,
                    state.file.data,
                    state.mode,
                  );
                  set({
                    step: "restored",
                    mode: state.mode,
                    before: state.before,
                    after,
                  });
                  fail("");
                } catch {
                  fail(
                    "Couldn’t confirm the restore. Check your settings before trying again.",
                  );
                }
              }}
            />
          )}
          <Pressable
            accessibilityRole="button"
            style={styles.tap}
            onPress={() => {
              set({ ...state, mode: timesOnly ? "full" : "times" });
              fail("");
            }}
          >
            <Copy color={c.accent} bold>
              {timesOnly ? "Review complete setup" : "Back to Jamaat times"}
            </Copy>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            style={styles.tap}
            onPress={() => {
              set({ step: "home" });
              fail("");
            }}
          >
            <Copy color={c.accent} bold>
              Cancel
            </Copy>
          </Pressable>
        </>
      )}
      {state.step === "restored" && (
        <>
          <Notice
            icon="saved"
            tone="info"
            title={
              timesOnly
                ? "Regular times saved for " + local.city
                : "Your prayer settings are restored"
            }
          >
            {enabled
              ? "Your previous silence schedule is still in use. Review and apply changes in Silence."
              : "Review your times in Silence before turning on daily silence."}
          </Notice>
          <Action title="Done" press={close} />
          <Pressable
            accessibilityRole="button"
            style={[styles.tap, styles.row]}
            onPress={() => {
              try {
                undoRestore(state.after, state.before);
                set({ step: "undone" });
                fail("");
              } catch {
                fail("Couldn’t undo the restore. Check your current settings.");
              }
            }}
          >
            <Icon name="refresh" color={c.accent} size={17} />
            <Copy bold color={c.accent}>
              {timesOnly ? "Undo changes" : "Undo restore"}
            </Copy>
          </Pressable>
        </>
      )}
      {state.step === "undone" && (
        <Notice icon="saved" tone="info">
          Your previous settings are back.
        </Notice>
      )}
      {(state.step === "undone" || state.step === "saved") && (
        <Action title="Done" press={close} />
      )}
      {busy && (
        <Copy center color={c.muted}>
          Please wait…
        </Copy>
      )}
      {!!error && (
        <Notice tone="problem" icon="issue">
          {error}
        </Notice>
      )}
    </Sheet>
  );
}
