import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { createIdbStorage } from "../../shared/utils/idbStorage";
import { DEFAULT_SEARCH } from "./config/search";
import { REGIONS } from "./config/regions";
import {
  executeSearch,
  exportRawJson,
  exportResultsExcel,
  extractProfileFromCv,
  extractSeenIdsFromWorkbooks,
  processRawJobs,
  readRawJsonFiles,
} from "./searchService";
import { getRegionCountries } from "./utils/searchPlan";

const NEW_SKILL_WEIGHT = 3;
const EMPTY_PROFILE = { skills: {}, titleBoost: {}, softNeg: [], hardNeg: [], maxYears: 3 };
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
        profile: EMPTY_PROFILE,
        profileSeeded: false,

        // Transient run state
        busy: false,
        log: [],
        runSteps: [],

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
        removePosition: (p) =>
          patchSearch((s) => ({
            positions: s.positions.filter((x) => x.toLowerCase() !== p.toLowerCase()),
          })),
        toggleCvOff: (p) => patchSearch((s) => ({ cvOff: toggle(s.cvOff, p) })),

        setSiteScope: (siteScope) => patchSearch(() => ({ siteScope })),
        toggleRegion: (r) => patchSearch((s) => ({ regions: toggle(s.regions || [], r) })),
        setRegions: (regions) => patchSearch(() => ({ regions })),
        toggleRegionCountry: (regionId, country) =>
          patchSearch((s) => {
            const region = REGIONS.find((r) => r.id === regionId);
            if (!region) return {};
            const { available, active } = getRegionCountries(region, s);
            const next = active.includes(country)
              ? active.filter((c) => c !== country)
              : available.filter((c) => active.includes(c) || c === country);
            return { regionCountries: { ...(s.regionCountries || {}), [regionId]: next } };
          }),
        setRegionAllCountries: (regionId, on) =>
          patchSearch((s) => {
            const region = REGIONS.find((r) => r.id === regionId);
            if (!region) return {};
            const { available } = getRegionCountries(region, s);
            return { regionCountries: { ...(s.regionCountries || {}), [regionId]: on ? available : [] } };
          }),
        addRegionCountry: (regionId, country) =>
          patchSearch((s) => {
            const clean = String(country || "").trim();
            const region = REGIONS.find((r) => r.id === regionId);
            if (!clean || !region) return {};
            const { available, active, custom } = getRegionCountries(region, s);
            const existing = available.find((c) => c.toLowerCase() === clean.toLowerCase());
            if (existing) {
              if (active.includes(existing)) return {};
              return { regionCountries: { ...(s.regionCountries || {}), [regionId]: [...active, existing] } };
            }
            return {
              customRegionCountries: { ...(s.customRegionCountries || {}), [regionId]: [...custom, clean] },
              regionCountries: { ...(s.regionCountries || {}), [regionId]: [...active, clean] },
            };
          }),
        removeCustomRegionCountry: (regionId, country) =>
          patchSearch((s) => {
            const region = REGIONS.find((r) => r.id === regionId);
            if (!region) return {};
            const { active, custom } = getRegionCountries(region, s);
            return {
              customRegionCountries: {
                ...(s.customRegionCountries || {}),
                [regionId]: custom.filter((c) => c !== country),
              },
              regionCountries: {
                ...(s.regionCountries || {}),
                [regionId]: active.filter((c) => c !== country),
              },
            };
          }),
        setHome: (patch) => patchSearch((s) => ({ home: { ...s.home, ...patch } })),
        setVisa: (patch) => patchSearch((s) => ({ visa: { ...s.visa, ...patch } })),

        addSeen: (ids) => set((s) => ({ seen: [...new Set([...s.seen, ...ids])] })),
        clearSeen: () => set({ seen: [] }),
        updateProfile: (patch) => set((s) => ({ profile: { ...s.profile, ...patch } })),
        resetProfile: (cv) => {
          const fromCv = cv ? extractProfileFromCv(cv) : { skills: {}, titleBoost: {} };
          set({
            profile: { ...EMPTY_PROFILE, ...fromCv },
            profileSeeded: Boolean(cv),
          });
        },
        populateFromCv: (cv, { replace = false } = {}) => {
          if (!cv) return;
          const { skills, titleBoost } = extractProfileFromCv(cv);
          set((s) => ({
            profileSeeded: true,
            profile: {
              ...s.profile,
              skills: replace ? skills : { ...skills, ...s.profile.skills },
              titleBoost: replace ? titleBoost : { ...titleBoost, ...s.profile.titleBoost },
            },
          }));
        },
        mergeSkills: (newSkills) =>
          set((s) => {
            const added = Object.fromEntries(
              newSkills.filter((k) => !(k in s.profile.skills)).map((k) => [k, NEW_SKILL_WEIGHT])
            );
            return Object.keys(added).length ? { profile: { ...s.profile, skills: { ...s.profile.skills, ...added } } } : s;
          }),

        fetchAndProcess: async (cvOrText) => {
          const { token, search, windowKey, seen, includeSeen, profile } = get();
          const upsertStep = (step) =>
            set((s) => {
              const i = s.runSteps.findIndex((x) => x.name === step.name);
              const next = [...s.runSteps];
              if (i >= 0) next[i] = { ...next[i], ...step };
              else next.push(step);
              return { runSteps: next };
            });

          set({ busy: true, log: [], runSteps: [] });
          try {
            const cv = cvOrText && typeof cvOrText === "object" ? cvOrText : null;
            const cvText = cv ? cv.text : cvOrText;
            const { raw, results } = await executeSearch({
              token,
              search,
              cv,
              cvText,
              windowKey,
              seen,
              includeSeen,
              profile,
              onLog: appendLog,
              onStep: upsertStep,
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
          const results = processRawJobs({ raw, seen, includeSeen, profile, search });
          set((s) => ({
            results,
            runSteps: [],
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
      version: 3,
      migrate: (s, v) => {
        if (v >= 3) return s;
        const { egypt, ...rest } = s?.search || {};
        return {
          ...s,
          profileSeeded: false,
          profile: EMPTY_PROFILE,
          search: {
            ...DEFAULT_SEARCH,
            ...rest,
            home: { ...DEFAULT_SEARCH.home, ...egypt, ...rest?.home },
          },
        };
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
        profileSeeded: s.profileSeeded,
      }),
    }
  )
);
