import { useState } from "react";
import { Platform, Pressable, View } from "react-native";
import DateTimePicker, {
  DateTimePickerAndroid,
} from "@react-native-community/datetimepicker";
import { usePreferences } from "../data/preferences";
import {
  calculate,
  dateAt,
  move,
  places,
  type PrayerId,
  type Settings,
} from "../domain/prayers";
import {
  approachingRamadan,
  nextFriday,
  scopeOn,
  type Ramadan,
} from "../domain/special";
import { planWindow } from "../domain/daily";
import { Icon } from "./art";
import { Action, Copy, styles, useTimeFormat, useUI } from "./presentation";
import { Sheet } from "./Sheet";
import { PlanEditor } from "./planEditor";
import { words } from "./prayerLabels";

function stamp(date: string) {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(date + "T12:00:00Z"));
}

function Line({
  title,
  value,
  press,
}: {
  title: string;
  value: string;
  press: () => void;
}) {
  const { colors: c } = useUI();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={press}
      style={[
        styles.row,
        {
          minHeight: 52,
          justifyContent: "space-between",
          flexWrap: "wrap",
          paddingVertical: 6,
        },
      ]}
    >
      <Copy bold>{title}</Copy>
      <View style={[styles.row, { gap: 4, flexShrink: 1 }]}>
        <Copy color={c.accent} size={15}>
          {value}
        </Copy>
        <Icon name="right" size={18} color={c.accent} />
      </View>
    </Pressable>
  );
}

function Dates({
  today,
  settings,
  close,
}: {
  today: string;
  settings: Settings;
  close: () => void;
}) {
  const { colors: c } = useUI();
  const { data, saveSpecial } = usePreferences();
  const special = data?.special?.[settings.city];
  const existing = special?.ramadan;
  const [first, setFirst] = useState(existing?.first);
  const [days, count] = useState<29 | 30>(existing?.days ?? 30);
  const [picker, show] = useState(false);
  const [error, fail] = useState(false);
  const value = new Date((first ?? today) + "T12:00:00");
  function select(date: Date) {
    setFirst(
      [
        date.getFullYear(),
        String(date.getMonth() + 1).padStart(2, "0"),
        String(date.getDate()).padStart(2, "0"),
      ].join("-"),
    );
    fail(false);
  }
  function pick() {
    if (Platform.OS !== "android") {
      show(!picker);
      return;
    }
    try {
      DateTimePickerAndroid.open({
        mode: "date",
        value,
        onValueChange: (_, v) => select(v),
        onError: () => fail(true),
      });
    } catch {
      fail(true);
    }
  }
  function save() {
    if (!first) return;
    try {
      const ramadan: Ramadan = {
        first,
        days,
        enabled: true,
        overrides: existing?.overrides ?? {},
      };
      saveSpecial(settings.city, { ...special, ramadan });
      close();
    } catch {
      fail(true);
    }
  }
  return (
    <Sheet title="Ramadan dates" close={close}>
      <Copy color={c.muted} size={15}>
        Use the first day of fasting confirmed in {settings.city}. You can
        change the dates after the moon sighting.
      </Copy>
      <Line
        title="First fast"
        value={first ? stamp(first) : "Choose date"}
        press={pick}
      />
      {picker && (
        <>
          <DateTimePicker
            mode="date"
            display="spinner"
            value={value}
            onValueChange={(_, date) => select(date)}
          />
          <Action
            title="Use this date"
            press={() => {
              select(value);
              show(false);
            }}
          />
        </>
      )}
      <View style={styles.row}>
        {([29, 30] as const).map((n) => (
          <Pressable
            key={n}
            accessibilityRole="radio"
            accessibilityState={{ checked: n === days }}
            onPress={() => count(n)}
            style={[
              styles.tap,
              {
                flex: 1,
                backgroundColor: n === days ? c.button : c.tint,
                borderRadius: 14,
              },
            ]}
          >
            <Copy bold color={n === days ? c.buttonText : c.ink}>
              {n} days
            </Copy>
          </Pressable>
        ))}
      </View>
      {first && (
        <>
          <Copy>First Taraweeh evening · {stamp(move(first, -1))}</Copy>
          <Copy>Last fast · {stamp(move(first, days - 1))}</Copy>
          <Copy size={14} color={c.muted}>
            Isha follows the evening before each fast. Other prayers follow the
            fasting dates. Regular times resume automatically.
          </Copy>
        </>
      )}
      {existing && Object.keys(existing.overrides).length > 0 && (
        <Copy size={14} color={c.muted}>
          Your saved Ramadan prayer settings will apply to these dates.
        </Copy>
      )}
      {error && (
        <Copy color={c.warning}>
          Unable to set these dates. Please try again.
        </Copy>
      )}
      <Action
        title="Save Ramadan dates"
        disabled={!first || picker}
        press={save}
      />
      {existing?.enabled && (
        <Pressable
          style={styles.tap}
          accessibilityRole="button"
          onPress={() => {
            try {
              saveSpecial(settings.city, {
                ...special,
                ramadan: { ...existing, enabled: false },
              });
              close();
            } catch {
              fail(true);
            }
          }}
        >
          <Copy color={c.warning}>Turn off Ramadan schedule</Copy>
        </Pressable>
      )}
    </Sheet>
  );
}

export function SpecialSchedules({ settings }: { settings: Settings }) {
  const { colors: c, lang } = useUI();
  const t = words[lang];
  const { city } = settings;
  const data = usePreferences((s) => s.data);
  const special = data?.special?.[city];
  const r = special?.ramadan;
  const [sheet, open] = useState<"dates" | "jumuah" | "ramadan">();
  const [prayer, edit] = useState<PrayerId>();
  const [today] = useState(() => dateAt(Date.now(), city));
  const friday = nextFriday(today);
  const format = useTimeFormat(places[city][2]);
  const close = () => open(undefined);
  const first = r?.first ?? today;
  const previewDate = (id: PrayerId) =>
    id === "isha"
      ? move(first, -1)
      : id === "dhuhr" && scopeOn(first, id, special) === "jumuah"
        ? move(first, 1)
        : first;
  const preview = (id: PrayerId, date: string) =>
    calculate(settings, date).find((row) => row.id === id)!;
  function label(id: PrayerId, date: string, fridayPlan = false) {
    const inherited = !fridayPlan && !r?.overrides[id];
    const plan = fridayPlan
      ? special?.jumuah
      : (r?.overrides[id] ?? data?.plans[city]?.[id]);
    if (!plan) return "Set time";
    try {
      return (
        (inherited ? "Regular · " : "") +
        format(planWindow(settings, date, preview(id, date), plan).anchor)
      );
    } catch {
      return "Check time";
    }
  }
  const ended = r?.enabled && today >= move(first, r.days);
  const reminder = (!r?.enabled || ended) && approachingRamadan(today);
  return (
    <>
      <View
        style={[
          styles.panel,
          {
            backgroundColor: c.surface,
            borderColor: c.line,
            gap: 2,
            paddingVertical: 6,
          },
        ]}
      >
        <Line
          title={t.jumuah + " · Fridays"}
          value={label("dhuhr", friday, true)}
          press={() => open("jumuah")}
        />
        <View style={{ height: 1, backgroundColor: c.line }} />
        <Line
          title={t.ramadan}
          value={
            reminder
              ? "Confirm dates"
              : ended
                ? "Ended"
                : r?.enabled
                  ? today >= first
                    ? "Active"
                    : stamp(first)
                  : "Set dates"
          }
          press={() => open(r?.enabled ? "ramadan" : "dates")}
        />
      </View>
      {sheet === "dates" && (
        <Dates settings={settings} today={today} close={close} />
      )}
      {sheet === "jumuah" && (
        <PlanEditor
          scope="jumuah"
          settings={settings}
          date={friday}
          row={preview("dhuhr", friday)}
          saved={special?.jumuah}
          close={close}
        />
      )}
      {sheet === "ramadan" && r && !prayer && (
        <Sheet title={t.ramadan} close={close}>
          <Line
            title="Fasting dates"
            value={stamp(first) + " – " + stamp(move(first, r.days - 1))}
            press={() => open("dates")}
          />
          <Copy color={c.muted} size={15}>
            Tap a prayer to change it for Ramadan only. Times below preview the
            first fast and the evening before it. Jummah takes priority on
            Fridays.
          </Copy>
          <View>
            {calculate(settings, first).map((row) => (
              <Line
                key={row.id}
                title={t[row.id]}
                value={label(row.id, previewDate(row.id))}
                press={() => edit(row.id)}
              />
            ))}
          </View>
          <Copy size={14} color={c.muted}>
            For Taraweeh, open Isha and increase the quiet duration.
          </Copy>
        </Sheet>
      )}
      {prayer && r && (
        <PlanEditor
          scope="ramadan"
          date={previewDate(prayer)}
          settings={settings}
          row={preview(prayer, previewDate(prayer))}
          saved={r.overrides[prayer] ?? data?.plans[city]?.[prayer]}
          close={() => edit(undefined)}
        />
      )}
    </>
  );
}
