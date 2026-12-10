import ExcelJS from "exceljs";
import { cleanUrl } from "./jobId";
import { formatYears } from "./experience";

export const GREEN = "FFD9EAD3", AMBER = "FFFCE5CD";
const yn = (b) => (b ? "Yes" : "No");
const skills = (j) => j.skills.join(", ");

// One spec per sheet: headers, widths, row builder and row colour.
const SHEETS = [
  { title: (c) => `${c}-Based`, key: "home", widths: [6, 7, 50, 28, 20, 11, 15, 11, 34, 56],
    headers: ["Rank", "Score", "Title", "Company", "Location", "Posted", "Seniority", "Yrs required", "Skills matched", "Link"],
    row: (j) => [j.score, j.title, j.companyName, j.location, j.postedAt, j.seniorityLevel || "N/A", formatYears(j), skills(j)],
    fill: (j) => (j.score >= 12 ? GREEN : null) },
  { title: (c) => `Remote - ${c}`, key: "remote", widths: [6, 7, 50, 26, 11, 11, 10, 30, 34, 56],
    headers: ["Rank", "Score", "Title", "Company", "Posted", "Yrs required", "Fits yrs?", "Access", "Skills matched", "Link"],
    row: (j) => [j.score, j.title, j.companyName, j.postedAt, formatYears(j), yn(j.fits), j.access, skills(j)],
    fill: (j) => (j.fits ? GREEN : AMBER) },
  { title: () => "Visa & Relocation", key: "visa", widths: [6, 7, 44, 24, 14, 11, 11, 26, 60, 56],
    headers: ["Rank", "Score", "Title", "Company", "Country", "Posted", "Yrs required", "Evidence", "What the posting says", "Link"],
    row: (j) => [j.score, j.title, j.companyName, j.country, j.postedAt, formatYears(j), j.tier, (j.evidence || "").replace(/&amp;/g, "&")],
    fill: (j) => (j.tier.startsWith("Explicit") ? GREEN : AMBER) },
];

const solid = (argb) => ({ type: "pattern", pattern: "solid", fgColor: { argb } });
const border = Object.fromEntries(["left", "right", "top", "bottom"].map((s) => [s, { style: "thin", color: { argb: "FFB7B7B7" } }]));

export async function buildWorkbook(res) {
  const wb = new ExcelJS.Workbook();
  for (const spec of SHEETS) {
    if (spec.skipIfEmpty && !res[spec.key].length) continue;
    const ws = wb.addWorksheet(spec.title(res.country).slice(0, 31), { views: [{ state: "frozen", ySplit: 1 }] });
    ws.addRow(spec.headers).eachCell((c) => {
      c.font = { name: "Arial", bold: true, color: { argb: "FFFFFFFF" }, size: 11 };
      c.fill = solid("FF1F4E78"); c.border = border;
      c.alignment = { horizontal: "center", vertical: "middle", wrapText: true };
    });
    res[spec.key].forEach((j, i) => {
      const url = cleanUrl(j.link), fill = spec.fill(j);
      const row = ws.addRow([i + 1, ...spec.row(j), { text: url, hyperlink: url }]);
      row.eachCell((c) => {
        c.font = { name: "Arial", size: 10 }; c.border = border;
        c.alignment = { vertical: "top", wrapText: true };
        if (fill) c.fill = solid(fill);
      });
    });
    spec.widths.forEach((w, i) => { ws.getColumn(i + 1).width = w; });
    ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: spec.headers.length } };
  }
  const sum = wb.addWorksheet("Summary");
  [[`${res.country}-based`, res.home.length], [`Remote (${res.country})`, res.remote.length],
    ["Visa & relocation", res.visa.length],
    ...Object.entries(res.excluded).map(([k, v]) => [`Excluded from visa: ${k}`, v])].forEach((r) => sum.addRow(r));
  sum.getColumn(1).width = 40;
  return new Blob([await wb.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}
export { SHEETS };
