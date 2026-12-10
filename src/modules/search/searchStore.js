import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { createIdbStorage } from "../../shared/utils/idbStorage";
import { DEFAULT_PROFILE } from "./config/profile";
import { DEFAULT_SEARCH } from "./config/search";
import {
  executeSearch,
  exportRawJson,
  exportResultsExcel,
  extractSeenIdsFromWorkbooks,
  processRawJobs,
  readRawJsonFiles,
} from "./searchService";

const NEW_SKILL_WEIGHT = 2;
const toggle = (list, x) => (list.includes(x) ? list.filter((i) => i !== x) : [...list, x]);

export const useSearchStore = create(
  persist(
    (set, get) => {
      const patchSearch = (fn) => set((s) => ({ search: { ...s.search, ...fn(s.search) } }));
      const appendLog = (line) => set((s) => ({ log: [...s.log, line] }));

      return {
        token: "",
        rememberToken: false,
        windowKey: "week",
        includeSeen: false,
        search: DEFAULT_SEARCH,
        seen: [],
        raw: {},
        results: null,
        profile: DEFAULT_PROFILE,

        // Transient run state
        busy: false,
        log: [],

        setToken: (token) => set({ token }),
        setRememberToken: (rememberToken) => set({ rememberToken }),
        setWindowKey: (windowKey) => set({ windowKey }),
        setIncludeSeen: (includeSeen) => set({ includeSeen }),

        setPositionSource: (positionSource) => patchSearch(() => ({ positionSource })),
        togglePosition: (p) => patchSearch((s) => ({ positions: toggle(s.positions, p) })),
        addPosition: (p) =>
          patchSearch((s) => ({
            positions: s.positions.some((x) => x.toLowerCase() === p.toLowerCase()) ? s.positions : [...s.positions, p],
          })),
        toggleCvOff: (p) => patchSearch((s) => ({ cvOff: toggle(s.cvOff, p) })),
        setHome: (patch) => patchSearch((s) => ({ home: { ...s.home, ...patch } })),
        setVisa: (patch) => patchSearch((s) => ({ visa: { ...s.visa, ...patch } })),
        toggleCountry: (c) => patchSearch((s) => ({ visa: { ...s.visa, countries: toggle(s.visa.countries, c) } })),
        setCountries: (list, on) =>
          patchSearch((s) => ({
            visa: {
              ...s.visa,
              countries: on
                ? [...new Set([...s.visa.countries, ...list])]
                : s.visa.countries.filter((c) => !list.includes(c)),
            },
          })),

        addSeen: (ids) => set((s) => ({ seen: [...new Set([...s.seen, ...ids])] })),
        clearSeen: () => set({ seen: [] }),
        updateProfile: (patch) => set((s) => ({ profile: { ...s.profile, ...patch } })),
        resetProfile: () => set({ profile: DEFAULT_PROFILE }),
        mergeSkills: (newSkills) =>
          set((s) => {
            const added = Object.fromEntries(
              newSkills.filter((k) => !(k in s.profile.skills)).map((k) => [k, NEW_SKILL_WEIGHT])
            );
            return Object.keys(added).length ? { profile: { ...s.profile, skills: { ...s.profile.skills, ...added } } } : s;
          }),

        fetchAndProcess: async (cvText) => {
          const { token, search, windowKey, seen, includeSeen, profile } = get();
          set({ busy: true, log: [] });
          try {
            const { raw, results } = await executeSearch({
              token,
              search,
              cvText,
              windowKey,
              seen,
              includeSeen,
              profile,
              onLog: appendLog,
            });
            set((s) => ({
              raw,
              results,
              seen: includeSeen ? s.seen : [...new Set([...s.seen, ...results.newIds])],
              busy: false,
            }));
            return true;
          } catch (e) {
            appendLog(e.message || "Search failed.");
            set({ busy: false });
            return false;
          }
        },

        processStored: () => {
          const { raw, seen, includeSeen, profile, search } = get();
          if (!Object.keys(raw).length) {
            appendLog("Load raw JSON files first.");
            return false;
          }
          const results = processRawJobs({ raw, seen, includeSeen, profile, home: search.home });
          set((s) => ({
            results,
            seen: includeSeen ? s.seen : [...new Set([...s.seen, ...results.newIds])],
            log: [...s.log, `Processed: Onsite ${results.home.length}, remote ${results.remote.length}, visa ${results.visa.length}`],
          }));
          return true;
        },

        loadRawFiles: async (files) => {
          const updated = await readRawJsonFiles(files, get().raw, appendLog);
          set({ raw: updated });
        },

        seedFromWorkbooks: async (files) => {
          const before = get().seen.length;
          const ids = await extractSeenIdsFromWorkbooks(files);
          set((s) => {
            const nextSeen = [...new Set([...s.seen, ...ids])];
            return {
              seen: nextSeen,
              log: [...s.log, `Seen postings: ${before} to ${nextSeen.length}`],
            };
          });
        },

        downloadExcel: () => exportResultsExcel(get().results),
        downloadRaw: () => exportRawJson(get().raw),
      };
    },
    {
      name: "huntly-search",
      version: 2,
      migrate: (s, v) => {
        if (v >= 2) return s;
        const { egypt, ...rest } = s?.search || {};
        return { ...s, results: null, search: { ...DEFAULT_SEARCH, ...rest, home: { ...DEFAULT_SEARCH.home, ...egypt } } };
      },
      storage: createJSONStorage(() => createIdbStorage("search")),
      partialize: (s) => ({
        rememberToken: s.rememberToken,
        token: s.rememberToken ? s.token : "",
        windowKey: s.windowKey,
        includeSeen: s.includeSeen,
        search: s.search,
        seen: s.seen,
        raw: s.raw,
        results: s.results,
        profile: s.profile,
      }),
    }
  )
);
