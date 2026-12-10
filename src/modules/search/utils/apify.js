import { ACTOR, FIELDS, MAX_PARALLEL_RUNS, WINDOWS } from "../config/settings";

const API = "https://api.apify.com/v2";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TERMINAL = ["SUCCEEDED", "FAILED", "ABORTED", "TIMED-OUT"];

async function api(token, path, options = {}) {
  const res = await fetch(API + path, {
    ...options,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  });
  if (!res.ok) throw new Error(`Apify ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.json();
}

async function runGroup(name, { urls, limit }, windowKey, token) {
  const input = {
    urls: urls.map((u) => u.replace("{TPR}", WINDOWS[windowKey])),
    limitPerSource: limit, scrapeCompany: false, autoConvertToAiSearch: false,
  };
  try {
    let { data: run } = await api(token, `/acts/${ACTOR}/runs`, { method: "POST", body: JSON.stringify(input) });
    const deadline = Date.now() + 900_000;
    while (!TERMINAL.includes(run.status) && Date.now() < deadline) {
      await sleep(5000);
      ({ data: run } = await api(token, `/actor-runs/${run.id}`));
    }
    const items = await api(token, `/datasets/${run.defaultDatasetId}/items?clean=true&fields=${FIELDS.join(",")}`);
    let note = run.status;
    if (typeof run.usageTotalUsd === "number") note += `, cost $${run.usageTotalUsd.toFixed(3)}`;
    if (run.status !== "SUCCEEDED") note += " (partial results kept - check your Apify usage limit)";
    return { name, items, note };
  } catch (e) {
    return { name, items: [], note: `ERROR ${e.message}` };
  }
}

/** Runs groups with a small worker pool; calls onGroup({name, items, note}) as each finishes. */
export async function fetchGroups(groups, windowKey, token, onGroup) {
  const queue = Object.entries(groups);
  const worker = async () => {
    while (queue.length) { const [name, g] = queue.shift(); onGroup(await runGroup(name, g, windowKey, token)); }
  };
  await Promise.all(Array.from({ length: Math.min(MAX_PARALLEL_RUNS, Object.keys(groups).length) }, worker));
}
