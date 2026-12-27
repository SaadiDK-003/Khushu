import { Notice } from "./Notice";
import { useEffect, useState } from "react";
import { AppState, Linking, Platform, View } from "react-native";
import { silence } from "../../modules/prayer-silence";
import { batteryWarning, readRestriction } from "../domain/battery";
import { Action, Copy, styles, useUI } from "./presentation";
import { Divider, SettingRow } from "./SettingRow";

function useRestriction() {
  const [restricted, set] = useState<boolean | null>(null);
  useEffect(() => {
    if (!silence) return;
    let generation = 0;
    async function refresh() {
      const current = ++generation;
      const result = await readRestriction(silence);
      if (current === generation) set(result);
    }
    void refresh();
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") void refresh();
    });
    return () => {
      generation++;
      sub.remove();
    };
  }, []);
  return restricted;
}

function BatteryAdvice({ restricted }: { restricted: boolean }) {
  const [failed, fail] = useState(false);
  return (
    <View style={{ gap: 10 }}>
      {restricted ? (
        <Notice icon="battery" title="Background activity restricted">
          Android may prevent silence from starting or ending when Khushu is
          closed.
        </Notice>
      ) : (
        <Notice icon="battery" tone="info">
          If a prayer was missed, check that Khushu can run in the background.
        </Notice>
      )}
      <Copy size={15}>
        In Khushu’s app info, open Battery and allow background activity. The
        wording varies by phone.
      </Copy>
      {silence && !failed && (
        <Action
          title="Open app info"
          arrow
          press={() => void Linking.openSettings().catch(() => fail(true))}
        />
      )}
      {failed && (
        <Notice icon="settings">
          Open Settings → Apps → Khushu → Battery on your phone.
        </Notice>
      )}
    </View>
  );
}

export function BatteryWarning({ enabled }: { enabled: boolean }) {
  const { lang } = useUI();
  return enabled && lang === "en" && silence ? (
    <RestrictionNotice enabled={enabled} />
  ) : null;
}

function RestrictionNotice({ enabled }: { enabled: boolean }) {
  const { colors: c } = useUI();
  const restricted = useRestriction();
  if (!batteryWarning(enabled, restricted)) return null;
  return (
    <View
      style={[
        styles.panel,
        { backgroundColor: c.surface, borderColor: c.line, gap: 10 },
      ]}
    >
      <BatteryAdvice restricted />
    </View>
  );
}

export function BatteryHelp() {
  const { lang } = useUI();
  const [expanded, toggle] = useState(false);

  if (Platform.OS !== "android" || lang !== "en") return null;
  return (
    <>
      <SettingRow
        icon="battery"
        title="Battery & background activity"
        expanded={expanded}
        press={() => toggle(!expanded)}
      />
      {expanded && (
        <View style={{ paddingBottom: 16 }}>
          <BatteryDetails />
        </View>
      )}
      <Divider />
    </>
  );
}

function BatteryDetails() {
  const restricted = useRestriction();
  return <BatteryAdvice restricted={restricted === true} />;
}
