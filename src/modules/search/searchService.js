import { downloadBlob, today } from "../../shared/utils/download";
import { fetchGroups, testConnection } from "./utils/apify";
import { cvPositions, effectivePositions } from "./utils/positions";
import { buildSearchPlan, planStats } from "./utils/searchPlan";
import { processJobs } from "./utils/processJobs";
import { buildWorkbook } from "./utils/excel";
import { idsFromWorkbooks } from "./utils/seenStore";

export const getCvPositions = (cvText) => cvPositions(cvText);

export const testApifyConnection = (token) => testConnection(token);

export function getSearchPlan(search, cvText) {
  const positions = effectivePositions(search, cvText);
  const groups = buildSearchPlan(search, positions);
  return { positions, groups, ...planStats(groups) };
}

export async function executeSearch({ token, search, cvText, windowKey, seen, includeSeen, profile, onLog }) {
  const cleanToken = (token || "").trim();
  if (!cleanToken) throw new Error("Paste your Apify token first.");

  const { groups } = getSearchPlan(search, cvText);
  const runCount = Object.keys(groups).length;
  if (!runCount) throw new Error("Choose at least one position and one search area first.");

  onLog(`Fetching ${runCount} runs (${windowKey} window)...`);
  const raw = {};
  await fetchGroups(groups, windowKey, cleanToken, ({ name, items, note }) => {
    raw[name] = items;
    onLog(`${name}: ${items.length} items, ${note}`);
  });

  const results = processJobs(raw, new Set(seen), includeSeen, profile, search.home);
  onLog(`Processed: Onsite ${results.home.length}, remote ${results.remote.length}, visa ${results.visa.length}`);
  return { raw, results };
}

export function processRawJobs({ raw, seen, includeSeen, profile, home }) {
  return processJobs(raw, new Set(seen), includeSeen, profile, home);
}

export async function readRawJsonFiles(files, currentRaw, onLog) {
  const data = { ...currentRaw };
  for (const f of files) {
    try {
      data[f.name.replace(/\.json$/i, "")] = JSON.parse(await f.text());
      onLog(`Loaded ${f.name}`);
    } catch {
      onLog(`Could not read ${f.name}`);
    }
  }
  return data;
}

export async function extractSeenIdsFromWorkbooks(files) {
  return [...(await idsFromWorkbooks(files))];
}

export async function exportResultsExcel(results) {
  if (!results) return;
  downloadBlob(await buildWorkbook(results), `jobs_${today()}.xlsx`);
}

export function exportRawJson(raw) {
  Object.entries(raw || {}).forEach(([name, items]) => {
    downloadBlob(new Blob([JSON.stringify(items)], { type: "application/json" }), `${name}.json`);
  });
}
