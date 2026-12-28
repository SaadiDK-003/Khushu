import { useSyncExternalStore } from "react";
import { AppState } from "react-native";

// Display clock only. A tab reconnecting after being hidden reads the
// current minute immediately, even if its previous timer was paused.
const minute = 60_000;
function snapshot() {
  return Math.floor(Date.now() / minute) * minute;
}

function subscribe(notify: () => void) {
  let timer: ReturnType<typeof setTimeout>;
  function schedule() {
    timer = setTimeout(() => {
      schedule();
      notify();
    }, minute - (Date.now() % minute));
  }
  if (AppState.currentState === "active" || AppState.currentState == null)
    schedule();
  const listener = AppState.addEventListener("change", (state) => {
    clearTimeout(timer);
    if (state === "active") {
      schedule();
      notify();
    }
  });
  return () => {
    clearTimeout(timer);
    listener.remove();
  };
}

export function useNow() {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
