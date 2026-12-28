import { PrayerDurations } from "./PrayerDurations";
import { PrayerSelection } from "./PrayerSelection";
import { configuredPrayers, hasRecurringPrayer } from "../domain/selection";
import { Notice } from "./Notice";
import { BatteryWarning } from "./BatteryHelp";
import { useMemo, useState } from "react";
import { Switch, Pressable, View } from "react-native";
import { silence } from "../../modules/prayer-silence";
import { usePreferences } from "../data/preferences";
import { silenceForDisplay } from "../domain/displayCache";
import { dailyReview, dailySource } from "../domain/automation";
import {
  move,
  dateAt,
  dateLabel,
  places,
  prayers,
  type City,
  type PrayerId,
} from "../domain/prayers";
import { sessionView } from "../domain/session";
import { Icon } from "./art";
import { Sheet } from "./Sheet";
import { words } from "./prayerLabels";
import { translations } from "./labels";
import { Access } from "./access";
import { useNow } from "./useNow";
import {
  Horizon,
  Action,
  Copy,
  styles,
  useTimeFormat,
  useUI,
} from "./presentation";
import type { useSilence } from "./useSilence";

type Review = ReturnType<typeof dailyReview>;
function names(ids: string[]) {
  return ids
    .map((id) => words.en[id as (typeof prayers)[number] | "jumuah"])
    .join(" + ");
}

export function DailySilence({
  controls,
  openPrayers,
}: {
  openPrayers: () => void;
  controls: ReturnType<typeof useSilence>;
}) {
  const { colors: c, lang } = useUI();
  const data = usePreferences((s) => s.data);
  const { status: s, busy, run, failed } = controls;
  const [review, show] = useState<Review>();
  const [durations, setDurations] = useState<City>();
  const [choosing, choose] = useState<City>();
  const [expanded, expand] = useState(false);
  const [message, warn] = useState("");
  const enabled = !!s?.dailyEnabled;
  const current = data?.settings.city ?? "Karachi";
  const city: City =
    enabled && s.dailyCity && Object.hasOwn(places, s.dailyCity)
      ? (s.dailyCity as City)
      : current;
  const format = useTimeFormat(places[city][2]);
  const preview = useTimeFormat(places[current][2]);
  const bridge = silence;
  const now = useNow();
  const paused = enabled && (s.pauseUntil ?? 0) > now;
  const [menu, setMenu] = useState<{
    revision: number;
    start: number;
    seenAt: number;
    paused: boolean;
  }>();
  const today = dateAt(now, city);
  const previewPeriods = useMemo(() => {
    if (enabled || !data) return;
    try {
      return silenceForDisplay(data, today);
    } catch {
      return undefined;
    }
  }, [data, today, enabled]);
  const proposed = previewPeriods?.find((period) => period.end > now);
  const plans = data?.plans[current] ?? {};
  const special = data?.special?.[current];
  const excluded = data?.excluded?.[current] ?? [];
  const source = data && dailySource(data.settings, plans, special, excluded);
  const changed = enabled && source !== s.dailySource;
  const configured = configuredPrayers(plans, special);
  const count = configured.filter((id) => !excluded.includes(id)).length;
  const blocked =
    !s?.policy || !s.exact || s.state === "disabled" || s.state === "missing";
  const active = enabled && (s.applied || s.state === "active");
  const dndOff = active && s.dndOff === true;
  const problem = failed
    ? translations.en.failed
    : s?.error &&
        !(s.error === "unverified" && !s.supportsRuleState && s.requestedState)
      ? translations.en[s.error]
      : "";
  const canPublish =
    !!bridge &&
    !!s &&
    !blocked &&
    !failed &&
    !busy &&
    !active &&
    !paused &&
    (enabled || sessionView(s).canSchedule);
  function prepare(selection: PrayerId[] = excluded) {
    if (!data) return;
    warn("");
    expand(false);
    try {
      const draft = dailyReview(
        data.settings,
        plans,
        special,
        Date.now(),
        selection,
      );
      // A skipped period is still present in the regular timetable.
      if (enabled && draft.source === s.dailySource && s.start > draft.now) {
        draft.windows = draft.windows.filter((w) => w.end > s.start);
      }
      show(draft);
    } catch {
      warn(
        "Could not resolve every prayer time. Check the saved times and city before trying again.",
      );
    }
  }
  function apply() {
    if (!bridge || !review || !canPublish || review.source !== source) return;
    show(undefined);
    void run(async () => {
      const result = await bridge.publishDaily(JSON.stringify(review));
      if (
        !result.dailyEnabled ||
        result.dailySource !== source ||
        result.revision === s?.revision
      )
        warn(
          "Could not apply this schedule. Review the times and phone access.",
        );
      else warn("");
      return result;
    });
  }
  const firstDay =
    review?.windows[0] && dateAt(review.windows[0].start, current);
  const visible =
    review?.windows.filter(
      (w) => expanded || dateAt(w.start, current) === firstDay,
    ) ?? [];
  const next = enabled && s.start > 0 && s.end > s.asOf;
  const period = next
    ? { start: s.start, end: s.end, ids: s.contributors?.split(",") ?? [] }
    : proposed;
  const day = period && dateAt(period.start, city);
  const label =
    day === today
      ? "Today"
      : day === move(today, 1)
        ? "Tomorrow"
        : day && dateLabel(day, "en");
  // Keep each clock and its AM/PM marker together at larger text sizes.
  const clock = (time: number) => format(time).replace(/ /g, "\u00a0");
  const endDay = period && dateAt(period.end, city);
  const periodTime =
    period && day && endDay
      ? day === endDay
        ? label + "\n" + clock(period.start) + " – " + clock(period.end)
        : dateLabel(day, "en") +
          " · " +
          clock(period.start) +
          " –\n" +
          dateLabel(endDay, "en") +
          " · " +
          clock(period.end)
      : undefined;
  const needsAccess = !!s && (!s.policy || !s.exact);
  const needsRule = s?.state === "disabled" || s?.state === "missing";
  const pendingTest = !enabled && !!s && sessionView(s).canStop;
  const canReview = !!data && hasRecurringPrayer(plans, special, excluded);
  const disabled = busy || !bridge || !s || (!enabled && !canReview);
  const title = busy
    ? "Updating…"
    : !bridge
      ? "Preview only"
      : failed
        ? "Check phone settings"
        : !s
          ? "Checking…"
          : blocked
            ? "Needs access"
            : !enabled
              ? "Off"
              : problem
                ? "Check schedule"
                : s.state === "active"
                  ? dndOff ? "Do Not Disturb is off" : "Active"
                  : active
                    ? "Silence requested"
                    : paused
                      ? "Paused"
                      : next
                        ? "Scheduled"
                        : "On";
  const canPause =
    enabled && next && !!bridge?.changePause && !active && !blocked && !problem;
  const menuOpen =
    canPause &&
    menu &&
    menu.revision === s.revision &&
    menu.start === s.start &&
    menu.paused === paused &&
    dateAt(menu.seenAt, city) === today;
  function changePause(mode: "skip" | "tomorrow" | "resume") {
    if (!bridge?.changePause || !menuOpen || !menu || busy) return;
    setMenu(undefined);
    warn("");
    void run(async () => {
      const result = await bridge.changePause!(
        mode,
        menu.revision,
        menu.start,
        menu.seenAt,
      );
      const confirmed =
        mode === "resume"
          ? result.pauseUntil === 0
          : result.pauseMode === mode && (result.pauseUntil ?? 0) > result.asOf;
      if (
        !confirmed ||
        result.revision !== menu.revision + 1 ||
        !result.dailyEnabled ||
        result.error === "busy"
      ) {
        warn(
          "The schedule changed. Check the next quiet period and try again.",
        );
        return bridge.getStatus();
      }
      return result;
    });
  }
  const turnOff = () => {
    if (!bridge || !enabled || busy) return;
    warn("");
    void run(async () => {
      const result = await bridge.disableDaily();
      if (result.dailyEnabled)
        warn(
          "Couldn’t turn off daily silence. Check Do Not Disturb in Android settings.",
        );
      return result;
    });
  };
  return (
    <>
      <Horizon
        short
        title={
          period
            ? enabled && !blocked && !problem
              ? active
                ? dndOff ? "Scheduled period" : "Current quiet period"
                : paused
                  ? "Silence resumes with"
                  : "Next quiet period"
              : "Schedule preview"
            : "Prayer times"
        }
        main={period ? names(period.ids) || "Prayer" : "Daily silence"}
        subtitle={period ? periodTime : city}
      />
      <View
        style={[
          styles.panel,
          { backgroundColor: c.surface, borderColor: c.line, gap: 12 },
        ]}
      >
        <View style={[styles.row, { minHeight: 52 }]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              enabled ? "Turn off daily silence" : "Review daily silence"
            }
            disabled={disabled}
            onPress={enabled ? turnOff : () => prepare()}
            style={[styles.row, { flex: 1, minHeight: 52 }]}
          >
            <View style={[styles.round, { backgroundColor: c.tint }]}>
              <Icon name="quiet" color={c.accent} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Copy bold heading size={18}>
                Daily silence
              </Copy>
              <Copy color={c.muted} size={14}>
                {title} · {city}
              </Copy>
            </View>
          </Pressable>
          <Switch
            accessibilityLabel="Daily silence"
            accessibilityHint={
              enabled
                ? "Stops automatic silence"
                : "Opens your schedule for confirmation"
            }
            value={enabled}
            disabled={disabled}
            onValueChange={(value) => {
              if (!disabled && value !== enabled) {
                if (value) prepare();
                else turnOff();
              }
            }}
            style={{ minHeight: 48, minWidth: 48 }}
            trackColor={{ true: c.button, false: c.line }}
            thumbColor={enabled ? c.buttonText : c.muted}
          />
        </View>
        <Copy color={c.muted} size={15}>
          {paused
            ? s.pauseMode === "tomorrow"
              ? "Silence is paused for the rest of today."
              : "Skipping one quiet period."
            : dndOff
              ? "Your next prayer is still scheduled."
              : "Silence calls and notifications during your chosen prayers."}
        </Copy>
        {active && bridge && (
          <Action
            disabled={busy}
            title={dndOff ? "End this period" : "End now"}
            press={() => void run(() => bridge.endDaily(s.end))}
          />
        )}
        {active && !s.supportsRuleState && (
          <Copy size={14} color={c.muted}>
            Android can’t confirm whether silence is active.
          </Copy>
        )}
        {changed && (
          <Notice
            icon="calendar"
            tone="info"
            title="Previous schedule still active"
          >
            Review and apply your changes to update daily silence.
          </Notice>
        )}
        {enabled && s.clockConflict && (
          <Notice icon="clockAlert">
            A saved time is missing or repeated when clocks change. That prayer
            will be skipped.
          </Notice>
        )}
        {message && (
          <Notice icon="issue" tone="problem">
            {message}
          </Notice>
        )}
        {!!configured.length && (
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => choose(current)}
            style={[
              styles.row,
              {
                minHeight: 53,
                paddingTop: 10,
                borderTopWidth: 1,
                borderColor: c.line,
              },
            ]}
          >
            <Icon name="prayers" color={c.accent} size={21} />
            <View style={{ flex: 1 }}>
              <Copy bold color={c.accent}>
                Choose prayers
              </Copy>
            </View>
            <Copy size={14} color={c.muted}>
              {count} of {configured.length}
            </Copy>
            <Icon name="right" color={c.accent} size={20} />
          </Pressable>
        )}
        {count > 0 && (
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => setDurations(current)}
            style={[
              styles.row,
              {
                minHeight: 53,
                paddingTop: 10,
                borderTopWidth: 1,
                borderColor: c.line,
              },
            ]}
          >
            <Icon name="clock" color={c.accent} size={21} />
            <View style={{ flex: 1 }}>
              <Copy bold color={c.accent}>
                Prayer durations
              </Copy>
            </View>
            <Icon name="right" color={c.accent} size={20} />
          </Pressable>
        )}
        {canPause && (
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() =>
              setMenu({
                revision: s.revision,
                start: s.start,
                seenAt: now,
                paused,
              })
            }
            style={[
              styles.row,
              {
                minHeight: 53,
                paddingTop: 10,
                borderTopWidth: 1,
                borderColor: c.line,
              },
            ]}
          >
            <Icon name={paused ? "play" : "pause"} color={c.accent} size={21} />
            <View style={{ flex: 1 }}>
              <Copy bold color={c.accent}>
                {paused ? "Resume now" : "Pause silence"}
              </Copy>
            </View>
            <Icon name="right" color={c.accent} size={20} />
          </Pressable>
        )}
        {canReview ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => prepare()}
            style={[
              styles.row,
              {
                minHeight: 53,
                paddingTop: 10,
                borderTopWidth: 1,
                borderColor: c.line,
              },
            ]}
          >
            <Icon name="calendar" color={c.accent} size={21} />
            <View style={{ flex: 1 }}>
              <Copy bold color={c.accent}>
                {changed ? "Review changes" : "View schedule"}
              </Copy>
            </View>
            <Icon name="right" color={c.accent} size={20} />
          </Pressable>
        ) : configured.length && Object.keys(plans).length ? (
          <Notice icon="info">Choose a prayer to preview daily silence.</Notice>
        ) : (
          <Action title="Set Jamaat times" press={openPrayers} />
        )}
      </View>
      <BatteryWarning enabled={enabled && !blocked && !problem} />
      {pendingTest && bridge && (
        <Action
          title={translations[lang][sessionView(s).stopLabel]}
          disabled={busy}
          press={() => void run(() => bridge.endCurrentWindow())}
        />
      )}
      {needsAccess && bridge && <Access {...controls} diagnostics={false} />}
      {needsRule && bridge && (
        <>
          <Notice icon="shield" tone="problem">
            Check the Khushu rule in Do Not Disturb settings.
          </Notice>
          <Action
            title="Open settings"
            disabled={busy}
            press={() => void run(() => bridge.openSettings(false))}
          />
        </>
      )}
      {(failed || (problem && !blocked)) && (
        <>
          <Notice icon="shield" tone="problem">
            {problem} {translations[lang].recovery}
          </Notice>
          <Action
            title="Check again"
            disabled={busy}
            press={controls.refresh}
          />
        </>
      )}
      {!bridge && (
        <View
          style={[
            styles.row,
            { alignItems: "flex-start", paddingHorizontal: 4 },
          ]}
        >
          <Icon name="quiet" color={c.muted} size={20} />
          <View style={{ flex: 1 }}>
            <Copy color={c.muted} size={14}>
              {translations[lang].previewInfo}
            </Copy>
          </View>
        </View>
      )}
      <View
        style={[styles.row, { alignItems: "flex-start", paddingHorizontal: 4 }]}
      >
        <Icon name="alarm" size={20} color={c.muted} />
        <View style={{ flex: 1 }}>
          <Copy color={c.muted} size={14}>
            {s?.exceptions && s.state !== "none"
              ? translations.en.exceptions
              : "Alarms stay on by default. Android may still allow some calls."}
          </Copy>
        </View>
      </View>
      {durations === current && (
        <PrayerDurations now={now} close={() => setDurations(undefined)} />
      )}
      {choosing === current && (
        <PrayerSelection
          city={current}
          enabled={enabled}
          busy={busy}
          close={() => choose(undefined)}
          saved={(selection) => {
            choose(undefined);
            warn("");
            if (enabled) prepare(selection);
          }}
        />
      )}
      {menuOpen && period && (
        <Sheet
          title={paused ? "Resume silence?" : "Pause silence"}
          close={() => setMenu(undefined)}
        >
          {paused ? (
            <>
              <Copy>
                If a quiet period is already underway, your phone may go silent
                immediately.
              </Copy>
              <Action
                title="Resume now"
                disabled={busy}
                press={() => changePause("resume")}
              />
            </>
          ) : (
            <>
              {(["skip", "tomorrow"] as const).map((mode) => {
                if (mode === "tomorrow" && day !== today) return null;
                return (
                  <Pressable
                    key={mode}
                    accessibilityRole="button"
                    disabled={busy}
                    onPress={() => changePause(mode)}
                    style={[
                      styles.row,
                      {
                        borderRadius: 18,
                        backgroundColor: c.tint,
                        padding: 16,
                        minHeight: 74,
                      },
                    ]}
                  >
                    <Icon
                      name={mode === "skip" ? "skip" : "fajr"}
                      color={c.accent}
                      size={22}
                    />
                    <View style={{ flex: 1, gap: 4 }}>
                      <Copy bold>
                        {mode === "skip"
                          ? "Skip silence for " + names(period.ids)
                          : "Pause until tomorrow"}
                      </Copy>
                      <Copy size={14} color={c.muted}>
                        {mode === "skip"
                          ? periodTime
                          : "No more quiet periods today"}
                      </Copy>
                    </View>
                    <Icon name="right" color={c.accent} size={18} />
                  </Pressable>
                );
              })}
              <Copy size={14} color={c.muted}>
                Silence resumes automatically. Your Jamaat times stay the same.
              </Copy>
            </>
          )}
        </Sheet>
      )}
      {review && (
        <Sheet title="Daily silence" close={() => show(undefined)}>
          <View style={styles.row}>
            <Icon name="pin" size={19} color={c.accent} />
            <Copy bold>{current}</Copy>
          </View>
          {(!enabled || changed) &&
            review.windows[0] &&
            review.windows[0].start <= review.now && (
              <Notice icon="quiet" title="Quiet period in progress">
                Turning on silence now may quiet your phone immediately.
              </Notice>
            )}
          {review.windows.length === 0 && <Copy>No upcoming periods.</Copy>}
          {visible.map((w, i) => {
            const date = dateAt(w.start, current);
            const previous = visible[i - 1];
            const startDay =
              !previous || date !== dateAt(previous.start, current);
            const endDate = dateAt(w.end, current);
            return (
              <View key={w.start} style={{ gap: 10 }}>
                {startDay && (
                  <Copy bold color={c.muted} size={14}>
                    {dateLabel(date, "en")}
                  </Copy>
                )}
                <View
                  style={[
                    styles.row,
                    {
                      justifyContent: "space-between",
                      flexWrap: "wrap",
                      gap: 5,
                      borderBottomWidth: 1,
                      borderColor: c.line,
                      paddingBottom: 12,
                    },
                  ]}
                >
                  <Copy bold>{names(w.ids)}</Copy>
                  <Copy size={15}>
                    {preview(w.start)} –{" "}
                    {date === endDate ? "" : dateLabel(endDate, "en") + " · "}
                    {preview(w.end)}
                  </Copy>
                </View>
              </View>
            );
          })}
          {(expanded || visible.length < review.windows.length) && (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded }}
              style={[styles.row, styles.tap]}
              onPress={() => expand(!expanded)}
            >
              <Copy bold color={c.accent}>
                {expanded ? "Show less" : "Show more days"}
              </Copy>
              <Icon name={expanded ? "up" : "down"} color={c.accent} />
            </Pressable>
          )}
          <Copy size={14} color={c.muted}>
            Repeats daily. Overlapping quiet periods are combined.
          </Copy>
          {bridge &&
            (!enabled || changed) &&
            (blocked ? (
              <Notice icon="shield">Check phone access in Silence.</Notice>
            ) : paused ? (
              <Copy>Resume silence before applying new times.</Copy>
            ) : !canPublish ? (
              <Copy>Finish the current session before applying changes.</Copy>
            ) : (
              <>
                <Copy size={14} color={c.muted}>
                  {s?.exceptions && s.state !== "none"
                    ? translations.en.exceptions
                    : translations.en.calls}
                </Copy>
                <Action
                  title={enabled ? "Apply changes" : "Turn on daily silence"}
                  disabled={!review.windows.length || review.source !== source}
                  press={apply}
                />
              </>
            ))}
          {(!bridge || (enabled && !changed)) && (
            <Action title="Close" press={() => show(undefined)} />
          )}
        </Sheet>
      )}
    </>
  );
}
