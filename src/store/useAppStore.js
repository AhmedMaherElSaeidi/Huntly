import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { del, get, set as idbSet } from "idb-keyval";
import { DEFAULT_PROFILE } from "../config/profile";
import { DEFAULT_SEARCH } from "../config/search";

// IndexedDB instead of localStorage: raw job results can be several MB.
const idb = { getItem: async (n) => (await get(n)) ?? null, setItem: (n, v) => idbSet(n, v), removeItem: (n) => del(n) };
const toggle = (list, x) => (list.includes(x) ? list.filter((i) => i !== x) : [...list, x]);

export const useAppStore = create(
  persist(
    (set) => {
      const search = (fn) => set((s) => ({ search: { ...s.search, ...fn(s.search) } }));
      return {
        theme: "system", // "system" | "light" | "dark"
        token: "", rememberToken: false,
        windowKey: "week", includeSeen: false,
        search: DEFAULT_SEARCH,
        seen: [], raw: {}, results: null,
        cv: null, // { name, text }
        profile: DEFAULT_PROFILE,

        setTheme: (theme) => { try { localStorage.setItem("jh-theme", theme); } catch { /* ignore */ } set({ theme }); },
        setToken: (token) => set({ token }),
        setRememberToken: (rememberToken) => set({ rememberToken }),
        setWindowKey: (windowKey) => set({ windowKey }),
        setIncludeSeen: (includeSeen) => set({ includeSeen }),

        setPositionSource: (positionSource) => search(() => ({ positionSource })),
        togglePosition: (p) => search((s) => ({ positions: toggle(s.positions, p) })),
        addPosition: (p) => search((s) => ({ positions: s.positions.some((x) => x.toLowerCase() === p.toLowerCase()) ? s.positions : [...s.positions, p] })),
        toggleCvOff: (p) => search((s) => ({ cvOff: toggle(s.cvOff, p) })),
        setHome: (patch) => search((s) => ({ home: { ...s.home, ...patch } })),
        setVisa: (patch) => search((s) => ({ visa: { ...s.visa, ...patch } })),
        toggleCountry: (c) => search((s) => ({ visa: { ...s.visa, countries: toggle(s.visa.countries, c) } })),
        setCountries: (list, on) => search((s) => ({ visa: { ...s.visa, countries: on ? [...new Set([...s.visa.countries, ...list])] : s.visa.countries.filter((c) => !list.includes(c)) } })),

        addSeen: (ids) => set((s) => ({ seen: [...new Set([...s.seen, ...ids])] })),
        clearSeen: () => set({ seen: [] }),
        setRaw: (raw) => set({ raw }),
        setResults: (results) => set({ results }),
        setCv: (cv) => set({ cv }),
        updateProfile: (patch) => set((s) => ({ profile: { ...s.profile, ...patch } })),
        resetProfile: () => set({ profile: DEFAULT_PROFILE }),
      };
    },
    {
      name: "huntly", // storage key, kept so saved data survives the rename to Huntly
      version: 2,
      // v1 stored the home country as "egypt"; old results use older list names.
      migrate: (s, v) => {
        if (v >= 2) return s;
        const { egypt, ...rest } = s.search || {};
        return { ...s, results: null, search: { ...DEFAULT_SEARCH, ...rest, home: { ...DEFAULT_SEARCH.home, ...egypt } } };
      },
      storage: createJSONStorage(() => idb),
      // The token is saved only if the person opted in.
      partialize: (s) => ({
        theme: s.theme, rememberToken: s.rememberToken, token: s.rememberToken ? s.token : "", windowKey: s.windowKey,
        includeSeen: s.includeSeen, search: s.search, seen: s.seen, raw: s.raw, results: s.results, cv: s.cv, profile: s.profile
      }),
    }
  )
);
