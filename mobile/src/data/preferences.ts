import {
  importRegularTimes,
  validateTimetable,
  type Preferences,
  type Timetable,
} from "../domain/backup";
import { validExclusions, hasRecurringPrayer } from "../domain/selection";
import { canSuggest, reviewKarachi } from "../domain/karachi";
import { validSpecial, type Special } from "../domain/special";
import { initialDuration, withDuration, type Plans } from "../domain/daily";
import Storage from "expo-sqlite/kv-store";
import { create } from "zustand";
import {
  dateAt,
  methods,
  places,
  preset,
  prayers,
  validPlan,
  type City,
  type Plan,
  type PrayerId,
  type Settings,
} from "../domain/prayers";

const key = "khushu.prayers.v1";
function load(): Preferences {
  const raw = Storage.getItemSync(key);
  if (!raw) return { settings: preset("Karachi"), plans: {} };
  const result = JSON.parse(raw) as Preferences;
  const { city, method, hanafi } = result.settings;
  if (
    !Object.hasOwn(places, city) ||
    !Object.hasOwn(methods, method) ||
    typeof hanafi !== "boolean"
  )
    throw Error("Invalid settings");
  for (const [place, ids] of Object.entries(result.excluded ?? {})) {
    if (!Object.hasOwn(places, place) || !validExclusions(ids))
      throw Error("Invalid prayer selection");
  }
  for (const [place, duration] of Object.entries(result.durations ?? {})) {
    if (
      !Object.hasOwn(places, place) ||
      !Number.isInteger(duration) ||
      duration < 1 ||
      duration > 120
    )
      throw Error("Invalid duration");
  }
  for (const [place, rows] of Object.entries(result.plans)) {
    if (!Object.hasOwn(places, place) || !rows) throw Error("Unknown city");
    for (const [id, plan] of Object.entries(rows))
      if (!prayers.includes(id as PrayerId) || !validPlan(plan))
        throw Error("Invalid plan");
  }
  for (const [place, special] of Object.entries(result.special ?? {})) {
    if (!Object.hasOwn(places, place) || !validSpecial(special))
      throw Error("Invalid special schedule");
  }
  return result;
}

type Store = {
  data: Preferences | null;
  read: () => void;
  restore: (
    expected: Preferences,
    next: Timetable,
    mode: "times" | "full",
  ) => Preferences;
  undoRestore: (expected: Preferences, previous: Preferences) => void;
  saveSpecial: (city: City, special: Special) => void;
  saveSettings: (settings: Settings) => void;
  deferReview: (city: City, today: string) => void;
  saveSelection: (city: City, excluded: PrayerId[]) => void;
  saveDuration: (duration: number) => void;
  saveKarachi: (draft: Plans, date: string) => void;
  savePlan: (id: PrayerId, plan?: Plan) => void;
};
export const usePreferences = create<Store>((set, get) => {
  function read() {
    try {
      set({ data: load() });
    } catch {
      set({ data: null });
    }
  }
  function save(data: Preferences) {
    const raw = JSON.stringify(data);
    Storage.setItemSync(key, raw);
    if (Storage.getItemSync(key) !== raw)
      throw Error("Could not verify preferences");
    set({ data });
  }
  return {
    data: null,
    read,
    restore(expected, next, mode) {
      if (get().data !== expected) throw Error("Timetable changed");
      const result =
        mode === "times" ? importRegularTimes(expected, next) : next;
      if (mode === "full") validateTimetable(next);
      save(result);
      return result;
    },
    undoRestore(expected, previous) {
      if (get().data !== expected) throw Error("Timetable changed");
      save(previous);
    },
    saveSpecial(city, special) {
      const data = get().data;
      if (!data || city !== data.settings.city || !validSpecial(special))
        throw Error("Invalid special schedule");
      save({ ...data, special: { ...data.special, [city]: special } });
    },
    saveSettings(settings) {
      const data = get().data;
      if (!data) throw Error("Storage unavailable");
      save({ ...data, settings });
    },
    deferReview(city, today) {
      const data = get().data;
      if (
        !data ||
        city !== data.settings.city ||
        dateAt(Date.now(), city) !== today
      )
        throw Error("Check city date");
      save({ ...data, deferredOn: { ...data.deferredOn, [city]: today } });
    },
    saveSelection(city, excluded) {
      const data = get().data;
      if (!data || data.settings.city !== city || !validExclusions(excluded))
        throw Error("Invalid selection");
      const valid = hasRecurringPrayer(
        data.plans[city] ?? {},
        data.special?.[city],
        excluded,
      );
      if (!valid) throw Error("Choose a recurring prayer");
      save({ ...data, excluded: { ...data.excluded, [city]: excluded } });
    },
    saveDuration(duration) {
      const data = get().data;
      if (!data) throw Error("Storage unavailable");
      const city = data.settings.city;
      const rows = withDuration(data.plans[city] ?? {}, duration);
      save({
        ...data,
        durations: { ...data.durations, [city]: duration },
        plans: { ...data.plans, [city]: rows },
      });
    },
    saveKarachi(draft, date) {
      const data = get().data;
      if (
        !data ||
        !canSuggest(
          data.settings.city,
          data.plans.Karachi,
          data.special?.Karachi,
        ) ||
        dateAt(Date.now(), "Karachi") !== date ||
        reviewKarachi(data.settings, date, draft).some((item) => item.issue)
      )
        throw Error("Check Karachi timetable");
      save({ ...data, plans: { ...data.plans, Karachi: draft } });
    },
    savePlan(id, plan) {
      const data = get().data;
      if (!data || (plan && !validPlan(plan))) throw Error("Invalid edit");
      const city = data.settings.city;
      const rows = { ...data.plans[city] };
      if (plan)
        rows[id] = plan.useDefault
          ? { ...plan, duration: data.durations?.[city] ?? initialDuration }
          : plan;
      else delete rows[id];
      save({ ...data, plans: { ...data.plans, [city]: rows } });
    },
  };
});
usePreferences.getState().read();
