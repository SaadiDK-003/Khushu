import { scopeOn, selectedPlan } from "../domain/special";
import { Temporal } from "@js-temporal/polyfill";
import { SpecialSchedules } from "./specialSchedules";
import { NextJamaat, DurationSetting } from "./dailyPreview";
import { useEffect, useMemo, useState } from "react";
import { AppState, Pressable, View, useWindowDimensions } from "react-native";
import { planWindow } from "../domain/daily";
import { usePreferences } from "../data/preferences";
import { cached, compare } from "../data/comparison";
import type { Calendar } from "../domain/calendar";
import {
  calculate,
  places,
  methods,
  dateAt,
  dateLabel,
  move,
  prayerStatus,
  preset,
  type City,
  type Settings,
  type Entry,
  type Plan,
} from "../domain/prayers";
import {
  Action,
  Copy,
  Horizon,
  styles,
  useTimeFormat,
  useUI,
} from "./presentation";
import { Sheet } from "./Sheet";
import { Icon } from "./art";
import { words } from "./prayerLabels";
import { PlanEditor } from "./planEditor";

function useNow() {
  const [now, set] = useState(Date.now);
  useEffect(() => {
    let id: ReturnType<typeof setTimeout>;
    const sync = () => {
      const ms = Date.now();
      set(ms);
      id = setTimeout(sync, 60000 - (ms % 60000));
    };
    id = setTimeout(sync, 60000 - (Date.now() % 60000));
    const listener = AppState.addEventListener("change", (state) => {
      clearTimeout(id);
      if (state === "active") sync();
    });
    return () => {
      clearTimeout(id);
      listener.remove();
    };
  }, []);
  return now;
}
function Retry() {
  const read = usePreferences((s) => s.read);
  const { lang, colors: c } = useUI();
  return (
    <>
      <Copy color={c.warning}>{words[lang].failure}</Copy>
      <Action title={words[lang].retry} press={read} />
    </>
  );
}
export function PrayerDashboard() {
  const data = usePreferences((s) => s.data);
  if (!data) return <Retry />;
  return (
    <Schedule
      key={data.settings.city}
      settings={data.settings}
      plans={data.plans[data.settings.city] ?? {}}
    />
  );
}
function Schedule({
  settings,
  plans,
}: {
  settings: Settings;
  plans: Partial<Record<Entry["id"], Plan>>;
}) {
  const { lang, colors: c } = useUI(),
    t = words[lang];
  const now = useNow(),
    today = dateAt(now, settings.city);
  const special = usePreferences((s) => s.data?.special?.[settings.city]);
  const nameFor = (id: Entry["id"], day: string) =>
    scopeOn(day, id, special) === "jumuah" ? t.jumuah : t[id];
  const [offset, moveBy] = useState(0);
  const date = move(today, offset);
  const [sheet, open] = useState<"city" | "compare" | Entry["id"]>();
  const { width, fontScale } = useWindowDimensions();
  const compact = width / fontScale < 325 || lang === "ur";
  const zone = places[settings.city][2];
  const format = useTimeFormat(zone);
  const day = calculate(settings, date);
  const { current, next } = useMemo(
    () => prayerStatus(settings, now),
    [settings, now],
  );
  const minutes = Math.ceil((next.ms - now) / 60000);
  const remaining =
    (minutes >= 60
      ? Math.floor(minutes / 60).toLocaleString(lang) + " " + t.hour + " "
      : "") +
    (minutes % 60).toLocaleString(lang) +
    " " +
    t.minute;
  const label = dateLabel(date, lang, true);
  const selected = day.find((row) => row.id === sheet);
  const close = () => open(undefined);
  const dateButton = (step: number) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={step < 0 ? t.prev : t.nextDay}
      style={styles.tap}
      onPress={() => moveBy(offset + step)}
    >
      <Icon name="right" flip={step < 0 !== (lang !== "en")} color={c.ink} />
    </Pressable>
  );
  return (
    <>
      <Horizon
        short={
          Object.keys(plans).length > 0 ||
          !!special?.jumuah ||
          !!special?.ramadan?.enabled
        }
        title={current ? t.current : t.next}
        main={
          current
            ? nameFor(current, today)
            : nameFor(next.id, dateAt(next.ms, settings.city))
        }
        subtitle={
          (current
            ? t.next +
              " · " +
              nameFor(next.id, dateAt(next.ms, settings.city)) +
              "\n"
            : "") +
          format(next.ms) +
          " · " +
          t.now +
          " " +
          remaining
        }
      />
      <NextJamaat
        settings={settings}
        plans={plans}
        now={now}
        edit={(id, day) => {
          moveBy(Temporal.PlainDate.from(today).until(day).days);
          open(id);
        }}
      />
      <View
        style={[
          styles.panel,
          {
            backgroundColor: c.surface,
            borderColor: c.line,
            padding: 8,
            gap: 0,
          },
        ]}
      >
        <View
          style={[
            styles.row,
            { justifyContent: "space-between", gap: 0, flexWrap: "wrap" },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.pick + " " + settings.city}
            style={[styles.row, { minHeight: 48, gap: 4, paddingStart: 10 }]}
            onPress={() => open("city")}
          >
            <Icon name="pin" size={19} color={c.accent} />
            <Copy size={16} bold>
              {settings.city}
            </Copy>
            <Icon name="down" size={16} color={c.accent} />
          </Pressable>
          <View
            style={[
              styles.row,
              { gap: 0, justifyContent: "space-between", maxWidth: "100%" },
            ]}
          >
            {dateButton(-1)}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={label + " · " + t.today}
              style={[styles.tap, { flexShrink: 1 }]}
              onPress={() => moveBy(0)}
            >
              <Copy size={15} center bold>
                {label}
              </Copy>
            </Pressable>
            {dateButton(1)}
          </View>
        </View>
        {!compact && (
          <View
            style={[
              styles.row,
              { paddingHorizontal: 12, paddingVertical: 6, gap: 4 },
            ]}
          >
            {[t.prayers, t.begins, t.jamaat].map((v, i) => (
              <View
                key={v}
                style={{
                  flex: i === 0 ? 1.3 : 1,
                  alignItems: i === 0 ? "flex-start" : "flex-end",
                }}
              >
                <Copy size={14} color={c.muted}>
                  {v}
                </Copy>
              </View>
            ))}
            <View style={{ width: 16 }} />
          </View>
        )}
        {day.map((row) => {
          const highlight = date === today && row.id === current;
          const plan = selectedPlan(date, row.id, plans, special);
          let jamaat = "—";
          let invalidClock = false;
          if (plan) {
            try {
              const { anchor } = planWindow(settings, date, row, plan);
              jamaat =
                format(anchor) +
                (dateAt(anchor, settings.city) > date ? " +1" : "");
            } catch {
              jamaat = plan.jamaat ?? "—";
              invalidClock = true;
            }
          }
          const values = [format(row.ms), jamaat];
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                nameFor(row.id, date) +
                ", " +
                t.begins +
                " " +
                values[0] +
                ", " +
                t.jamaat +
                " " +
                (plan
                  ? jamaat + (invalidClock ? ", " + t.clockError : "")
                  : t.missing)
              }
              onPress={() => open(row.id)}
              key={row.id}
              android_ripple={{ color: c.line }}
              style={[
                styles.row,
                {
                  backgroundColor: highlight ? c.tint : c.surface,
                  borderRadius: 16,
                  minHeight: 52,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  gap: 4,
                },
              ]}
            >
              <View style={[styles.row, { flex: compact ? 1 : 1.3, gap: 7 }]}>
                <Icon
                  name={row.id}
                  size={20}
                  color={highlight ? c.accent : c.muted}
                />
                <Copy size={16} bold color={highlight ? c.accent : c.ink}>
                  {nameFor(row.id, date)}
                </Copy>
              </View>
              {compact ? (
                <View style={{ flex: 1.6, alignItems: "flex-end" }}>
                  {values.map((value, i) => (
                    <Copy key={i} size={14}>
                      {(i ? t.jamaat : t.begins) + " · " + value}
                    </Copy>
                  ))}
                </View>
              ) : (
                values.map((v, i) => (
                  <View key={i} style={{ flex: 1, alignItems: "flex-end" }}>
                    <Copy
                      size={15}
                      bold={!i || !!plan}
                      color={i && !plan ? c.muted : c.ink}
                    >
                      {v}
                    </Copy>
                  </View>
                ))
              )}
              <Icon
                name={invalidClock ? "warning" : "right"}
                size={16}
                color={invalidClock ? c.warning : c.muted}
                flip={lang !== "en"}
              />
            </Pressable>
          );
        })}
      </View>
      {special?.ramadan?.enabled &&
        day.some((row) => scopeOn(date, row.id, special) === "ramadan") && (
          <Copy bold color={c.accent}>
            {t.ramadan} · {dateLabel(date, lang)}
          </Copy>
        )}
      {!Object.keys(plans).length &&
        !special?.jumuah &&
        !special?.ramadan?.enabled && (
          <Copy color={c.muted} size={14}>
            {t.plan}
          </Copy>
        )}
      <Pressable
        accessibilityRole="button"
        style={[styles.row, { minHeight: 52, justifyContent: "space-between" }]}
        onPress={() => open("compare")}
      >
        <Copy bold>{t.compare}</Copy>
        <Icon name="right" flip={lang !== "en"} color={c.accent} />
      </Pressable>
      {sheet === "city" && <Cities settings={settings} close={close} />}
      {selected && (
        <PlanEditor
          key={date + selected.id}
          date={date}
          settings={settings}
          row={selected}
          saved={selectedPlan(date, selected.id, plans, special)}
          scope={scopeOn(date, selected.id, special)}
          close={close}
        />
      )}
      {sheet === "compare" && (
        <Comparison
          key={date}
          settings={settings}
          date={date}
          day={day}
          close={close}
        />
      )}
    </>
  );
}

function Choice({
  title,
  selected,
  press,
}: {
  title: string;
  selected: boolean;
  press: () => void;
}) {
  const { colors: c } = useUI();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      onPress={press}
      style={[
        styles.row,
        {
          borderRadius: 14,
          backgroundColor: selected ? c.tint : "transparent",
          minHeight: 50,
          paddingHorizontal: 12,
          marginHorizontal: -12,
          justifyContent: "space-between",
        },
      ]}
    >
      <Copy bold={selected}>{title}</Copy>
      {selected && <Icon name="check" color={c.accent} />}
    </Pressable>
  );
}
function Cities({
  settings,
  close,
}: {
  settings: Settings;
  close: () => void;
}) {
  const { lang, colors: c } = useUI(),
    t = words[lang];
  const save = usePreferences((s) => s.saveSettings);
  const [error, fail] = useState(false);
  return (
    <Sheet title={t.pick} close={close}>
      {error && <Copy color={c.warning}>{t.failure}</Copy>}
      {(Object.keys(places) as City[]).map((city) => (
        <Choice
          key={city}
          title={city}
          selected={settings.city === city}
          press={() => {
            try {
              if (city !== settings.city) save(preset(city));
              close();
            } catch {
              fail(true);
            }
          }}
        />
      ))}
    </Sheet>
  );
}

export function SettingsScreen() {
  const { lang, colors: c } = useUI(),
    t = words[lang];
  const { data, saveSettings } = usePreferences();
  const [picker, set] = useState(false);
  const [error, fail] = useState(false);
  if (!data) return <Retry />;
  const s = data.settings;
  function save(patch: Partial<Settings>) {
    try {
      saveSettings({ ...s, ...patch });
      fail(false);
    } catch {
      fail(true);
    }
  }
  const panel = [
    styles.panel,
    {
      backgroundColor: c.surface,
      borderColor: c.line,
      gap: 4,
      paddingVertical: 14,
    },
  ];
  return (
    <>
      <Copy heading bold size={24}>
        {t.settings}
      </Copy>
      {error && <Copy color={c.warning}>{t.failure}</Copy>}
      <Pressable
        accessibilityRole="button"
        onPress={() => set(true)}
        style={panel}
      >
        <View style={[styles.row, { justifyContent: "space-between" }]}>
          <Copy bold>
            {t.city} · {s.city}
          </Copy>
          <Icon name="down" color={c.accent} />
        </View>
        <Copy size={14} color={c.muted}>
          {places[s.city][2]}
        </Copy>
      </Pressable>
      <SpecialSchedules key={"special" + s.city} settings={s} />
      <DurationSetting key={s.city} city={s.city} />
      <View style={panel}>
        <Copy bold size={18}>
          {t.method}
        </Copy>
        {(Object.keys(methods) as Settings["method"][]).map((method) => (
          <Choice
            key={method}
            selected={method === s.method}
            press={() => save({ method })}
            title={
              {
                Karachi: "Karachi",
                MuslimWorldLeague: "Muslim World League",
                UmmAlQura: "Umm al-Qura",
              }[method]
            }
          />
        ))}
      </View>
      <View style={panel}>
        <Copy bold size={18}>
          {t.school}
        </Copy>
        {[true, false].map((hanafi) => (
          <Choice
            key={String(hanafi)}
            title={hanafi ? t.hanafi : t.standard}
            selected={hanafi === s.hanafi}
            press={() => save({ hanafi })}
          />
        ))}
      </View>
      <Copy color={c.muted}>{t.offline} · Adhan JS</Copy>
      {picker && <Cities settings={s} close={() => set(false)} />}
    </>
  );
}

function Comparison({
  settings,
  date,
  day,
  close,
}: {
  settings: Settings;
  date: string;
  day: Entry[];
  close: () => void;
}) {
  const { lang, colors: c } = useUI(),
    t = words[lang];
  const [month, set] = useState<Calendar | undefined>(() => {
    try {
      return cached(settings, date);
    } catch {
      return undefined;
    }
  });
  const [busy, wait] = useState(false);
  const [error, fail] = useState(false);
  async function download() {
    wait(true);
    try {
      set(await compare(settings, date));
      fail(false);
    } catch {
      fail(true);
    } finally {
      wait(false);
    }
  }
  return (
    <Sheet title={t.compare} close={close}>
      <Copy bold>
        {settings.city} · {date}
      </Copy>
      <Copy size={15} color={c.muted}>
        {t.disclose}
      </Copy>
      {month?.[date] && (
        <>
          <Copy size={14}>
            {t.local} / {t.other} · 24h
          </Copy>
          {day.map((r) => (
            <View
              key={r.id}
              style={[
                styles.row,
                { justifyContent: "space-between", flexWrap: "wrap" },
              ]}
            >
              <Copy bold>{t[r.id]}</Copy>
              <Copy language="en">
                {r.clock} / {month[date]?.[r.id]}
              </Copy>
            </View>
          ))}
        </>
      )}
      {error && <Copy color={c.warning}>{t.calendarError}</Copy>}
      <Action
        title={busy ? "…" : t.fetch}
        disabled={busy}
        press={() => void download()}
      />
    </Sheet>
  );
}
