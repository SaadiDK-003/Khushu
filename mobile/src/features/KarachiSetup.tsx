import { Notice } from "./Notice";
import { useMemo, useState } from "react";
import { Pressable, View } from "react-native";
import { usePreferences } from "../data/preferences";
import { karachiDraft, reviewKarachi } from "../domain/karachi";
import {
  dateLabel,
  dateAt,
  places,
  type Entry,
  type Settings,
} from "../domain/prayers";
import { Icon } from "./art";
import { words } from "./prayerLabels";
import { PlanEditor } from "./planEditor";
import { Action, Copy, styles, useTimeFormat, useUI } from "./presentation";
import { Divider, SettingRow } from "./SettingRow";

export function KarachiSetup({
  settings,
  date,
  pick,
  manual,
}: {
  settings: Settings;
  date: string;
  pick: () => void;
  manual: () => void;
}) {
  const { colors: c } = useUI();
  const format = useTimeFormat(places.Karachi[2]);
  const duration = usePreferences((s) => s.data?.durations?.Karachi);
  const save = usePreferences((s) => s.saveKarachi);
  const [draft, setDraft] = useState(() => karachiDraft(duration));
  const [editing, edit] = useState<Entry>();
  const [failed, fail] = useState(false);
  const rows = useMemo(() => {
    try {
      return reviewKarachi(settings, date, draft);
    } catch {
      return null;
    }
  }, [settings, date, draft]);
  function stamp(ms: number) {
    const day = dateAt(ms, "Karachi");
    return (
      format(ms) +
      (day === date ? "" : day < date ? " · previous day" : " · next day")
    );
  }
  return (
    <>
      <Copy color={c.muted} size={15}>
        Check times with your mosque.
      </Copy>
      <View
        style={[
          styles.panel,
          {
            backgroundColor: c.surface,
            borderColor: c.line,
            gap: 0,
            paddingVertical: 4,
            paddingHorizontal: 15,
          },
        ]}
      >
        <SettingRow icon="pin" title="City" value="Karachi" press={pick} />
        <Divider />
        <View
          style={[
            styles.row,
            {
              justifyContent: "space-between",
              flexWrap: "wrap",
              paddingVertical: 7,
            },
          ]}
        >
          <Copy bold color={c.accent} size={14}>
            Suggested Jamaats
          </Copy>
          <Copy color={c.muted} size={14}>
            {dateLabel(date, "en")}
          </Copy>
        </View>
        {rows?.map(({ row, plan, timing, issue }, i) => (
          <View key={row.id}>
            {i > 0 && <Divider />}
            <Pressable
              accessibilityRole="button"
              onPress={() => edit(row)}
              style={[
                styles.row,
                { minHeight: 52, paddingVertical: 4, gap: 10 },
              ]}
            >
              <Icon name={row.id} color={c.accent} size={21} />
              <View style={{ flex: 1, gap: 2 }}>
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
                  <Copy bold color={issue ? c.warning : c.accent}>
                    {stamp(timing.anchor)}
                  </Copy>
                </View>
                {issue ? (
                  <Notice icon="clockAlert" inline>
                    {issue}
                  </Notice>
                ) : (
                  <Copy color={c.muted} size={13}>
                    Quiet {stamp(timing.start)} – {stamp(timing.end)}
                  </Copy>
                )}
                {row.id === "maghrib" && plan.offset === 2 && !plan.azaan && (
                  <Copy color={c.muted} size={13}>
                    2 minutes after sunset
                  </Copy>
                )}
              </View>
              <Icon name="right" color={c.muted} size={18} />
            </Pressable>
          </View>
        ))}
      </View>
      {!rows && (
        <Notice icon="calendar">
          Suggestions unavailable. Enter your own times below.
        </Notice>
      )}
      {failed && (
        <Notice icon="issue" tone="problem">
          Couldn’t save these times. Review them and try again.
        </Notice>
      )}
      {rows && (
        <Action
          title="Save all 5 times"
          disabled={rows.some((item) => !!item.issue)}
          press={() => {
            try {
              save(draft, date);
            } catch {
              fail(true);
            }
          }}
        />
      )}
      <Pressable
        accessibilityRole="button"
        style={[styles.tap, { marginTop: -6 }]}
        onPress={manual}
      >
        <Copy bold color={c.accent}>
          Enter my own times
        </Copy>
      </Pressable>
      {editing && (
        <PlanEditor
          row={editing}
          date={date}
          settings={settings}
          saved={draft[editing.id]}
          close={() => edit(undefined)}
          onDraft={(plan) => {
            fail(false);
            setDraft({ ...draft, [editing.id]: plan });
          }}
        />
      )}
    </>
  );
}
