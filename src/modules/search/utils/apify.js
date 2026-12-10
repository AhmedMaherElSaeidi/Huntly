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

/** Verifies an Apify API token against /users/me without running an actor. */
export async function testConnection(token) {
  const clean = (token || "").trim();
  if (!clean) throw new Error("Paste your Apify token first.");
  try {
    const { data } = await api(clean, "/users/me");
    return { username: data?.username || "", email: data?.email || "" };
  } catch (e) {
    if (/^Apify 401\b/.test(e.message)) {
      throw new Error("Invalid or expired Apify token (401).");
    }
    throw e;
  }
}

async function runGroup(name, { urls, limit }, windowKey, token, onProgress) {
  const input = {
    urls: urls.map((u) => u.replace("{TPR}", WINDOWS[windowKey])),
    limitPerSource: limit, scrapeCompany: false, autoConvertToAiSearch: false,
  };
  const startedAt = Date.now();
  onProgress?.({ name, urlsCount: urls.length, status: "STARTING", costUsd: null, itemsCount: null, elapsedMs: 0, done: false });
  try {
    let { data: run } = await api(token, `/acts/${ACTOR}/runs`, { method: "POST", body: JSON.stringify(input) });
    const costOf = (r) => (typeof r?.usageTotalUsd === "number" ? r.usageTotalUsd : null);
    onProgress?.({ name, urlsCount: urls.length, status: run.status, costUsd: costOf(run), itemsCount: null, elapsedMs: Date.now() - startedAt, done: false });
    const deadline = Date.now() + 900_000;
    while (!TERMINAL.includes(run.status) && Date.now() < deadline) {
      await sleep(5000);
      ({ data: run } = await api(token, `/actor-runs/${run.id}`));
      onProgress?.({ name, urlsCount: urls.length, status: run.status, costUsd: costOf(run), itemsCount: null, elapsedMs: Date.now() - startedAt, done: false });
    }
    const items = await api(token, `/datasets/${run.defaultDatasetId}/items?clean=true&fields=${FIELDS.join(",")}`);
    const costUsd = costOf(run);
    const elapsedMs = Date.now() - startedAt;
    let note = run.status;
    if (costUsd !== null) note += `, cost $${costUsd.toFixed(costUsd > 0 && costUsd < 0.01 ? 4 : 3)}`;
    if (run.status !== "SUCCEEDED") note += " (partial results kept - check your Apify usage limit)";
    onProgress?.({ name, urlsCount: urls.length, status: run.status, costUsd, itemsCount: items.length, elapsedMs, done: true });
    return { name, items, note, status: run.status, costUsd, itemsCount: items.length, elapsedMs };
  } catch (e) {
    const elapsedMs = Date.now() - startedAt;
    onProgress?.({ name, urlsCount: urls.length, status: "ERROR", costUsd: null, itemsCount: 0, elapsedMs, error: e.message, done: true });
    return { name, items: [], note: `ERROR ${e.message}`, status: "ERROR", costUsd: null, itemsCount: 0, elapsedMs };
  }
}

/** Runs groups with a small worker pool; calls onGroup and optional onProgress as runs progress/finish. */
export async function fetchGroups(groups, windowKey, token, onGroup, onProgress) {
  const queue = Object.entries(groups);
  for (const [name, g] of queue) {
    onProgress?.({ name, urlsCount: g.urls.length, status: "QUEUED", costUsd: null, itemsCount: null, elapsedMs: 0, done: false });
  }
  const worker = async () => {
    while (queue.length) {
      const [name, g] = queue.shift();
      onGroup(await runGroup(name, g, windowKey, token, onProgress));
    }
  };
  await Promise.all(Array.from({ length: Math.min(MAX_PARALLEL_RUNS, Object.keys(groups).length) }, worker));
}
