import { Notice, NoticeIconBadge } from "./Notice";
import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { usePreferences } from "../data/preferences";
import { seasonalForDisplay } from "../domain/displayCache";
import {
  dateAt,
  dateLabel,
  places,
  prayers,
  type PrayerId,
  type Settings,
} from "../domain/prayers";
import { Sheet } from "./Sheet";
import { Icon } from "./art";
import { words } from "./prayerLabels";
import { Copy, styles, useTimeFormat, useUI } from "./presentation";

export function SeasonalReminder({
  settings,
  today,
  edit,
}: {
  settings: Settings;
  today: string;
  edit: (id: PrayerId, date: string, suggestion?: string) => void;
}) {
  const { colors: c } = useUI();
  const { city } = settings;
  const format = useTimeFormat(places[city][2]);
  const plans = usePreferences((s) => s.data?.plans[city]);
  const special = usePreferences((s) => s.data?.special?.[city]);
  const deferred = usePreferences((s) => s.data?.deferredOn?.[city] === today);
  const defer = usePreferences((s) => s.deferReview);
  const [open, show] = useState(false);
  const [failed, fail] = useState(false);
  const issues = useMemo(
    () =>
      deferred ? [] : seasonalForDisplay(settings, today, plans ?? {}, special),
    [settings, today, plans, special, deferred],
  );
  const first = issues[0];
  if (!first) return null;
  const name = (item: typeof first) =>
    item.scope === "jumuah" ? words.en.jumuah : words.en[item.row.id];
  return (
    <>
      <Pressable
        accessibilityRole="button"
        onPress={() => show(true)}
        style={[
          styles.row,
          {
            minHeight: 48,
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 16,
            backgroundColor: c.reviewBg,
          },
        ]}
      >
        <NoticeIconBadge icon="clockAlert" small />
        <View style={{ flex: 1 }}>
          <Copy bold size={15} color={c.warning}>
            {issues.length === 1
              ? "Review " + name(first) + " time"
              : "Review Jamaat times (" + issues.length + ")"}
          </Copy>
        </View>
        <Icon name="right" size={18} color={c.warning} />
      </Pressable>
      {open && (
        <Sheet title="Review Jamaat times" close={() => show(false)}>
          <Copy size={15} color={c.muted}>
            Check with your mosque. You can edit a suggestion before saving.
          </Copy>
          {issues.map((item) => {
            const { row, scope, date, boundary, anchor, reason } = item;
            const next = prayers[prayers.indexOf(row.id) + 1] ?? "fajr";
            const label =
              reason === "sunrise"
                ? "Sunrise"
                : (reason === "early" ? words.en[row.id] : words.en[next]) +
                  " begins";
            const stamp = (ms: number) =>
              format(ms) + (dateAt(ms, city) === date ? "" : " next day");
            return (
              <View
                key={scope + row.id}
                style={{
                  borderColor: c.line,
                  borderWidth: 1,
                  borderRadius: 20,
                  padding: 16,
                  gap: 14,
                }}
              >
                <View style={styles.row}>
                  <NoticeIconBadge icon={row.id} />
                  <View style={{ flex: 1 }}>
                    <Copy bold size={18}>
                      {name(item)}
                      {scope === "ramadan" ? " · Ramadan" : ""}
                    </Copy>
                    <Copy size={14} color={c.muted}>
                      {city} ·{" "}
                      {date === today ? "Today" : dateLabel(date, "en", true)}
                    </Copy>
                  </View>
                </View>
                <View style={[styles.row, { flexWrap: "wrap", gap: 8 }]}>
                  {(
                    [
                      [label, boundary],
                      ["Saved Jamaat", anchor],
                    ] as const
                  ).map(([text, time], index) => (
                    <View
                      key={text}
                      style={{
                        flexGrow: 1,
                        flexBasis: 110,
                        backgroundColor: index ? c.reviewBg : c.tint,
                        borderRadius: 14,
                        padding: 11,
                        gap: 4,
                      }}
                    >
                      <Copy size={13} color={index ? c.warning : c.muted}>
                        {text}
                      </Copy>
                      <Copy bold size={18} color={index ? c.warning : c.accent}>
                        {stamp(time)}
                      </Copy>
                    </View>
                  ))}
                </View>
                {item.suggestion && (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      show(false);
                      edit(row.id, date, item.suggestion?.clock);
                    }}
                    style={[
                      styles.row,
                      {
                        justifyContent: "center",
                        backgroundColor: c.button,
                        borderRadius: 14,
                        minHeight: 50,
                        padding: 8,
                      },
                    ]}
                  >
                    <Icon name="clock" size={18} color={c.buttonText} />
                    <Copy bold center size={15} color={c.buttonText}>
                      Try {stamp(item.suggestion.anchor)}
                    </Copy>
                  </Pressable>
                )}
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    show(false);
                    edit(row.id, date);
                  }}
                  style={[
                    styles.tap,
                    styles.row,
                    { marginTop: item.suggestion ? -8 : 0 },
                  ]}
                >
                  <Icon name="edit" size={17} color={c.accent} />
                  <Copy bold size={15} color={c.accent}>
                    Choose my own time
                  </Copy>
                </Pressable>
              </View>
            );
          })}
          {failed && (
            <Notice icon="issue" tone="problem">
              Couldn’t save the reminder. Try again.
            </Notice>
          )}
          <Pressable
            accessibilityRole="button"
            style={[styles.tap, styles.row]}
            onPress={() => {
              try {
                defer(city, today);
                show(false);
              } catch {
                fail(true);
              }
            }}
          >
            <Icon name="later" size={19} color={c.accent} />
            <Copy bold color={c.accent}>
              Remind me tomorrow
            </Copy>
          </Pressable>
        </Sheet>
      )}
    </>
  );
}
