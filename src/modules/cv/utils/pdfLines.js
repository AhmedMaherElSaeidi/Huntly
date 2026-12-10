// Rebuilds readable lines from a PDF: reading order, two-column layouts, gaps and font sizes.
// No imports on purpose, so it can also be tested in plain Node.
const BIN = 4;

/** x position of the empty strip between two columns, or null for a one-column page. */
function findGutter(items, width) {
  if (items.length < 20) return null;
  const bins = Math.ceil(width / BIN), cover = new Uint16Array(bins + 1);
  for (const it of items) {
    const a = Math.max(0, Math.floor(it.x / BIN)), b = Math.min(bins, Math.floor((it.x + it.w) / BIN));
    for (let i = a; i <= b; i++) cover[i]++;
  }
  const allowed = Math.max(1, Math.floor(items.length * 0.04)); // a few full-width lines may cross it
  const from = Math.floor(bins * 0.18), to = Math.floor(bins * 0.82);
  let best = null, start = -1;
  const consider = (a, b) => {
    if ((b - a + 1) * BIN < 12) return;
    const x = ((a + b + 1) / 2) * BIN, left = items.filter((i) => i.x + i.w / 2 < x).length, right = items.length - left;
    if (left < items.length * 0.12 || right < items.length * 0.12) return;
    if (!best || b - a > best.len) best = { x, len: b - a };
  };
  for (let i = from; i <= to; i++) {
    if (cover[i] <= allowed) { if (start < 0) start = i; } else if (start >= 0) { consider(start, i - 1); start = -1; }
  }
  if (start >= 0) consider(start, to);
  return best ? best.x : null;
}

function groupLines(items) {
  const sorted = [...items].sort((a, b) => b.y - a.y || a.x - b.x), rows = [];
  for (const it of sorted) {
    const row = rows.at(-1);
    if (row && Math.abs(row.y - it.y) <= Math.max(2, row.h * 0.35)) row.items.push(it); else rows.push({ y: it.y, h: it.h, items: [it] });
  }
  return rows.map((row) => {
    row.items.sort((a, b) => a.x - b.x);
    let t = "", end = null, weight = 0, size = 0;
    for (const it of row.items) {
      if (end !== null) {
        const gap = it.x - end;
        if (gap > it.h * 3.5) t += " | "; else if (gap > it.h * 0.18 && !t.endsWith(" ") && !it.s.startsWith(" ")) t += " ";
      }
      t += it.s; end = it.x + it.w; weight += it.s.length; size += it.h * it.s.length;
    }
    return { t: t.replace(/\s+/g, " ").replace(/\s*\|\s*\|\s*/g, " | ").trim(), size: size / Math.max(weight, 1), x: row.items[0].x, xEnd: end ?? row.items[0].x, y: row.y, h: row.h };
  }).filter((l) => l.t);
}

const normLink = (u) => u.toLowerCase().replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");

function attachLinks(lines, annots) {
  if (!annots.length) return lines;
  return lines.map((l) => {
    const matched = annots.filter((a) => l.y >= a.y1 - 4 && l.y <= a.y2 + 4 && l.xEnd >= a.x1 - 4 && l.x <= a.x2 + 4);
    if (!matched.length) return l;
    let t = l.t;
    for (const a of matched) {
      if (!t.toLowerCase().includes(normLink(a.url))) t += ` | ${a.url}`;
    }
    return { ...l, t };
  });
}

function withGaps(lines) {
  const out = [];
  lines.forEach((l, i) => {
    if (i && lines[i - 1].y - l.y > Math.max(lines[i - 1].h, l.h) * 1.85) out.push({ t: "", size: 0, x: 0 });
    out.push({ t: l.t, size: l.size, x: l.x });
  });
  return out;
}

/** pdf: a loaded pdf.js document. Returns [{ t, size, x }] with { t: "" } marking gaps. */
export async function pdfToLines(pdf) {
  const out = [];
  for (let p = 1; p <= pdf.numPages; p++) {
    const page = await pdf.getPage(p), width = page.getViewport({ scale: 1 }).width;
    const items = (await page.getTextContent()).items
      .filter((i) => typeof i.str === "string" && i.str.trim() && i.transform)
      .map((i) => ({ s: i.str, x: i.transform[4], y: i.transform[5], w: i.width || 0, h: Math.hypot(i.transform[2], i.transform[3]) || i.height || 10 }));
    let annots = [];
    try {
      annots = (await page.getAnnotations())
        .filter((a) => a.subtype === "Link" && typeof a.url === "string" && /^(https?:|mailto:)/i.test(a.url) && Array.isArray(a.rect))
        .map((a) => ({
          url: a.url.startsWith("mailto:") ? a.url.slice(7) : a.url,
          x1: Math.min(a.rect[0], a.rect[2]),
          y1: Math.min(a.rect[1], a.rect[3]),
          x2: Math.max(a.rect[0], a.rect[2]),
          y2: Math.max(a.rect[1], a.rect[3]),
        }));
    } catch { /* ignore annotation read errors */ }
    const gutter = findGutter(items, width);
    const columns = gutter === null ? [items] : [items.filter((i) => i.x + i.w / 2 < gutter), items.filter((i) => i.x + i.w / 2 >= gutter)];
    for (const col of columns) out.push(...withGaps(attachLinks(groupLines(col), annots)), { t: "", size: 0, x: 0 });
  }
  return out;
}
