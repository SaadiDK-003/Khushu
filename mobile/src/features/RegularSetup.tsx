import { Notice } from "./Notice";
import { SettingRow } from "./SettingRow";
import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { regularReview, type Plans } from "../domain/daily";
import {
  dateAt,
  dateLabel,
  places,
  prayers,
  type Entry,
  type Settings,
} from "../domain/prayers";
import { Icon } from "./art";
import { PlanEditor } from "./planEditor";
import { words } from "./prayerLabels";
import { Copy, styles, useTimeFormat, useUI } from "./presentation";

export function RegularSetup({
  settings,
  plans,
  date,
  guided = false,
}: {
  guided?: boolean;
  settings: Settings;
  plans: Plans;
  date: string;
}) {
  const { colors: c } = useUI();
  const { city } = settings;
  const format = useTimeFormat(places[city][2]);
  const [expanded, toggle] = useState(guided);
  const [editing, edit] = useState<{ row: Entry; date: string }>();
  const count = prayers.filter((id) => plans[id]).length;
  const rows = useMemo(() => {
    if (!expanded) return;
    try {
      return regularReview(settings, date, plans);
    } catch {
      return null;
    }
  }, [expanded, settings, date, plans]);
  return (
    <View>
      <SettingRow
        icon="prayers"
        title="Regular Jamaats"
        value={count + " of " + prayers.length}
        expanded={expanded}
        press={() => toggle(!expanded)}
      />
      {rows === null && (
        <Notice icon="calendar">Prayer times unavailable for this date.</Notice>
      )}
      {rows && (
        <View>
          {!guided && (
            <View
              style={{
                backgroundColor: c.tint,
                borderRadius: 14,
                padding: 12,
                marginVertical: 8,
              }}
            >
              <Copy size={14}>
                Tap a prayer to set its Jamaat or mosque Azaan. Times shown for{" "}
                {dateLabel(date, "en")}, before Jummah and Ramadan changes.
              </Copy>
            </View>
          )}
          {rows.map(({ row, plan, timing }) => {
            const early = timing && timing.anchor < row.ms;
            const source = !plan
              ? undefined
              : plan.offset === undefined
                ? "Fixed time"
                : plan.offset === 0
                  ? "At prayer start"
                  : (timing?.mosqueTime !== undefined
                      ? "Azaan " + format(timing.mosqueTime)
                      : "Prayer start") +
                    " + " +
                    plan.offset +
                    " min";
            return (
              <Pressable
                key={row.id}
                accessibilityRole="button"
                onPress={() => edit({ row, date })}
                style={[
                  styles.row,
                  {
                    gap: 10,
                    minHeight: guided ? 58 : 72,
                    paddingVertical: guided ? 7 : 12,
                    borderBottomColor: c.line,
                    borderBottomWidth: row.id === "isha" ? 0 : 1,
                  },
                ]}
              >
                <Icon name={row.id} color={c.accent} size={20} />
                <View style={{ flex: 1, gap: 3 }}>
                  <View
                    style={[
                      styles.row,
                      {
                        justifyContent: "space-between",
                        flexWrap: "wrap",
                        gap: 4,
                      },
                    ]}
                  >
                    <Copy bold>{words.en[row.id]}</Copy>
                    <Copy
                      bold
                      color={timing === null || early ? c.warning : c.accent}
                    >
                      {timing === null
                        ? "Check time"
                        : timing
                          ? format(timing.anchor) +
                            (dateAt(timing.anchor, city) === date
                              ? ""
                              : " · next day")
                          : "Set Jamaat"}
                    </Copy>
                  </View>
                  <Copy size={14} color={c.muted}>
                    Begins {format(row.ms)}
                  </Copy>
                  {source && timing && (
                    <Copy size={14} color={c.muted}>
                      {source}
                    </Copy>
                  )}
                  {early && (
                    <Notice icon="clockAlert" inline>
                      Before prayer start
                    </Notice>
                  )}
                </View>
                <Icon name="right" color={c.accent} size={18} />
              </Pressable>
            );
          })}
        </View>
      )}
      {editing && (
        <PlanEditor
          settings={settings}
          date={editing.date}
          row={editing.row}
          saved={plans[editing.row.id]}
          close={() => edit(undefined)}
        />
      )}
    </View>
  );
}
