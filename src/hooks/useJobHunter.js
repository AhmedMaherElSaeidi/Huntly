import { useCallback, useState } from "react";
import { fetchGroups } from "../lib/apify";
import { effectivePositions } from "../lib/positions";
import { buildSearchPlan } from "../lib/searchPlan";
import { processJobs } from "../lib/processJobs";
import { buildWorkbook } from "../lib/excel";
import { downloadBlob, today } from "../lib/download";
import { idsFromWorkbooks } from "../lib/seenStore";
import { useAppStore } from "../store/useAppStore";

const state = () => useAppStore.getState();

/** Transient run state (log, busy) plus the actions that combine the store with the lib modules. */
export function useJobHunter() {
  const [log, setLog] = useState([]);
  const [busy, setBusy] = useState(false);
  const say = useCallback((line) => setLog((l) => [...l, line]), []);

  const runProcess = useCallback((data) => {
    const s = state();
    const res = processJobs(data, new Set(s.seen), s.includeSeen, s.profile, s.search.home);
    s.setResults(res);
    if (!s.includeSeen) s.addSeen(res.newIds);
    say(`Processed: Onsite ${res.home.length}, remote ${res.remote.length}, visa ${res.visa.length}`);
  }, [say]);

  const fetchAndProcess = async () => {
    const { token, search, cv, windowKey } = state();
    if (!token.trim()) return say("Paste your Apify token first.");
    const plan = buildSearchPlan(search, effectivePositions(search, cv?.text));
    if (!Object.keys(plan).length) return say("Choose at least one position and one search area first.");
    setBusy(true); setLog([]);
    say(`Fetching ${Object.keys(plan).length} runs (${windowKey} window)...`);
    const data = {};
    await fetchGroups(plan, windowKey, token.trim(), ({ name, items, note }) => {
      data[name] = items;
      say(`${name}: ${items.length} items, ${note}`);
    });
    state().setRaw(data);
    runProcess(data);
    setBusy(false);
  };

  const processStored = () => (Object.keys(state().raw).length ? runProcess(state().raw) : say("Load raw JSON files first."));

  const loadRawFiles = async (files) => {
    const data = { ...state().raw };
    for (const f of files) {
      try { data[f.name.replace(/\.json$/i, "")] = JSON.parse(await f.text()); say(`Loaded ${f.name}`); }
      catch { say(`Could not read ${f.name}`); }
    }
    state().setRaw(data);
  };

  const seedFromWorkbooks = async (files) => {
    const before = state().seen.length;
    state().addSeen([...(await idsFromWorkbooks(files))]);
    say(`Seen postings: ${before} to ${state().seen.length}`);
  };

  const downloadExcel = async () => {
    const { results } = state();
    if (results) downloadBlob(await buildWorkbook(results), `jobs_${today()}.xlsx`);
  };
  const downloadRaw = () => Object.entries(state().raw).forEach(([n, items]) =>
    downloadBlob(new Blob([JSON.stringify(items)], { type: "application/json" }), `${n}.json`));

  return { log, busy, fetchAndProcess, processStored, loadRawFiles, seedFromWorkbooks, downloadExcel, downloadRaw };
}
