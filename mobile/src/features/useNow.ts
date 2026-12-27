import { useEffect, useState } from "react";
import { AppState } from "react-native";
export function useNow() {
  const [now, set] = useState(Date.now);
  useEffect(() => {
    let id: ReturnType<typeof setTimeout>;
    const sync = () => {
      const ms = Date.now();
      set(ms);
      id = setTimeout(sync, 60000 - (ms % 60000));
    };
    id = setTimeout(sync, 60000 - (Date.now() % 60000));
    const listener = AppState.addEventListener("change", (state) => {
      clearTimeout(id);
      if (state === "active") sync();
    });
    return () => {
      clearTimeout(id);
      listener.remove();
    };
  }, []);
  return now;
}
