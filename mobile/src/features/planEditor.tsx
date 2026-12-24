import type { Scope } from "../domain/special";
import { Stepper } from "./Stepper";
import { initialDuration, planWindow } from "../domain/daily";
import { useState } from "react";
import { View, Pressable, Platform, Switch } from "react-native";
import DateTimePicker, {
  DateTimePickerAndroid,
} from "@react-native-community/datetimepicker";
import { useCalendars } from "expo-localization";
import { usePreferences } from "../data/preferences";
import {
  suggestedDelay,
  dateAt,
  dateLabel,
  places,
  type Settings,
  type Entry,
  type Plan,
} from "../domain/prayers";
import { Sheet } from "./Sheet";
import { Action, Copy, styles, useTimeFormat, useUI } from "./presentation";
import { words } from "./prayerLabels";
import { translations } from "./labels";

function Choices<
  K extends "fixed" | "beginning" | "delay" | "calculated" | "mosque",
>({
  label,
  options,
  value,
  change,
}: {
  label: string;
  options: readonly K[];
  value: K | undefined;
  change: (choice: K) => void;
}) {
  const { lang, colors: c } = useUI(),
    t = words[lang];
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={[
        styles.row,
        { gap: 4, backgroundColor: c.tint, padding: 4, borderRadius: 18 },
      ]}
    >
      {options.map((option) => {
        const selected = value === option;
        return (
          <Pressable
            key={option}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            onPress={() => change(option)}
            style={[
              styles.tap,
              {
                flex: 1,
                paddingVertical: 6,
                paddingHorizontal: 4,
                borderRadius: 14,
                backgroundColor: selected ? c.button : "transparent",
              },
            ]}
          >
            <Copy center bold size={14} color={selected ? c.buttonText : c.ink}>
              {t[option]}
            </Copy>
          </Pressable>
        );
      })}
    </View>
  );
}

export function PlanEditor({
  date,
  settings,
  row,
  saved,
  scope = "regular",
  close,
}: {
  date: string;
  settings: Settings;
  row: Entry;
  saved?: Plan;
  scope?: Scope;
  close: () => void;
}) {
  const { colors: c, lang } = useUI(),
    t = words[lang];
  const special = usePreferences((s) => s.data?.special?.[settings.city]);
  const saveSpecial = usePreferences((s) => s.saveSpecial);
  const friday = scope === "jumuah",
    seasonal = scope === "ramadan";
  const canRemove = seasonal ? !!special?.ramadan?.overrides[row.id] : !!saved;
  const removeTitle = seasonal
    ? "Use regular schedule"
    : friday
      ? "Remove Jummah"
      : t.remove;
  const [jamaat, set] = useState(saved?.jamaat);
  const [mode, chooseMode] = useState<"fixed" | "beginning" | "delay">(
    saved?.offset === undefined
      ? "fixed"
      : saved.offset === 0
        ? "beginning"
        : "delay",
  );
  const [delay, setDelay] = useState(
    saved?.offset ||
      (seasonal && (row.id === "fajr" || row.id === "maghrib")
        ? 10
        : suggestedDelay[row.id]),
  );
  const [azaan, setAzaan] = useState(saved?.azaan);
  const [source, setSource] = useState<"calculated" | "mosque" | undefined>(
    saved?.azaan ? "mosque" : saved?.offset ? "calculated" : undefined,
  );
  const manual = mode === "delay" && source === "mosque";
  const input = manual ? azaan : jamaat;
  const [showPicker, pick] = useState(false);
  const [lead, early] = useState(saved?.lead ?? 0);
  const standard = usePreferences(
    (s) => s.data?.durations?.[settings.city] ?? initialDuration,
  );
  const [linked, link] = useState(
    scope === "regular" && (saved ? !!saved.useDefault : true),
  );
  const [custom, length] = useState(saved?.duration ?? standard);
  const duration = linked ? standard : custom;
  const [error, fail] = useState(false);
  const [remove, confirm] = useState(false);
  const store = usePreferences((s) => s.savePlan);
  const zone = places[settings.city][2];
  const format = useTimeFormat(zone);
  const is24Hour = useCalendars()[0]?.uses24hourClock ?? false;
  const [h, m] = (input ?? row.clock).split(":").map(Number);
  const value = new Date(2024, 0, 15, h!, m!);
  function resetPicker() {
    pick(false);
    confirm(false);
    fail(false);
  }
  function select(time: Date) {
    const update = manual ? setAzaan : set;
    update(
      [time.getHours(), time.getMinutes()]
        .map((v) => String(v).padStart(2, "0"))
        .join(":"),
    );
    confirm(false);
    fail(false);
  }
  function choose() {
    if (Platform.OS !== "android") {
      pick(!showPicker);
      return;
    }
    try {
      DateTimePickerAndroid.open({
        mode: "time",
        value,
        is24Hour,
        onValueChange: (_, v) => select(v),
        onError: () => fail(true),
      });
    } catch {
      fail(true);
    }
  }
  const common = { lead, duration, useDefault: linked };
  const plan: Plan | undefined =
    mode === "fixed"
      ? jamaat
        ? { ...common, jamaat }
        : undefined
      : mode === "beginning"
        ? { ...common, offset: 0 }
        : source === "calculated"
          ? { ...common, offset: delay }
          : manual && azaan
            ? { ...common, azaan, offset: delay }
            : undefined;
  function windowForDay() {
    if (!plan) return;
    try {
      return planWindow(settings, date, row, plan);
    } catch {
      return null;
    }
  }
  const interval = windowForDay();
  const anchor = interval?.anchor;
  function stamp(ms: number) {
    const d = dateAt(ms, settings.city);
    return (
      format(ms) + (d === date ? "" : " · " + (d < date ? t.before : t.after))
    );
  }
  function save() {
    try {
      if (!remove && !plan) return;
      const updated = remove ? undefined : plan;
      if (friday) saveSpecial(settings.city, { ...special, jumuah: updated });
      else if (seasonal) {
        if (!special?.ramadan) throw Error("Missing Ramadan dates");
        const overrides = { ...special.ramadan.overrides };
        if (updated) overrides[row.id] = updated;
        else delete overrides[row.id];
        saveSpecial(settings.city, {
          ...special,
          ramadan: { ...special.ramadan, overrides },
        });
      } else store(row.id, updated);
      close();
    } catch {
      fail(true);
    }
  }
  return (
    <Sheet
      title={
        friday
          ? t.jumuah
          : seasonal
            ? t.ramadan + " · " + t[row.id]
            : t[row.id] + " · " + t.jamaat
      }
      close={close}
    >
      <Copy color={c.muted} size={15}>
        {settings.city} · {dateLabel(date, lang)}
      </Copy>
      {friday && (
        <Copy size={14} color={c.muted}>
          Replaces Dhuhr on Fridays only. Start early to include the Khutbah.
        </Copy>
      )}
      {seasonal && (
        <Copy size={14} color={c.muted}>
          {row.id === "isha"
            ? "Only on evenings before a fast. Include Taraweeh in the quiet duration."
            : "Changes apply only to fasting days."}
        </Copy>
      )}
      <View
        style={[
          styles.row,
          { justifyContent: "space-between", flexWrap: "wrap" },
        ]}
      >
        <Copy>{t.begins}</Copy>
        <Copy bold>{format(row.ms)}</Copy>
      </View>
      <Choices
        label={t.jamaat}
        options={["fixed", "beginning", "delay"] as const}
        value={mode}
        change={(option) => {
          chooseMode(option);
          resetPicker();
        }}
      />
      {mode === "delay" && (
        <>
          <Copy bold>{t.azaan}</Copy>
          <Choices
            label={t.azaan}
            options={["calculated", "mosque"] as const}
            value={source}
            change={(option) => {
              setSource(option);
              resetPicker();
            }}
          />
          {!source && (
            <Copy color={c.muted} size={14}>
              {t.selectSource}
            </Copy>
          )}
        </>
      )}
      {(mode === "fixed" || manual) && (
        <>
          <Pressable
            accessibilityRole="button"
            onPress={choose}
            style={[
              styles.row,
              {
                backgroundColor: c.tint,
                borderRadius: 16,
                minHeight: 56,
                padding: 14,
                justifyContent: "space-between",
                flexWrap: "wrap",
              },
            ]}
          >
            <Copy bold>
              {anchor !== undefined
                ? format(manual ? anchor - delay * 60000 : anchor)
                : (input ?? (manual ? t.setAzaan : t.choose))}
            </Copy>
            {input && <Copy color={c.accent}>{t.change}</Copy>}
          </Pressable>
          {showPicker && (
            <DateTimePicker
              mode="time"
              display="spinner"
              value={value}
              onValueChange={(_, v) => select(v)}
            />
          )}
        </>
      )}
      {mode !== "fixed" && (mode === "beginning" || source) && (
        <>
          {mode === "delay" && (
            <Stepper
              label={t.minutesAfter}
              value={delay}
              min={1}
              max={120}
              change={setDelay}
            />
          )}
          <View
            style={[
              styles.row,
              { justifyContent: "space-between", flexWrap: "wrap" },
            ]}
          >
            <Copy bold>{t.jamaat}</Copy>
            <Copy bold color={c.accent}>
              {anchor !== undefined ? stamp(anchor) : "—"}
            </Copy>
          </View>
          <Copy size={14} color={c.muted}>
            {manual ? t.manualHint : t.automaticHint}
          </Copy>
        </>
      )}
      {anchor !== undefined && anchor < row.ms && (
        <Copy color={c.warning}>{t.warning}</Copy>
      )}
      {interval === null && <Copy color={c.warning}>{t.clockError}</Copy>}
      {error && <Copy color={c.warning}>{t.failure}</Copy>}
      {!remove && interval && (
        <>
          <Stepper
            label={t.lead}
            value={lead}
            min={0}
            max={60}
            change={early}
          />
          {scope === "regular" && (
            <View
              style={[
                styles.row,
                {
                  justifyContent: "space-between",
                  minHeight: 50,
                },
              ]}
            >
              <Copy>
                {t.useDefault} · {standard.toLocaleString(lang)}
                {"\u00a0"}
                {translations[lang].min}
              </Copy>
              <Switch
                accessibilityLabel={t.useDefault}
                style={{ minHeight: 48, minWidth: 48 }}
                value={linked}
                onValueChange={link}
                trackColor={{ true: c.accent }}
              />
            </View>
          )}
          {seasonal && row.id === "isha" && (
            <View style={styles.row}>
              {[60, 90, 120].map((n) => (
                <Pressable
                  key={n}
                  accessibilityRole="button"
                  accessibilityState={{ selected: duration === n }}
                  style={[
                    styles.tap,
                    {
                      flex: 1,
                      backgroundColor: duration === n ? c.button : c.tint,
                      borderRadius: 14,
                    },
                  ]}
                  onPress={() => length(n)}
                >
                  <Copy
                    bold
                    center
                    size={15}
                    color={duration === n ? c.buttonText : c.ink}
                  >
                    {n} {translations[lang].min}
                  </Copy>
                </Pressable>
              ))}
            </View>
          )}
          {!linked && (
            <Stepper
              label={t.duration}
              value={duration}
              min={1}
              max={120}
              change={length}
            />
          )}
          <View
            style={{
              borderTopColor: c.line,
              borderTopWidth: 1,
              paddingTop: 14,
              gap: 9,
            }}
          >
            <Copy bold size={18}>
              {t.quiet}
            </Copy>
            {(["start", "end"] as const).map((k) => (
              <View
                key={k}
                style={[
                  styles.row,
                  { justifyContent: "space-between", flexWrap: "wrap" },
                ]}
              >
                <Copy color={c.muted}>{t[k]}</Copy>
                <Copy bold>{stamp(interval[k])}</Copy>
              </View>
            ))}
          </View>
        </>
      )}
      <Copy size={14} color={c.muted}>
        {t.note}
      </Copy>
      {(interval || remove) && (
        <Action press={save} title={remove ? removeTitle : t.save} />
      )}
      {canRemove && (
        <Pressable
          accessibilityRole="button"
          onPress={() => confirm(!remove)}
          style={styles.tap}
        >
          <Copy color={c.warning}>
            {remove ? translations[lang].cancel : removeTitle}
          </Copy>
        </Pressable>
      )}
    </Sheet>
  );
}
