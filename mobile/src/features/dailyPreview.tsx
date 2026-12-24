import { move, dateLabel } from "../domain/prayers";
import { useMemo, useState } from "react";
import { View, Pressable } from "react-native";
import {
  dateAt,
  places,
  prayers,
  type City,
  type Settings,
  type PrayerId,
} from "../domain/prayers";
import {
  initialDuration,
  occurrences,
  upcoming,
  withDuration,
  type Plans,
} from "../domain/daily";
import { usePreferences } from "../data/preferences";
import { words } from "./prayerLabels";
import { translations } from "./labels";
import { Action, Copy, styles, useTimeFormat, useUI } from "./presentation";
import { Stepper } from "./Stepper";
import { Sheet } from "./Sheet";
import { Icon } from "./art";

function useStamp(city: City, date: string) {
  const { lang } = useUI();
  const t = words[lang];
  const format = useTimeFormat(places[city][2]);
  return (ms: number) => {
    const local = dateAt(ms, city);
    return (
      format(ms) +
      (local === date ? "" : " · " + (local < date ? t.before : t.after))
    );
  };
}

export function NextJamaat({
  settings,
  plans,
  now,
  edit,
}: {
  settings: Settings;
  plans: Plans;
  now: number;
  edit: (id: PrayerId, date: string) => void;
}) {
  const { colors: c, lang } = useUI();
  const t = words[lang];
  const { city } = settings;
  const special = usePreferences((s) => s.data?.special?.[city]);
  const result = useMemo(() => {
    try {
      return upcoming(settings, plans, now, special);
    } catch {
      return null;
    }
  }, [settings, plans, now, special]);
  const today = dateAt(now, city);
  const anchorDay = result ? dateAt(result.display.anchor, city) : today;
  const stamp = useStamp(city, anchorDay);
  if (result === null) return <Copy color={c.warning}>{t.clockError}</Copy>;
  if (!result) return null;
  const { display, session } = result;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => edit(display.id, display.date)}
      style={[
        styles.panel,
        {
          backgroundColor: c.tint,
          borderColor: c.line,
          gap: 5,
          paddingVertical: 12,
        },
      ]}
    >
      <View
        style={[
          styles.row,
          { justifyContent: "space-between", flexWrap: "wrap", gap: 4 },
        ]}
      >
        <View style={[styles.row, { gap: 4, flexShrink: 1 }]}>
          <Copy size={16} bold>
            {display.anchor <= now ? t.jamaat : t.nextJamaat} ·{" "}
            {display.scope === "jumuah" ? t.jumuah : t[display.id]}
          </Copy>
          <Icon name="right" size={18} color={c.accent} flip={lang !== "en"} />
        </View>
        <Copy size={17} bold>
          {stamp(display.anchor)}
        </Copy>
      </View>
      <View
        style={[
          styles.row,
          { justifyContent: "space-between", flexWrap: "wrap", gap: 4 },
        ]}
      >
        <Copy size={14} color={c.muted}>
          {today !== anchorDay
            ? (move(today, 1) === anchorDay
                ? t.tomorrow
                : dateLabel(anchorDay, lang)) + " · "
            : ""}
          {t.quietPreview}
        </Copy>
        <Copy size={14} language={lang === "ur" ? "en" : lang}>
          {"\u2066" +
            stamp(session.start) +
            " – " +
            stamp(session.end) +
            "\u2069"}
        </Copy>
      </View>
      {session.ids.length > 1 && (
        <Copy size={14}>{session.ids.map((id) => t[id]).join(" + ")}</Copy>
      )}
    </Pressable>
  );
}

export function DurationSetting({ city }: { city: City }) {
  const { lang, colors: c } = useUI();
  const t = words[lang];
  const { data, saveDuration } = usePreferences();
  const standard = data?.durations?.[city] ?? initialDuration;
  const [draft, set] = useState<number>();
  const [error, fail] = useState(false);
  const [date] = useState(() => dateAt(Date.now(), city));
  const stamp = useStamp(city, date);
  const plans = data?.plans[city];
  const settings = data?.settings;
  const rows = useMemo(() => {
    if (draft === undefined || !plans || !settings) return [];
    const linked: Plans = {};
    for (const id of prayers) if (plans[id]?.useDefault) linked[id] = plans[id];
    try {
      return occurrences(settings, date, withDuration(linked, draft));
    } catch {
      return null;
    }
  }, [plans, date, settings, draft]);
  function close() {
    set(undefined);
    fail(false);
  }
  return (
    <>
      <Pressable
        accessibilityRole="button"
        onPress={() => set(standard)}
        style={[
          styles.panel,
          styles.row,
          {
            backgroundColor: c.surface,
            borderColor: c.line,
            justifyContent: "space-between",
            flexWrap: "wrap",
          },
        ]}
      >
        <Copy bold>{t.defaultDuration}</Copy>
        <View style={styles.row}>
          <Copy color={c.accent} bold>
            {standard.toLocaleString(lang)} {translations[lang].min}
          </Copy>
          <Icon name="right" color={c.accent} flip={lang !== "en"} />
        </View>
      </Pressable>
      {draft !== undefined && (
        <Sheet title={t.defaultDuration} close={close}>
          <Copy bold>
            {city} · {date}
          </Copy>
          <Copy size={15} color={c.muted}>
            {t.durationHint}
          </Copy>
          <Stepper
            label={t.duration}
            value={draft}
            min={1}
            max={120}
            change={(update) =>
              set((current) =>
                current === undefined ? undefined : update(current),
              )
            }
          />
          {rows === null && <Copy color={c.warning}>{t.clockError}</Copy>}
          {!!rows?.length && <Copy bold>{t.quietPreview}</Copy>}
          {rows?.map((row) => (
            <View
              key={row.id}
              style={[
                styles.row,
                { justifyContent: "space-between", flexWrap: "wrap" },
              ]}
            >
              <Copy>{t[row.id]}</Copy>
              <Copy bold>
                {"\u2066" +
                  stamp(row.start) +
                  " – " +
                  stamp(row.end) +
                  "\u2069"}
              </Copy>
            </View>
          ))}
          {error && <Copy color={c.warning}>{t.failure}</Copy>}
          <Action
            title={t.save}
            disabled={!rows || draft === standard}
            press={() => {
              try {
                saveDuration(draft);
                close();
              } catch {
                fail(true);
              }
            }}
          />
        </Sheet>
      )}
    </>
  );
}
