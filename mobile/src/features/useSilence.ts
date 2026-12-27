import { acceptStatus } from "../domain/session";
import { createContext, useState, useCallback, useEffect } from "react";
import { AppState } from "react-native";
import { silence, type Status } from "../../modules/prayer-silence";

export function useSilence() {
  const [status, update] = useState<Status>();
  const [pending, waiting] = useState(0);
  const busy = pending > 0;
  const [failed, fail] = useState(false);
  const accept = useCallback((result: Status) => {
    update((current) => acceptStatus(current, result));
  }, []);
  const run = useCallback(
    async (task: () => Promise<Status | void>) => {
      waiting((n) => n + 1);
      try {
        const result = await task();
        if (result) accept(result);
        fail(false);
      } catch {
        // Keep recovery controls available if a bridge call fails.
        fail(true);
      } finally {
        waiting((n) => n - 1);
      }
    },
    [accept],
  );
  const refresh = useCallback(() => {
    const bridge = silence;
    if (bridge) void run(() => bridge.getStatus());
  }, [run]);
  useEffect(() => {
    const updates = silence?.addListener("onStatus", accept);
    let mounted = true;
    silence?.getStatus().then(
      (snapshot) => {
        if (mounted) accept(snapshot);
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
  }, [refresh, accept]);

  return { status, busy, failed, refresh, run };
}

// Editors share the dashboard subscription and its verified native snapshots.
type EditorControls = ReturnType<typeof useSilence> & {
  openSilence: () => void;
};
export const SilenceContext = createContext<EditorControls | null>(null);
