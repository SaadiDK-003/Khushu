import { Notice } from "./Notice";
import { Icon } from "./art";
import { silence } from "../../modules/prayer-silence";
import { editMode, editReview, updateConfirmed } from "../domain/editSilence";
import { SilenceContext } from "./useSilence";
import type { Scope } from "../domain/special";
import { Stepper } from "./Stepper";
import { initialDuration, planWindow } from "../domain/daily";
import { useContext, useRef, useState } from "react";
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
  suggestion,
  scope = "regular",
  durationOnly = false,
  onDraft,
  close,
}: {
  date: string;
  settings: Settings;
  row: Entry;
  saved?: Plan;
  suggestion?: string;
  scope?: Scope;
  durationOnly?: boolean;
  onDraft?: (plan: Plan) => void;
  close: () => void;
}) {
  const { colors: c, lang } = useUI(),
    t = words[lang];
  const controls = useContext(SilenceContext);
  const status = controls?.status;
  const data = usePreferences((s) => s.data);
  const special = data?.special?.[settings.city];
  const saving = useRef(false);
  const [pending, setPending] = useState(false);
  const [unconfirmed, setUnconfirmed] = useState(false);
  const saveSpecial = usePreferences((s) => s.saveSpecial);
  const friday = scope === "jumuah",
    seasonal = scope === "ramadan";
  const canRemove = onDraft
    ? false
    : seasonal
      ? !!special?.ramadan?.overrides[row.id]
      : !!saved;
  const removeTitle = seasonal
    ? "Use regular schedule"
    : friday
      ? "Remove Jummah"
      : t.remove;
  const [jamaat, set] = useState(suggestion ?? saved?.jamaat);
  const [mode, chooseMode] = useState<"fixed" | "beginning" | "delay">(
    suggestion || saved?.offset === undefined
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
    durationOnly && saved
      ? { ...saved, duration, useDefault: linked }
      : mode === "fixed"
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
  const excluded = data?.excluded?.[settings.city];
  const skipped = !!excluded?.includes(row.id);
  const action =
    !onDraft && lang === "en" && silence && !controls?.failed
      ? editMode(
          status,
          {
            settings,
            plans: data?.plans[settings.city] ?? {},
            special,
            excluded,
          },
          remove,
        )
      : "save";
  const update = !skipped && action === "update";
  function save() {
    if (saving.current || controls?.busy) return;
    if (
      data !== usePreferences.getState().data ||
      (durationOnly &&
        saved !==
          (friday
            ? special?.jumuah
            : seasonal
              ? special?.ramadan?.overrides[row.id]
              : data?.plans[settings.city]?.[row.id]))
    ) {
      fail(true);
      return;
    }
    try {
      if (onDraft) {
        if (plan) {
          onDraft(plan);
          close();
        }
        return;
      }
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
      const bridge = silence;
      if (!update || !controls || !status || !bridge) {
        close();
        return;
      }
      saving.current = true;
      setPending(true);
      void controls.run(async () => {
        try {
          const latest = usePreferences.getState().data;
          if (!latest) throw Error("Preferences unavailable");
          const review = editReview(
            status,
            {
              settings: latest.settings,
              plans: latest.plans[settings.city] ?? {},
              special: latest.special?.[settings.city],
              excluded: latest.excluded?.[settings.city],
            },
            Date.now(),
          );
          if (!review) {
            setUnconfirmed(true);
            return;
          }
          const result = await bridge.publishDaily(JSON.stringify(review));
          if (updateConfirmed(result, review)) close();
          else setUnconfirmed(true);
          return result;
        } catch {
          setUnconfirmed(true);
          controls.refresh();
        } finally {
          saving.current = false;
          setPending(false);
        }
      });
    } catch {
      fail(true);
    }
  }
  if (unconfirmed)
    return (
      <Sheet
        title={durationOnly ? "Duration saved" : "Jamaat saved"}
        close={close}
      >
        <Copy>
          Check your quiet times in Silence. Your previous schedule may still be
          in use.
        </Copy>
        <Action
          title="Review in Silence"
          press={() => {
            close();
            controls?.openSilence();
          }}
        />
      </Sheet>
    );
  if (durationOnly && saved) {
    const label = friday
      ? t.jumuah
      : (seasonal ? "Ramadan · " : "") + t[row.id];
    const unchanged =
      duration === saved.duration && linked === !!saved.useDefault;
    return (
      <Sheet
        title={label + " · Silence"}
        busy={pending}
        close={() => {
          if (!saving.current) close();
        }}
      >
        <Copy color={c.muted} size={15}>
          {settings.city} · {dateLabel(date, lang)}
        </Copy>
        <View style={[styles.row, { gap: 8, flexWrap: "wrap" }]}>
          {[5, 10, 15, 20].map((n) => (
            <Pressable
              key={n}
              accessibilityRole="button"
              accessibilityState={{ selected: duration === n }}
              onPress={() => {
                link(false);
                length(n);
              }}
              style={[
                styles.tap,
                {
                  flexGrow: 1,
                  paddingHorizontal: 10,
                  borderRadius: 14,
                  backgroundColor: duration === n ? c.button : c.tint,
                },
              ]}
            >
              <Copy
                bold
                size={15}
                color={duration === n ? c.buttonText : c.accent}
              >
                {n} min
              </Copy>
            </Pressable>
          ))}
        </View>
        <Stepper
          label="After Jamaat"
          value={duration}
          min={1}
          max={120}
          change={(fn) => {
            link(false);
            length(fn(duration));
          }}
        />
        {scope === "regular" && (
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Copy size={15}>Use default · {standard} min</Copy>
            </View>
            <Switch
              accessibilityLabel="Use default duration"
              style={{ minWidth: 48, minHeight: 48 }}
              value={linked}
              onValueChange={(value) => {
                if (!value) length(standard);
                link(value);
              }}
              trackColor={{ true: c.button, false: c.line }}
              thumbColor={linked ? c.buttonText : c.muted}
            />
          </View>
        )}
        {interval ? (
          <Notice icon="quiet" tone="info" title="Quiet period">
            {stamp(interval.start)} – {stamp(interval.end)}
          </Notice>
        ) : (
          <Notice icon="clockAlert">{t.clockError}</Notice>
        )}
        {action === "active" && (
          <Copy size={14} color={c.muted}>
            This quiet period will continue. Apply your changes in Silence when
            it ends.
          </Copy>
        )}
        {action === "review" && (
          <Copy size={14} color={c.muted}>
            Review the new schedule in Silence after saving.
          </Copy>
        )}
        {error && (
          <Notice icon="issue" tone="problem">
            {t.failure}
          </Notice>
        )}
        <Action
          press={save}
          disabled={
            !interval || unchanged || pending || !!controls?.busy || skipped
          }
          title={
            pending
              ? "Saving…"
              : update
                ? "Save & update silence"
                : "Save duration"
          }
        />
      </Sheet>
    );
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
      busy={pending}
      close={() => {
        if (!saving.current) close();
      }}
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
      {suggestion && mode === "fixed" && jamaat === suggestion && (
        <Notice tone="info" icon="clock">
          Based on the week ahead. Once saved, this time stays fixed until you
          change it.
        </Notice>
      )}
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
        <Notice
          icon="clockAlert"
          title={lang === "en" ? "Jamaat is before prayer starts" : undefined}
        >
          {lang === "en"
            ? "Check your mosque’s time before saving."
            : t.warning}
        </Notice>
      )}
      {interval === null && <Notice icon="clockAlert">{t.clockError}</Notice>}
      {error && (
        <Notice icon="issue" tone="problem">
          {t.failure}
        </Notice>
      )}
      {!remove && interval && skipped && lang === "en" && (
        <Notice icon="info" tone="info">
          This prayer isn’t selected for daily silence. Change it in Silence →
          Choose prayers.
        </Notice>
      )}
      {!remove && interval && !skipped && (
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
                trackColor={{ true: c.button, false: c.line }}
                thumbColor={linked ? c.buttonText : c.muted}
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
          {update ? (
            <View
              style={{
                backgroundColor: c.tint,
                borderRadius: 16,
                padding: 14,
                gap: 5,
              }}
            >
              <View style={styles.row}>
                <Icon name="quiet" color={c.accent} size={18} />
                <Copy bold size={15}>
                  Quiet period
                </Copy>
              </View>
              <Copy size={18} bold>
                {stamp(interval.start)} – {stamp(interval.end)}
              </Copy>
            </View>
          ) : (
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
          )}
        </>
      )}
      {onDraft || skipped ? null : lang !== "en" ? (
        <Copy size={14} color={c.muted}>
          {t.note}
        </Copy>
      ) : action === "active" ? (
        <Copy size={14} color={c.muted}>
          This quiet period will continue. Apply changes in Silence when it
          ends.
        </Copy>
      ) : action === "review" || (status?.dailyEnabled && !update) ? (
        <Copy size={14} color={c.muted}>
          Save your timetable here, then review changes in Silence.
        </Copy>
      ) : null}
      {(interval || remove) && (
        <Action
          press={save}
          disabled={pending || !!controls?.busy}
          title={
            onDraft
              ? "Done"
              : pending
                ? "Saving…"
                : remove
                  ? removeTitle
                  : update
                    ? "Save & update silence"
                    : t.save
          }
        />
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
