import { downloadBlob, today } from "../../shared/utils/download";
import { buildCvSections, sectionsToText } from "../cv/utils/cvSections";
import { VOCABULARY } from "../cv/utils/skillVocabulary";
import { findTerms } from "../cv/cvService";
import { fetchGroups, testConnection } from "./utils/apify";
import { cvPositions, effectivePositions } from "./utils/positions";
import { buildSearchPlan, planStats, resolveSiteTarget } from "./utils/searchPlan";
import { processJobs } from "./utils/processJobs";
import { buildWorkbook } from "./utils/excel";
import { idsFromWorkbooks } from "./utils/seenStore";

export const getCvPositions = (cvOrText) => cvPositions(cvOrText);

export const testApifyConnection = (token) => testConnection(token);

/** Derives ranking skills and title keywords directly from a CV's structured sections and text. */
export function extractProfileFromCv(cv) {
  if (!cv) return { skills: {}, titleBoost: {} };
  const sections = buildCvSections(cv);
  const fullText = [cv.text || "", sectionsToText(sections)].join("\n");

  const skillKeys = new Set();
  for (const group of sections.skills?.groups || []) {
    for (const item of group.items || []) {
      const clean = String(item || "").trim().toLowerCase();
      if (clean) skillKeys.add(clean);
    }
  }
  for (const term of findTerms(fullText, VOCABULARY)) {
    skillKeys.add(term.toLowerCase());
  }

  const titleKeys = new Set();
  if (sections.personal?.title) titleKeys.add(sections.personal.title.trim().toLowerCase());
  for (const exp of sections.experience || []) {
    if (exp?.jobTitle) titleKeys.add(exp.jobTitle.trim().toLowerCase());
  }
  for (const pos of cvPositions(cv)) {
    titleKeys.add(pos.trim().toLowerCase());
  }

  return {
    skills: Object.fromEntries([...skillKeys].filter(Boolean).map((k) => [k, 3])),
    titleBoost: Object.fromEntries([...titleKeys].filter(Boolean).map((k) => [k, 4])),
  };
}

export function getSearchPlan(search, cvOrText) {
  const positions = effectivePositions(search, cvOrText);
  const groups = buildSearchPlan(search, positions);
  const target = resolveSiteTarget(search);
  return { positions, groups, target, ...planStats(groups) };
}

export async function executeSearch({ token, search, cv, cvText, windowKey, seen, includeSeen, profile, onLog, onStep }) {
  const cleanToken = (token || "").trim();
  if (!cleanToken) throw new Error("Paste your Apify token first.");

  const { groups, target } = getSearchPlan(search, cv || cvText);
  const runCount = Object.keys(groups).length;
  if (!runCount) throw new Error("Choose at least one position and one site or country first.");

  onLog(`Fetching ${runCount} runs (${windowKey} window)...`);
  const raw = {};
  let totalCost = 0;
  let hasCost = false;
  let totalRawItems = 0;

  await fetchGroups(
    groups,
    windowKey,
    cleanToken,
    ({ name, items, note, costUsd, elapsedMs }) => {
      raw[name] = items;
      totalRawItems += items.length;
      if (typeof costUsd === "number") {
        totalCost += costUsd;
        hasCost = true;
      }
      const sec = elapsedMs ? ` (${(elapsedMs / 1000).toFixed(1)}s)` : "";
      onLog(`${name}: ${items.length} items, ${note}${sec}`);
    },
    onStep
  );

  if (hasCost) {
    onLog(`Total Apify: ${totalRawItems} raw items across ${runCount} runs, total cost $${totalCost.toFixed(totalCost > 0 && totalCost < 0.01 ? 4 : 3)}`);
  }

  const results = processJobs(raw, new Set(seen), includeSeen, profile, target);
  onLog(`Processed: Onsite ${results.home.length}, remote ${results.remote.length}, visa ${results.visa.length}`);
  return { raw, results };
}

export function processRawJobs({ raw, seen, includeSeen, profile, search, home }) {
  const target = search ? resolveSiteTarget(search) : home;
  return processJobs(raw, new Set(seen), includeSeen, profile, target);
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
