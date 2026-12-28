import { Notice } from "./Notice";
import { SettingRow } from "./SettingRow";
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
  withDuration,
  type Plans,
} from "../domain/daily";
import { upcomingForDisplay } from "../domain/displayCache";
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
  const excluded = usePreferences((s) => s.data?.excluded?.[city]);
  const special = usePreferences((s) => s.data?.special?.[city]);
  const today = dateAt(now, city);
  const lookup = useMemo(() => {
    try {
      return upcomingForDisplay(settings, plans, today, special, excluded);
    } catch {
      return null;
    }
  }, [settings, plans, today, special, excluded]);
  const result = useMemo(() => {
    try {
      return lookup ? lookup(now) : null;
    } catch {
      return null;
    }
  }, [lookup, now]);
  const anchorDay = result ? dateAt(result.display.anchor, city) : today;
  const stamp = useStamp(city, anchorDay);
  if (result === null) return <Notice icon="clockAlert">{t.clockError}</Notice>;
  if (!result) return null;
  const { display } = result;
  const day =
    anchorDay === today
      ? t.today
      : anchorDay === move(today, 1)
        ? t.tomorrow
        : dateLabel(anchorDay, lang);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => edit(display.id, display.date)}
      style={[
        styles.row,
        {
          backgroundColor: c.tint,
          borderRadius: 18,
          minHeight: 48,
          paddingHorizontal: 16,
          paddingVertical: 8,
          gap: 8,
        },
      ]}
    >
      <View style={{ flex: 1 }}>
        <Copy size={13} color={c.muted}>
          {display.anchor <= now ? t.jamaat : t.nextJamaat}
        </Copy>
        <Copy size={17} bold>
          {display.scope === "jumuah" ? t.jumuah : t[display.id]}
        </Copy>
      </View>
      <View style={{ flexShrink: 1, maxWidth: "50%", alignItems: "flex-end" }}>
        <Copy size={13} color={c.muted}>
          {day}
        </Copy>
        <Copy size={17} bold>
          {stamp(display.anchor)}
        </Copy>
      </View>
      <Icon name="right" size={18} color={c.accent} flip={lang !== "en"} />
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
  const excluded = data?.excluded?.[city];
  const settings = data?.settings;
  const rows = useMemo(() => {
    if (draft === undefined || !plans || !settings) return [];
    const linked: Plans = {};
    for (const id of prayers)
      if (!excluded?.includes(id) && plans[id]?.useDefault)
        linked[id] = plans[id];
    try {
      return occurrences(settings, date, withDuration(linked, draft));
    } catch {
      return null;
    }
  }, [plans, date, settings, draft, excluded]);
  function close() {
    set(undefined);
    fail(false);
  }
  return (
    <>
      <SettingRow
        icon="alarm"
        title={t.defaultDuration}
        value={standard.toLocaleString(lang) + " " + translations[lang].min}
        press={() => set(standard)}
      />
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
          {rows === null && <Notice icon="clockAlert">{t.clockError}</Notice>}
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
          {error && (
            <Notice icon="issue" tone="problem">
              {t.failure}
            </Notice>
          )}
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
