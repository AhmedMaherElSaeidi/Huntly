// Splits CV lines into a header (name, contacts) and sections (summary, experience, skills, ...).
// Input is [{ t, size, x }] from a PDF/DOCX (layout hints available) or a plain string. No imports, so it runs in Node tests.
const BULLET = /^(?:[•●▪◦·‣▸►▹▻■□○∙➢➣➤→\uF000-\uF0FF]\s*|[-–*]\s+)/;
const SEP = /\s*[|•·●▪]\s*/;
const EMAIL = /[\w.+-]+@[\w-]+\.[\w.-]+/;
const KNOWN_DOMAIN = "(?:linkedin\\.com|github\\.com|gitlab\\.com|bitbucket\\.org|behance\\.net|dribbble\\.com|medium\\.com|kaggle\\.com|codepen\\.io|vercel\\.app|netlify\\.app|pages\\.dev|github\\.io|gitlab\\.io|herokuapp\\.com|onrender\\.com|fly\\.dev|notion\\.site|linktr\\.ee|figma\\.com|stackoverflow\\.com|dev\\.to|hashnode\\.dev|substack\\.com|twitter\\.com|x\\.com|youtube\\.com|youtu\\.be)";
const PREFIXED_URL = new RegExp(`(?:https?:\\/\\/[^\\s,;|•·)]+|www\\.[^\\s,;|•·)]+|(?<![@\\w.-])${KNOWN_DOMAIN}[^\\s,;|•·)]*)`, "gi");
const BARE_URL = /(?<![@\w.-])(?!(?:asp|vb|ado)\.net\b(?!\/)|socket\.io\b(?!\/))(?:[A-Za-z0-9-]+\.)+(?:com|org|net|io|dev|me|app|ai|co|tech|xyz|site|online|info|edu|gov)(?:\/[^\s,;|•·)]*)?/g;
const cleanUrlToken = (u) => u.replace(/[),.;:]+$/, "").trim();
const findUrls = (text) => {
  const seen = new Set();
  const matches = [];
  for (const re of [PREFIXED_URL, BARE_URL]) {
    re.lastIndex = 0;
    for (const m of text.matchAll(re)) {
      if (matches.some((x) => m.index >= x.index && m.index < x.index + x[0].length)) continue;
      const u = cleanUrlToken(m[0]);
      if (u && !seen.has(u.toLowerCase())) { seen.add(u.toLowerCase()); matches.push(m); }
    }
  }
  return matches.sort((a, b) => a.index - b.index).map((m) => cleanUrlToken(m[0])).filter(Boolean);
};
const hasUrl = (text) => findUrls(text).length > 0;
const LABELLED_LINK = /^(portfolio(?:\s+url)?|website|web|site|blog|homepage|url|link|personal\s+site|linkedin|github|gitlab|behance|dribbble|medium|kaggle|twitter|x|youtube|stackoverflow)\s*[:\-]\s*(.+)$/i;
const MON = "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?";
const YEAR = "(?:19|20)\\d{2}";
const RANGE = new RegExp(`(?:${MON}\\s+|\\d{1,2}/)?${YEAR}\\s*(?:-|–|—|to)\\s*(?:(?:${MON}\\s+|\\d{1,2}/)?${YEAR}|present|current|now|ongoing)`, "i");
const YEAR_ONLY = new RegExp(`^\\(?(?:${MON}\\s+)?${YEAR}\\)?$`, "i");
const END_YEAR = new RegExp(`(?:${MON}\\s+)?${YEAR}\\s*$`, "i");
const PLACE = /^\p{Lu}[\p{L} .'’-]+,\s*\p{Lu}[\p{L} .'’-]+$/u;
const HEAD_END = /(experience|education|skills?|projects?|certifications?|certificates|summary|profile|objective|languages?|interests|achievements|accomplishments|awards|publications|references|training|courses|volunteering|activities|competenc(?:y|ies)|expertise|proficiency|qualifications|history|background|hobbies|details|information|contact|tools|technologies|stack)$/;
const CONTACT_SECTION = /^(contact( details| information| info)?|personal( details| information| info| data)?|details)$/i;
const SKIP_LABEL = /^(email|e-mail|phone|mobile|tel|telephone|cell|whatsapp|address|location|city|linkedin|github|gitlab|behance|dribbble|medium|kaggle|website|portfolio|portfolio url|url)$/i;

const words = (s) => s.split(" ").length;
const titleCase = (s) => s.toLowerCase().replace(/\b\p{L}/gu, (c) => c.toUpperCase());
const isCaps = (l) => l.length <= 40 && /\p{L}{3}/u.test(l) && l === l.toUpperCase() && !/\d/.test(l) && words(l) <= 5;
const splitItems = (s) => s.split(/\s*[,;|•·]\s*|\s{2,}/).map((x) => x.trim()).filter((x) => x && x.length <= 40);
const cleanPhone = (p) => p.replace(/^(tel|phone|mobile|cell|whatsapp)[:\s]*/i, "").trim();
const isPhone = (p) => { const c = cleanPhone(p), d = c.replace(/\D/g, "").length; return d >= 9 && d <= 15 && /^[+\d(][\d\s().+-]+$/.test(c) && !RANGE.test(c); };
const contactLike = (t) => EMAIL.test(t) || hasUrl(t) || t.split(SEP).some(isPhone);

function isKnownHeading(l) {
  const s = l.toLowerCase().replace(/[:\s]+$/, "").replace(/&/g, " and ").replace(/\s+/g, " ").trim();
  if (!s || s.length > 45 || /\d|@|[.!?]$/.test(s) || BULLET.test(l)) return false;
  return words(s) <= 5 && (HEAD_END.test(s) || /^about( me)?$/.test(s));
}

const DURATION_ONLY = /^\(?\d+\s+(?:yrs?|years?|mos?|months?)(?:\s+\d+\s+(?:mos?|months?))?\)?$/i;

function splitDate(l) {
  const m = l.match(RANGE) || l.match(END_YEAR);
  if (!m) return { title: l, date: "" };
  const withoutDate = l.replace(m[0], "");
  const parts = withoutDate.split(SEP).map((x) => x.trim()).filter((x) => x && !DURATION_ONLY.test(x));
  const title = (parts.length ? parts.join(" | ") : withoutDate)
    .replace(/\(\s*\)/g, "")
    .replace(/^[\s|,–—-]+|[\s|,–—-]+$/g, "");
  return { title, date: m[0].trim() };
}

/** The most common font size, weighted by text length: the size of ordinary body text. */
function bodySize(lines) {
  const w = new Map();
  for (const l of lines) if (l.t && l.size > 0) { const k = Math.round(l.size * 2) / 2; w.set(k, (w.get(k) || 0) + l.t.length); }
  return [...w.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 0;
}

function findName(lines) {
  const cand = [];
  for (let i = 0; i < lines.length && cand.length < 12; i++) {
    const t = lines[i].t;
    if (t && /^\p{L}[\p{L} .'’-]+$/u.test(t) && words(t) >= 2 && words(t) <= 5 && !isKnownHeading(t)) cand.push(i);
  }
  if (!cand.length) return -1;
  return lines.some((l) => l.size > 0) ? cand.reduce((a, b) => (lines[b].size > lines[a].size ? b : a)) : cand[0];
}

function toEntries(lines) {
  const meta = lines.some((l) => l.size > 0);
  const margin = meta ? Math.min(...lines.filter((l) => l.t).map((l) => l.x)) : 0;
  const entries = [];
  let cur = null, gap = false;
  const open = (text, li = false) => {
    const { title, date } = li ? { title: "", date: "" } : splitDate(text);
    cur = { title, date, lines: li ? [{ type: "li", text }] : [] };
    entries.push(cur);
  };
  // true when this line is followed (within three lines) by a dated line: it is the title of a new entry
  const dateFollows = (i) => {
    for (let j = i + 1, seen = 0; j < lines.length && seen < 3; j++) {
      if (!lines[j].t) continue;
      seen++;
      if (RANGE.test(lines[j].t) || YEAR_ONLY.test(lines[j].t)) return true;
      if (BULLET.test(lines[j].t)) return false;
    }
    return false;
  };
  const isWrappedContinuation = (last, text) => {
    if (!last) return false;
    if (/^[a-z]/.test(text)) return true;
    if (last.type === "li" && !/[.!?]$/.test(last.text) && /[.!?]$/.test(text) && words(text) >= 4 && !/\b(?:inc|ltd|llc|corp|co)\.?$/i.test(text)) return true;
    return false;
  };
  lines.forEach((ln, i) => {
    const l = ln.t;
    if (!l) { gap = true; return; }
    const li = BULLET.test(l), text = li ? l.replace(BULLET, "") : l;
    if (!cur) { open(text, li); gap = false; return; }
    if (li) { cur.lines.push({ type: "li", text }); gap = false; return; }
    const last = cur.lines.at(-1), onLeftEdge = meta && ln.x <= margin + 4;
    const wrapped = !gap && isWrappedContinuation(last, text);
    const startsNew = !wrapped && (
      (gap && cur.lines.length > 0)
      || (RANGE.test(text) && (cur.date || cur.lines.some((x) => x.type === "li")))
      || (last?.type === "li" && !gap && (onLeftEdge || dateFollows(i)))
      || (cur.date && cur.lines.length === 0 && text.length <= 80 && dateFollows(i))
    );
    if (startsNew) { open(text); gap = false; return; }
    if (!cur.title) Object.assign(cur, splitDate(text));
    else if (last && !gap && (last.type === "li" || wrapped)) last.text += " " + text; // a wrapped bullet or note line
    else {
      const { title: rest, date } = splitDate(text);
      if (date && !cur.date) { cur.date = date; if (rest) cur.lines.push({ type: "ln", text: rest }); }
      else cur.lines.push({ type: "ln", text });
    }
    gap = false;
  });
  return entries.filter((e) => e.title || e.lines.length);
}

function toGroups(lines) {
  const groups = [], plain = { label: "", items: [] };
  for (const { t } of lines) {
    const l = t.replace(BULLET, "");
    if (!l) continue;
    const m = l.match(/^([\p{L}][\p{L}\d &/+.-]{1,28}):\s*(.+)$/u);
    if (m) groups.push({ label: m[1], items: splitItems(m[2]) }); else plain.items.push(...splitItems(l));
  }
  return [plain, ...groups].filter((g) => g.items.length);
}

function toParagraphs(lines) {
  const out = []; let cur = [];
  for (const { t } of [...lines, { t: "" }]) { if (t) cur.push(t.replace(BULLET, "")); else if (cur.length) { out.push(cur.join(" ")); cur = []; } }
  return out;
}

function buildSection({ title, lines }) {
  const t = title.toLowerCase();
  if (/skill|technolog|tools|stack|language|interest|hobb|competenc|expertise|proficiency/.test(t)) return { title, kind: "chips", groups: toGroups(lines) };
  if (/summary|profile|objective|about/.test(t)) return { title, kind: "text", paragraphs: toParagraphs(lines) };
  // short undated lines (certificates, awards) read best as one plain list
  if (/certif|award|achiev|accomplish|course|training|publication|activit|volunteer|reference/.test(t) && !lines.some((l) => RANGE.test(l.t)))
    return { title, kind: "entries", entries: [{ title: "", date: "", lines: lines.filter((l) => l.t).map((l) => ({ type: "li", text: l.t.replace(BULLET, "") })) }] };
  return { title, kind: "entries", entries: toEntries(lines) };
}

function readContacts(texts) {
  const out = [], seen = new Set();
  let place = "";
  const add = (kind, value, label) => {
    const k = kind + value.toLowerCase().replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
    if (!seen.has(k)) { seen.add(k); out.push(label ? { kind, value, label } : { kind, value }); }
  };
  for (const t of texts) {
    if (!t) continue;
    const labelledPlace = t.match(/^(location|address|city|based in)\s*[:-]\s*(.+)$/i);
    if (labelledPlace) { place ||= labelledPlace[2]; continue; }
    for (const rawSeg of t.split(SEP).map((x) => x.trim()).filter(Boolean)) {
      const labelledLink = rawSeg.match(LABELLED_LINK);
      const p = labelledLink ? labelledLink[2].trim() : rawSeg;
      const linkLabel = labelledLink ? labelledLink[1].trim() : undefined;

      const email = p.match(EMAIL);
      if (email) { add("mail", email[0]); continue; }

      const urls = findUrls(p);
      if (urls.length > 0) {
        urls.forEach((u, idx) => add("link", u, idx === 0 ? linkLabel : undefined));
        continue;
      }

      if (isPhone(p)) add("phone", cleanPhone(p));
      else if (PLACE.test(p) && p.length <= 45) place ||= p;
    }
  }
  if (place) out.push({ kind: "text", value: place });
  return out;
}

export function parseCv(input) {
  const lines = (Array.isArray(input) ? input : String(input || "").replace(/\r/g, "").split("\n").map((t) => ({ t, size: 0, x: 0 })))
    .map((l) => ({ t: (l.t || "").replace(/\s+/g, " ").trim(), size: l.size || 0, x: l.x ?? 0 }));
  const body = bodySize(lines);
  const nameIdx = findName(lines);
  let headIdx = -1;
  for (let i = nameIdx + 1, seen = 0; nameIdx >= 0 && i < lines.length && seen < 4; i++) {
    const t = lines[i].t;
    if (!t) continue;
    seen++;
    if (!contactLike(t) && !isKnownHeading(t) && !BULLET.test(t) && t.length <= 70 && !/\d{4}/.test(t) && !PLACE.test(t)) { headIdx = i; break; }
  }

  const pre = [], sections = [];
  let cur = null;
  lines.forEach((l, i) => {
    if (i === nameIdx || i === headIdx) return;
    const t = l.t, prevBlank = i === 0 || !lines[i - 1].t;
    const heading = t && !BULLET.test(t) && (isKnownHeading(t)
      || (prevBlank && isCaps(t))
      || (prevBlank && body > 0 && l.size >= body * 1.22 && words(t) <= 4 && !/[\d.,:;@]/.test(t) && t.length <= 40));
    if (heading) { cur = { title: (t === t.toUpperCase() ? titleCase(t) : t).replace(/[:\s]+$/, ""), lines: [] }; sections.push(cur); }
    else (cur ? cur.lines : pre).push(l);
  });

  const personal = sections.filter((s) => CONTACT_SECTION.test(s.title)), rest = sections.filter((s) => !CONTACT_SECTION.test(s.title));
  const zone = [...pre, ...personal.flatMap((s) => s.lines)];
  let contacts = readContacts(zone.map((l) => l.t));
  const everything = lines.map((l) => l.t);
  if (!contacts.some((c) => c.kind === "mail")) contacts = [...readContacts(everything.filter((t) => EMAIL.test(t))).filter((c) => c.kind === "mail"), ...contacts];
  if (!contacts.some((c) => c.kind === "phone")) contacts = [...readContacts(everything.filter((t) => t.split(SEP).some(isPhone))).filter((c) => c.kind === "phone"), ...contacts];
  const extra = [];
  for (const { t } of zone) {
    const m = t.match(/^(\p{L}[\p{L} ]{2,23}):\s*(.{1,60})$/u);
    if (m && !SKIP_LABEL.test(m[1].trim()) && !contactLike(t)) extra.push({ label: m[1].trim(), value: m[2].trim() });
  }

  const header = { name: nameIdx >= 0 ? lines[nameIdx].t : "", headline: headIdx >= 0 ? lines[headIdx].t : "", contacts, extra };
  let built = rest.map(buildSection).filter((s) => (s.entries?.length ?? s.groups?.length ?? s.paragraphs?.length) > 0);
  if (!built.length) {
    const body_ = lines.filter((l, i) => l.t && i !== nameIdx && i !== headIdx && !contactLike(l.t));
    if (body_.length) built = [buildSection({ title: "Summary", lines: body_ })];
  }
  return { header, sections: built };
}
