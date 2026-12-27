import { useState } from "react";
import { Pressable, Switch, View } from "react-native";
import { usePreferences } from "../data/preferences";
import { prayers, type PrayerId, type City } from "../domain/prayers";
import { configuredPrayers, hasRecurringPrayer } from "../domain/selection";
import { Icon } from "./art";
import { Notice } from "./Notice";
import { words } from "./prayerLabels";
import { Action, Copy, styles, useUI } from "./presentation";
import { Sheet } from "./Sheet";

export function PrayerSelection({
  city,
  enabled,
  busy,
  close,
  saved,
}: {
  city: City;
  enabled: boolean;
  busy: boolean;
  close: () => void;
  saved: (excluded: PrayerId[]) => void;
}) {
  const { colors: c } = useUI();
  const data = usePreferences((s) => s.data);
  const save = usePreferences((s) => s.saveSelection);
  const [excluded, set] = useState<PrayerId[]>(
    () => data?.excluded?.[city] ?? [],
  );
  const [failed, fail] = useState(false);
  if (!data || data.settings.city !== city) return null;
  const plans = data.plans[city] ?? {};
  const special = data.special?.[city];
  const ids = configuredPrayers(plans, special);
  const valid = hasRecurringPrayer(plans, special, excluded);
  const changed = ids.some(
    (id) => excluded.includes(id) !== !!data.excluded?.[city]?.includes(id),
  );
  function toggle(id: PrayerId) {
    fail(false);
    set((current) =>
      current.includes(id) ? current.filter((p) => p !== id) : [...current, id],
    );
  }
  return (
    <Sheet title="Choose prayers" close={close} busy={busy}>
      <Copy size={15} color={c.muted}>
        Choose when your phone goes quiet in {city}. Your Jamaat times stay the
        same.
      </Copy>
      <View>
        {ids.map((id, i) => {
          const on = !excluded.includes(id);
          const label =
            id === "dhuhr" && special?.jumuah
              ? plans.dhuhr || special.ramadan?.overrides.dhuhr
                ? "Dhuhr & Jummah"
                : "Jummah"
              : words.en[id];
          return (
            <Pressable
              key={id}
              accessibilityRole="switch"
              accessibilityLabel={label}
              accessibilityState={{ checked: on }}
              onPress={() => toggle(id)}
              style={[
                styles.row,
                {
                  minHeight: 62,
                  paddingVertical: 6,
                  borderTopWidth: i ? 1 : 0,
                  borderColor: c.line,
                },
              ]}
            >
              <View
                style={[styles.round, { backgroundColor: on ? c.tint : c.bg }]}
              >
                <Icon name={id} size={21} color={on ? c.accent : c.muted} />
              </View>
              <View style={{ flex: 1 }}>
                <Copy bold color={on ? c.ink : c.muted}>
                  {label}
                </Copy>
                {!plans[id] && !(id === "dhuhr" && special?.jumuah) && (
                  <Copy size={14} color={c.muted}>
                    Ramadan only
                  </Copy>
                )}
              </View>
              <View
                pointerEvents="none"
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
              >
                <Switch
                  value={on}
                  trackColor={{ true: c.button, false: c.line }}
                  thumbColor={on ? c.buttonText : c.muted}
                />
              </View>
            </Pressable>
          );
        })}
      </View>
      {!valid && (
        <Notice icon="info">
          Select at least one regular prayer or Jummah. To stop all quiet
          periods, turn off Daily silence.
        </Notice>
      )}
      {failed && (
        <Notice tone="problem" icon="issue">
          Couldn’t save your choices. Please try again.
        </Notice>
      )}
      <Action
        title={enabled ? "Save & review" : "Save choices"}
        disabled={!valid || busy || !changed}
        press={() => {
          try {
            const next = prayers.filter((id) => excluded.includes(id));
            save(city, next);
            saved(next);
          } catch {
            fail(true);
          }
        }}
      />
    </Sheet>
  );
}
