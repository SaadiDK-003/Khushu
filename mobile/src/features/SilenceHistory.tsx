import { useContext, useEffect, useState } from "react";
import { Alert, AppState, Pressable, View } from "react-native";
import { silence, type SilencePeriod } from "../../modules/prayer-silence";
import { periodStatus } from "../domain/history";
import { prayers, type PrayerId } from "../domain/prayers";
import { Icon } from "./art";
import { Notice } from "./Notice";
import { Copy, styles, useTimeFormat, useUI } from "./presentation";
import { words } from "./prayerLabels";
import { Sheet } from "./Sheet";
import { useNow } from "./useNow";
import { SilenceContext } from "./useSilence";

function day(at: number, zone: string) {
  return new Date(at).toLocaleDateString("en", {
    timeZone: zone,
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function Period({ row, now }: { row: SilencePeriod; now: number }) {
  const { colors: c } = useUI();
  const [expanded, toggle] = useState(false);
  const format = useTimeFormat(row.zone);
  const ids = row.ids
    .split(",")
    .filter(
      (id): id is PrayerId | "jumuah" =>
        id === "jumuah" || prayers.some((name) => name === id),
    );
  const name = ids.map((id) => words.en[id]).join(" + ") || "Daily silence";
  const status = periodStatus(row, now);
  const missing = !row.ended && now >= row.end;
  const stamp = (time: number, seconds = false) =>
    (day(time, row.zone) === day(row.start, row.zone)
      ? ""
      : day(time, row.zone) + " · ") + format(time, seconds);
  return (
    <View style={{ borderWidth: 1, borderColor: c.line, borderRadius: 18 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        onPress={() => toggle(!expanded)}
        style={[styles.row, { padding: 14, gap: 12 }]}
      >
        <View
          style={{
            backgroundColor: c.tint,
            width: 40,
            height: 40,
            borderRadius: 14,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Icon
            name={!ids[0] || ids[0] === "jumuah" ? "prayers" : ids[0]}
            color={c.accent}
          />
        </View>
        <View style={{ flex: 1, gap: 5 }}>
          <View
            style={[
              styles.row,
              { flexWrap: "wrap", gap: 6, justifyContent: "space-between" },
            ]}
          >
            <Copy bold>{name}</Copy>
            <View
              style={[
                styles.row,
                {
                  gap: 4,
                  borderRadius: 12,
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  backgroundColor: missing ? c.reviewBg : c.tint,
                },
              ]}
            >
              <Icon
                name={
                  missing ? "issue" : status === "Confirmed" ? "check" : "clock"
                }
                size={14}
                color={missing ? c.warning : c.accent}
              />
              <Copy bold size={12} color={missing ? c.warning : c.accent}>
                {status}
              </Copy>
            </View>
          </View>
          <Copy size={14} color={c.muted}>
            {stamp(row.started)}
            {row.ended ? " – " + stamp(row.ended) : ""}
          </Copy>
        </View>
        <Icon name={expanded ? "up" : "down"} size={18} color={c.muted} />
      </Pressable>
      {expanded && (
        <View
          style={{
            marginHorizontal: 16,
            paddingVertical: 14,
            borderTopWidth: 1,
            borderColor: c.line,
            gap: 9,
          }}
        >
          {[
            ["Scheduled", format(row.start) + " – " + stamp(row.end)],
            [
              row.startConfirmed ? "Rule on" : "Start requested",
              stamp(row.started, true),
            ],
            [
              row.endConfirmed ? "Rule off" : "End requested",
              row.ended ? stamp(row.ended, true) : "No record",
            ],
          ].map(([label, value]) => (
            <View
              key={label}
              style={[
                styles.row,
                { flexWrap: "wrap", justifyContent: "space-between", gap: 4 },
              ]}
            >
              <Copy color={c.muted} size={14}>
                {label}
              </Copy>
              <Copy bold size={14}>
                {value}
              </Copy>
            </View>
          ))}
          {missing && (
            <Notice icon="issue">
              If your phone is still quiet, check Do Not Disturb in Android
              settings.
            </Notice>
          )}
        </View>
      )}
    </View>
  );
}

export function SilenceHistory({ close }: { close: () => void }) {
  const { colors: c } = useUI();
  const now = useNow();
  const status = useContext(SilenceContext)?.status;
  const [rows, setRows] = useState<SilencePeriod[]>();
  const [failed, fail] = useState(false);
  useEffect(() => {
    let live = true;
    const refresh = async () => {
      if (!silence?.getHistory) return;
      try {
        const data = await silence.getHistory();
        if (live) {
          setRows(data);
          fail(false);
        }
      } catch {
        if (live) fail(true);
      }
    };
    void refresh();
    const listener = AppState.addEventListener("change", (state) => {
      if (state === "active") void refresh();
    });
    return () => {
      live = false;
      listener.remove();
    };
  }, [status?.asOf]);

  function clear() {
    Alert.alert(
      "Clear silence history?",
      "Your Jamaat times and daily silence will stay the same.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear history",
          style: "destructive",
          onPress: async () => {
            if (!silence?.clearHistory) return;
            try {
              await silence.clearHistory();
              setRows([]);
            } catch {
              fail(true);
            }
          },
        },
      ],
    );
  }

  return (
    <Sheet title="Silence history" close={close}>
      {failed ? (
        <Notice icon="issue">
          Couldn’t access your history. Close this page and try again.
        </Notice>
      ) : !silence?.getHistory ? (
        <Notice icon="history" tone="info">
          History is available in the updated Khushu Android app.
        </Notice>
      ) : !rows ? (
        <Copy>Loading history…</Copy>
      ) : !rows.length ? (
        <Notice icon="history" tone="info" title="No history yet">
          Your next automatic silence period will appear here.
        </Notice>
      ) : (
        <>
          <Copy size={14} color={c.muted}>
            Tap a prayer for exact times.{" "}
            {rows.some(
              (row) => !row.startConfirmed || (row.ended && !row.endConfirmed),
            )
              ? "Requests show what Khushu asked Android to do. Your phone may not confirm the result."
              : "Confirmations apply to Khushu’s Do Not Disturb rule. Other rules can still keep your phone quiet."}
          </Copy>
          {rows.map((row, i) => {
            const label = day(row.start, row.zone);
            const previous = rows[i - 1];
            return (
              <View key={row.key} style={{ gap: 10 }}>
                {(!previous ||
                  day(previous.start, previous.zone) !== label) && (
                  <Copy heading bold size={15}>
                    {label}
                  </Copy>
                )}
                <Period row={row} now={now} />
              </View>
            );
          })}
        </>
      )}
      <View style={[styles.row, { gap: 8 }]}>
        <Icon name="shield" size={18} color={c.muted} />
        <View style={{ flex: 1 }}>
          <Copy size={13} color={c.muted}>
            Up to 30 periods, only on this device.
          </Copy>
        </View>
      </View>
      {!!rows?.length && silence?.clearHistory && (
        <Pressable
          accessibilityRole="button"
          style={styles.tap}
          onPress={clear}
        >
          <Copy bold size={15} color={c.problem}>
            Clear history
          </Copy>
        </Pressable>
      )}
    </Sheet>
  );
}
