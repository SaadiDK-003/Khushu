import { useState } from "react";
import { View } from "react-native";
import { usePreferences } from "../data/preferences";
import { calculate, type Entry } from "../domain/prayers";
import { durationRows, type DurationRow } from "../domain/prayerDurations";
import { PlanEditor } from "./planEditor";
import { Sheet } from "./Sheet";
import { Notice } from "./Notice";
import { Divider, SettingRow } from "./SettingRow";
import { words } from "./prayerLabels";
import { Copy, useUI } from "./presentation";

export function PrayerDurations({
  now,
  close,
}: {
  now: number;
  close: () => void;
}) {
  const { colors: c } = useUI();
  const data = usePreferences((s) => s.data);
  const [edit, setEdit] = useState<{ item: DurationRow; row: Entry }>();
  const [error, fail] = useState(false);
  if (!data) return null;
  if (edit)
    return (
      <PlanEditor
        durationOnly
        settings={data.settings}
        row={edit.row}
        saved={edit.item.plan}
        date={edit.item.date}
        scope={edit.item.scope}
        close={close}
      />
    );
  const rows = durationRows(data, now);
  return (
    <Sheet title="Prayer durations" close={close}>
      <Copy size={15} color={c.muted}>
        Choose how long your phone stays quiet after each Jamaat.
      </Copy>
      <View>
        {rows.map((item, i) => {
          const { id, scope, plan, date } = item;
          const title =
            scope === "jumuah"
              ? "Jummah"
              : (scope === "ramadan" ? "Ramadan · " : "") + words.en[id];
          return (
            <View key={scope + id}>
              {!!i && <Divider />}
              <SettingRow
                icon={id}
                title={title}
                value={plan.duration + " min"}
                press={() => {
                  try {
                    const row = calculate(data.settings, date).find(
                      (r) => r.id === id,
                    );
                    if (!row) throw Error("Unavailable");
                    setEdit({ item, row });
                  } catch {
                    fail(true);
                  }
                }}
              />
            </View>
          );
        })}
      </View>
      {error && (
        <Notice icon="clockAlert">
          Couldn’t calculate this prayer time. Check your city and timetable.
        </Notice>
      )}
    </Sheet>
  );
}
