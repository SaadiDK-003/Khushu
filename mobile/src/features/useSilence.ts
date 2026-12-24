import { useState, useCallback, useEffect } from "react";
import { AppState } from "react-native";
import { silence, type Status } from "../../modules/prayer-silence";

export function useSilence() {
  const [status, update] = useState<Status>();
  const [busy, waiting] = useState(false);
  const [failed, fail] = useState(false);
  const run = useCallback(async (task: () => Promise<Status | void>) => {
    waiting(true);
    try {
      const result = await task();
      if (result) update(result);
      fail(false);
    } catch {
      update(undefined);
      fail(true);
    } finally {
      waiting(false);
    }
  }, []);
  const refresh = useCallback(() => {
    const bridge = silence;
    if (bridge) void run(() => bridge.getStatus());
  }, [run]);
  useEffect(() => {
    const updates = silence?.addListener("onStatus", update);
    let mounted = true;
    silence?.getStatus().then(
      (snapshot) => {
        if (mounted) update(snapshot);
      },
      () => {
        if (mounted) fail(true);
      },
    );
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "active") refresh();
    });
    return () => {
      mounted = false;
      updates?.remove();
      sub.remove();
    };
  }, [refresh]);

  return { status, busy, failed, refresh, run };
}
