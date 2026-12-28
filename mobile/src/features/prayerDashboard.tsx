import { SilenceHistory } from "./SilenceHistory";
import { PrayerReminders } from "./PrayerReminders";
import { AboutKhushu } from "./AboutKhushu";
import { BackupRestore } from "./BackupRestore";
import { Notice } from "./Notice";
import { SeasonalReminder } from "./SeasonalReminder";
import { canSuggest } from "../domain/karachi";
import { KarachiSetup } from "./KarachiSetup";
import { BatteryHelp } from "./BatteryHelp";
import { SettingRow, Divider } from "./SettingRow";
import { useNow } from "./useNow";
import { RegularSetup } from "./RegularSetup";
import { scopeOn, selectedPlan } from "../domain/special";
import { Temporal } from "@js-temporal/polyfill";
import { SpecialSchedules } from "./specialSchedules";
import { NextJamaat, DurationSetting } from "./dailyPreview";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import {
  BackHandler,
  Platform,
  Pressable,
  View,
  useWindowDimensions,
} from "react-native";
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

function Retry() {
  const read = usePreferences((s) => s.read);
  const { lang } = useUI();
  return (
    <>
      <Notice icon="issue" tone="problem">
        {words[lang].failure}
      </Notice>
      <Action title={words[lang].retry} press={read} />
    </>
  );
}
export function PrayerDashboard({ openSilence }: { openSilence: () => void }) {
  const [setup, showSetup] = useState(false);
  // Preserve the previous behavior when leaving setup via a tab or shortcut.
  useLayoutEffect(() => () => showSetup(false), []);
  const { lang } = useUI();
  const data = usePreferences((s) => s.data);
  if (!data) return <Retry />;
  if (setup && lang === "en")
    return (
      <FirstSetup close={() => showSetup(false)} openSilence={openSilence} />
    );
  return (
    <Schedule
      setup={() => showSetup(true)}
      key={data.settings.city}
      settings={data.settings}
      plans={data.plans[data.settings.city] ?? {}}
    />
  );
}
function Schedule({
  setup,
  settings,
  plans,
}: {
  setup: () => void;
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
  // Reopen Prayers on today even when React retains the previous screen.
  useLayoutEffect(() => () => moveBy(0), []);
  const [suggestion, suggest] = useState<string>();
  const [sheet, open] = useState<"city" | Entry["id"]>();
  const { width, height, fontScale } = useWindowDimensions();
  const smallScreen = lang === "en" && height <= 810;
  const compact = width / fontScale < 340 || lang === "ur";
  const zone = places[settings.city][2];
  const format = useTimeFormat(zone);
  const { date, day, rows, label } = useMemo(() => {
    const date = move(today, offset);
    const day = calculate(settings, date);
    const rows = day.map((row) => {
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
      const values = [format(row.ms), jamaat] as const;
      return { row, plan, invalidClock, values };
    });
    return { date, day, rows, label: dateLabel(date, lang, true) };
  }, [today, offset, settings, plans, special, format, lang]);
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
  const selected = day.find((row) => row.id === sheet);
  const close = () => {
    suggest(undefined);
    open(undefined);
  };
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
          smallScreen ||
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
              {
                gap: 0,
                justifyContent: "space-between",
                maxWidth: "100%",
                width: compact ? "100%" : undefined,
              },
            ]}
          >
            {dateButton(-1)}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={
                offset === 0 ? t.today + " · " + label : label
              }
              accessibilityHint={
                lang === "en" && offset !== 0 ? "Return to today" : undefined
              }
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
        {rows.map(({ row, plan, invalidClock, values }) => {
          const highlight = date === today && row.id === current;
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
                  ? values[1] + (invalidClock ? ", " + t.clockError : "")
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
                  minHeight: smallScreen ? 48 : 52,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  gap: 4,
                },
              ]}
            >
              <View style={{ flex: compact ? 1 : 1.3, gap: 4 }}>
                <View style={[styles.row, { gap: 7 }]}>
                  <Icon
                    name={row.id}
                    size={20}
                    color={highlight ? c.accent : c.muted}
                  />
                  <Copy size={16} bold color={highlight ? c.accent : c.ink}>
                    {nameFor(row.id, date)}
                  </Copy>
                </View>
                {compact &&
                  values.map((value, i) => (
                    <View
                      key={i}
                      style={[
                        styles.row,
                        {
                          justifyContent: "space-between",
                          gap: 4,
                          flexWrap: "wrap",
                        },
                      ]}
                    >
                      <Copy size={14} color={c.muted}>
                        {i ? t.jamaat : t.begins}
                      </Copy>
                      <Copy size={14} bold={!!i && !!plan}>
                        {value}
                      </Copy>
                    </View>
                  ))}
              </View>
              {!compact &&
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
                ))}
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
      {lang === "en" && offset === 0 && (
        <SeasonalReminder
          settings={settings}
          today={today}
          edit={(id, day, clock) => {
            suggest(clock);
            moveBy(Temporal.PlainDate.from(today).until(day).days);
            open(id);
          }}
        />
      )}
      {special?.ramadan?.enabled &&
        day.some((row) => scopeOn(date, row.id, special) === "ramadan") && (
          <Copy bold color={c.accent}>
            {t.ramadan} · {dateLabel(date, lang)}
          </Copy>
        )}
      {!Object.keys(plans).length &&
        !special?.jumuah &&
        !special?.ramadan?.enabled &&
        (lang === "en" ? (
          <Action title="Set up Jamaat times" arrow press={setup} />
        ) : (
          <Copy color={c.muted} size={14}>
            {t.plan}
          </Copy>
        ))}
      {sheet === "city" && <Cities settings={settings} close={close} />}
      {selected && (
        <PlanEditor
          key={date + selected.id}
          date={date}
          settings={settings}
          row={selected}
          suggestion={suggestion}
          saved={selectedPlan(date, selected.id, plans, special)}
          scope={scopeOn(date, selected.id, special)}
          close={close}
        />
      )}
    </>
  );
}

function FirstSetup({
  close,
  openSilence,
}: {
  close: () => void;
  openSilence: () => void;
}) {
  const { colors: c } = useUI();
  const data = usePreferences((s) => s.data);
  const [manual, enterManually] = useState(false);
  const [picker, pick] = useState(false);
  const now = useNow();
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      close();
      return true;
    });
    return () => sub.remove();
  }, [close]);
  if (!data) return <Retry />;
  const { settings } = data;
  const city = settings.city;
  const plans = data.plans[city] ?? {};
  const saved = Object.keys(plans).length > 0;
  const complete =
    city === "Karachi" && !manual && Object.keys(plans).length === 5;
  return (
    <>
      <View style={[styles.row, { justifyContent: "space-between" }]}>
        <View style={{ flex: 1 }}>
          <Copy heading bold size={23}>
            Jamaat setup
          </Copy>
        </View>
        <Pressable
          accessibilityRole="button"
          style={styles.tap}
          onPress={close}
        >
          <Copy bold color={c.accent}>
            {saved ? "Done" : "Skip"}
          </Copy>
        </Pressable>
      </View>
      {!manual && canSuggest(city, plans, data.special?.[city]) ? (
        <KarachiSetup
          settings={settings}
          date={dateAt(now, city)}
          pick={() => pick(true)}
          manual={() => enterManually(true)}
        />
      ) : (
        <>
          {complete ? (
            <Notice icon="saved" tone="info">
              All five Jamaat times are saved.
            </Notice>
          ) : (
            <Copy size={15} color={c.muted}>
              Check your city, then add the Jamaat times you follow. You can add
              more later.
            </Copy>
          )}
          <View
            style={[
              styles.panel,
              {
                backgroundColor: c.surface,
                borderColor: c.line,
                gap: 0,
                paddingVertical: 3,
                paddingHorizontal: 15,
              },
            ]}
          >
            <SettingRow
              icon="pin"
              title="City"
              value={city}
              press={() => pick(true)}
            />
            <Divider />
            <RegularSetup
              key={city}
              settings={settings}
              plans={plans}
              date={dateAt(now, city)}
              guided={!complete}
            />
          </View>
        </>
      )}
      {saved && (
        <>
          <Action title="Continue to Silence" arrow press={openSilence} />
          <Copy center size={14} color={c.muted}>
            Review your quiet periods before turning on daily silence.
          </Copy>
        </>
      )}
      {picker && <Cities settings={settings} close={() => pick(false)} />}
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
  const { lang } = useUI(),
    t = words[lang];
  const save = usePreferences((s) => s.saveSettings);
  const [error, fail] = useState(false);
  return (
    <Sheet title={t.pick} close={close}>
      {error && (
        <Notice icon="issue" tone="problem">
          {t.failure}
        </Notice>
      )}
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

function ThemePicker() {
  const { colors: c, lang, mode, setMode } = useUI();
  const t = words[lang];
  const { width, fontScale } = useWindowDimensions();
  const stacked = width / fontScale < 340 || lang === "ur";
  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={t.theme}
      style={[
        styles.row,
        {
          backgroundColor: c.surface,
          borderColor: c.line,
          borderWidth: 1,
          padding: 4,
          gap: 2,
          borderRadius: 20,
        },
      ]}
    >
      {(["system", "light", "dark"] as const).map((option) => {
        const selected = option === mode;
        const color = selected ? c.buttonText : c.ink;
        return (
          <Pressable
            key={option}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            accessibilityLabel={t[option]}
            onPress={() => setMode(option)}
            style={{
              flex: 1,
              minHeight: 48,
              flexDirection: stacked ? "column" : "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 6,
              paddingVertical: 6,
              borderRadius: 16,
              backgroundColor: selected ? c.button : "transparent",
            }}
          >
            <Icon
              name={
                option === "system"
                  ? "monitor"
                  : option === "light"
                    ? "dhuhr"
                    : "isha"
              }
              color={color}
              size={17}
            />
            <Copy bold size={14} color={color}>
              {t[option]}
            </Copy>
          </Pressable>
        );
      })}
    </View>
  );
}

export function SettingsScreen({ developer }: { developer: () => void }) {
  const { lang, colors: c } = useUI(),
    t = words[lang];
  const { data, saveSettings } = usePreferences();
  const now = useNow();
  const [picker, set] = useState<
    "city" | "advanced" | "compare" | "backup" | "about" | "history"
  >();
  const [offset, shift] = useState(0);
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
  const date = move(dateAt(now, s.city), offset);
  const advanced = lang === "en" ? "Advanced settings" : t.method;
  const panel = [
    styles.panel,
    {
      backgroundColor: c.surface,
      borderColor: c.line,
      gap: 0,
      paddingVertical: 3,
      paddingHorizontal: 15,
    },
  ];
  return (
    <>
      <ThemePicker />
      <View style={panel}>
        <SettingRow
          icon="pin"
          title={t.city}
          value={s.city}
          press={() => set("city")}
        />
        {lang === "en" && (
          <>
            <Divider />
            <RegularSetup
              key={"regular" + s.city}
              settings={s}
              plans={data.plans[s.city] ?? {}}
              date={dateAt(now, s.city)}
            />
          </>
        )}
        <Divider />
        <DurationSetting key={s.city} city={s.city} />
        {lang === "en" && Platform.OS === "android" && (
          <>
            <Divider />
            <PrayerReminders />
          </>
        )}
      </View>
      {lang === "en" && (
        <Copy color={c.muted} bold size={14}>
          Special schedules
        </Copy>
      )}
      <View style={panel}>
        <SpecialSchedules key={"special" + s.city} settings={s} />
      </View>
      <View style={panel}>
        {lang === "en" && Platform.OS !== "web" && (
          <>
            <SettingRow
              icon="archive"
              title="Backup & restore"
              press={() => set("backup")}
            />
            <Divider />
          </>
        )}
        <SettingRow
          icon="settings"
          title={advanced}
          press={() => set("advanced")}
        />
        {lang === "en" && (
          <>
            <Divider />
            <SettingRow
              icon="info"
              title="About Khushu & privacy"
              press={() => set("about")}
            />
          </>
        )}
      </View>
      {picker === "city" && (
        <Cities settings={s} close={() => set(undefined)} />
      )}
      {picker === "about" && <AboutKhushu close={() => set(undefined)} />}
      {picker === "backup" && <BackupRestore close={() => set(undefined)} />}
      {picker === "history" && (
        <SilenceHistory close={() => set("advanced")} />
      )}
      {picker === "advanced" && (
        <Sheet title={advanced} close={() => set(undefined)}>
          {error && (
            <Notice icon="issue" tone="problem">
              {t.failure}
            </Notice>
          )}
          <View style={{ gap: 2 }}>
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
          <View style={{ gap: 2 }}>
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
          <View>
            <SettingRow
              icon="globe"
              title={t.compare}
              press={() => {
                shift(0);
                set("compare");
              }}
            />
            <Divider />
            {lang === "en" && Platform.OS === "android" && (
              <>
                <SettingRow
                  icon="history"
                  title="Silence history"
                  press={() => set("history")}
                />
                <Divider />
              </>
            )}
            <BatteryHelp />
            <SettingRow
              icon="developer"
              title={
                lang === "en" ? "Developer settings" : words[lang].settings
              }
              press={() => {
                set(undefined);
                developer();
              }}
            />
          </View>
        </Sheet>
      )}
      {picker === "compare" && (
        <Comparison
          key={date}
          settings={s}
          date={date}
          day={calculate(s, date)}
          change={(delta) => shift(offset + delta)}
          close={() => set("advanced")}
        />
      )}
    </>
  );
}

function Comparison({
  change,
  settings,
  date,
  day,
  close,
}: {
  settings: Settings;
  date: string;
  day: Entry[];
  change: (delta: number) => void;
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
      <View style={[styles.row, { justifyContent: "space-between" }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.prev}
          disabled={busy}
          style={styles.tap}
          onPress={() => change(-1)}
        >
          <Icon name="right" flip={lang === "en"} color={c.accent} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Copy bold center>
            {settings.city}
          </Copy>
          <Copy size={14} center>
            {dateLabel(date, lang, true)}
          </Copy>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.nextDay}
          disabled={busy}
          style={styles.tap}
          onPress={() => change(1)}
        >
          <Icon name="right" flip={lang !== "en"} color={c.accent} />
        </Pressable>
      </View>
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
      {error && (
        <Notice icon="calendar" tone="problem">
          {t.calendarError}
        </Notice>
      )}
      <Action
        title={busy ? "…" : t.fetch}
        disabled={busy}
        press={() => void download()}
      />
    </Sheet>
  );
}
