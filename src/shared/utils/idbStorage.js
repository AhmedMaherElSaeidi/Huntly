import { del, get, set } from "idb-keyval";

/** IndexedDB JSON storage adapter for Zustand persist, with optional legacy key migration. */
export function createIdbStorage(legacyField) {
  return {
    getItem: async (name) => {
      const existing = await get(name);
      if (existing != null) return existing;
      if (!legacyField) return null;
      const legacyRaw = await get("job-hunter");
      if (!legacyRaw) return null;
      try {
        const parsed = JSON.parse(legacyRaw);
        const state = parsed?.state;
        if (!state) return null;
        if (legacyField === "cv") return state.cv ? JSON.stringify({ state: { cv: state.cv }, version: 0 }) : null;
        if (legacyField === "search") {
          const { cv: _cv, theme: _theme, ...searchState } = state;
          return JSON.stringify({ state: searchState, version: parsed.version ?? 2 });
        }
      } catch {
        return null;
      }
      return null;
    },
    setItem: (name, value) => set(name, value),
    removeItem: (name) => del(name),
  };
}
