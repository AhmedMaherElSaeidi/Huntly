import { parseCv } from "../../lib/cvParse.js";

const SUMMARY_RE = /summary|profile|about|objective/i;
const EXP_RE = /experience|employment|work|career|history/i;
const EDU_RE = /education|academic|qualification/i;
const SKILL_RE = /skill|technolog|tool|stack|competenc|expertise|proficiency/i;
const LANG_INT_RE = /language|interest|hobb/i;

const ADD_ORDER = [/project/, /certif|award|achiev/, /language/, /course|training/, /publication/, /volunteer|activit/, /interest|hobb/];

const CURRENT_RE = /present|current|now|ongoing/i;
const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ROLE_RE = /\b(engineer|developer|programmer|architect|manager|designer|analyst|intern|trainee|fellow|apprentice|lead|director|consultant|specialist|coordinator|officer|administrator|scientist|researcher|head|vp|chief|founder|instructor|teacher|associate|assistant|executive|recruiter|strategist|technician|devops|sre|qa|tester|product|scrum|agile)\b/i;
const INST_RE = /\b(university|institute|college|school|academy|polytechnic|faculty|universit[eé]|hochschule)\b/i;
const DEGREE_RE = /\b(b\.?\s?sc?|m\.?\s?sc?|b\.?\s?a\.?|m\.?\s?a\.?|b\.?\s?eng|m\.?\s?eng|ph\.?\s?d|mba|bachelor|master|doctorate|associate|diploma|certificate|degree|computer science|engineering|information technology|informatics)\b/i;
const LOC_RE = /^(?:remote|hybrid|on-?site|[\p{L} .'-]+,\s*[\p{L} .'-]+(?:\s*\((?:remote|hybrid|on-?site)\))?)$/iu;
const DURATION_ONLY_RE = /^\(?\d+\s+(?:yrs?|years?|mos?|months?)(?:\s+\d+\s+(?:mos?|months?))?\)?$/i;
const GPA_RE = /\b(?:c?gpa|grade)\b[:\s]*([\d.]+(?:\s*\/\s*[\d.]+)?)/i;
const SPLIT_RE = /\s*(?:\||•|·|—|–|\s-\s)\s*/;

export const prettyDate = (d) => (d ? d.replace(/\s*[-—–]\s*|\s+to\s+/gi, " – ").trim() : "");

function parseYearMonth(token) {
  const iso = String(token || "").match(/^((?:19|20)\d{2})-(\d{2})(?:-\d{2})?$/);
  if (iso) return { year: +iso[1], month: Math.min(12, Math.max(1, +iso[2])) };
  const m = String(token || "").match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+((?:19|20)\d{2})\b/i);
  if (m) return { year: +m[2], month: MONTHS[m[1].toLowerCase().slice(0, 3)] };
  const n = String(token || "").match(/\b(\d{1,2})\/((?:19|20)\d{2})\b/);
  if (n && +n[1] >= 1 && +n[1] <= 12) return { year: +n[2], month: +n[1] };
  const y = String(token || "").match(/\b((?:19|20)\d{2})\b/);
  return y ? { year: +y[1], month: null } : null;
}

export function toDateInput(token) {
  if (!token || CURRENT_RE.test(token)) return "";
  const ym = parseYearMonth(token);
  if (!ym) return "";
  return `${ym.year}-${String(ym.month || 1).padStart(2, "0")}-01`;
}

export function formatStoredMonth(iso) {
  if (!iso) return "";
  const m = String(iso).match(/^((?:19|20)\d{2})-(\d{2})(?:-\d{2})?$/);
  if (m) {
    const mon = MONTH_NAMES[+m[2] - 1];
    return mon ? `${mon} ${m[1]}` : m[1];
  }
  const ym = parseYearMonth(iso);
  if (!ym) return "";
  return ym.month ? `${MONTH_NAMES[ym.month - 1]} ${ym.year}` : String(ym.year);
}

export function parseDateRange(dateStr) {
  if (!dateStr) return { from: "", to: "", present: false };
  const parts = String(dateStr).split(/\s*(?:-|–|—|to)\s*/i).map((s) => s.trim()).filter(Boolean);
  if (parts.length >= 2) {
    const present = CURRENT_RE.test(parts[1]);
    return { from: toDateInput(parts[0]), to: present ? "" : toDateInput(parts[1]), present };
  }
  const single = parts[0] || "";
  if (CURRENT_RE.test(single)) return { from: "", to: "", present: true };
  return { from: toDateInput(single), to: "", present: false };
}

export function formatDateRange({ from, to, present }) {
  const f = formatStoredMonth(from);
  const t = present ? "Present" : formatStoredMonth(to);
  return [f, t].filter(Boolean).join(" – ");
}

export function calcDuration(date) {
  if (!date) return "";
  const parts = date.split(/\s*(?:-|–|—|to)\s*/i);
  if (parts.length < 2) return "";
  const start = parseYearMonth(parts[0]);
  if (!start) return "";
  const now = new Date();
  const end = CURRENT_RE.test(parts[1])
    ? { year: now.getFullYear(), month: now.getMonth() + 1 }
    : parseYearMonth(parts[1]);
  if (!end) return "";

  if (start.month && end.month) {
    const total = (end.year - start.year) * 12 + (end.month - start.month) + 1;
    if (total <= 0) return "";
    const yrs = Math.floor(total / 12);
    const mos = total % 12;
    const chunks = [];
    if (yrs > 0) chunks.push(`${yrs} yr${yrs > 1 ? "s" : ""}`);
    if (mos > 0) chunks.push(`${mos} mo${mos > 1 ? "s" : ""}`);
    return chunks.join(" ");
  }

  const yrs = end.year - start.year;
  return yrs > 0 ? `${yrs} yr${yrs > 1 ? "s" : ""}` : "";
}

const isLocationLike = (s) => Boolean(s) && s.length <= 50 && !/\.$/.test(s) && LOC_RE.test(s.trim());
const splitSegments = (s) => s.split(SPLIT_RE).map((x) => x.trim()).filter(Boolean);

function splitTitleAt(s) {
  const m = s.match(/^(.+?)\s+(?:at|@)\s+(.+)$/i);
  return m ? [m[1].trim(), m[2].trim()] : null;
}

export function parseExperienceEntry(entry) {
  const bullets = entry.lines.filter((l) => l.type === "li").map((l) => l.text);
  const rawNotes = entry.lines.filter((l) => l.type === "ln").map((l) => l.text);
  let jobTitle = "";
  let company = "";
  let location = "";
  const notes = [];

  const titleParts = splitSegments(entry.title || "").filter((x) => !DURATION_ONLY_RE.test(x));
  if (titleParts.length >= 2) {
    const [p0, p1, ...rest] = titleParts;
    if (!ROLE_RE.test(p0) && ROLE_RE.test(p1)) {
      company = p0;
      jobTitle = p1;
    } else {
      jobTitle = p0;
      if (isLocationLike(p1) && rest.length === 0) location = p1;
      else company = p1;
    }
    for (const r of rest) {
      if (!location && isLocationLike(r)) location = r;
      else notes.push(r);
    }
  } else if (entry.title) {
    const atParts = splitTitleAt(entry.title);
    if (atParts) {
      jobTitle = atParts[0];
      company = atParts[1];
    } else {
      jobTitle = entry.title.trim();
    }
  }

  for (const line of rawNotes) {
    const segs = splitSegments(line).filter((x) => !DURATION_ONLY_RE.test(x));
    if (!segs.length) continue;
    if (segs.length >= 2) {
      const unused = [];
      for (const seg of segs) {
        if (!location && isLocationLike(seg)) location = seg;
        else if (!company && seg.length <= 60) company = seg;
        else if (!jobTitle && ROLE_RE.test(seg)) jobTitle = seg;
        else unused.push(seg);
      }
      if (unused.length) notes.push(unused.join(" · "));
    } else if (!location && isLocationLike(line)) {
      location = line.trim();
    } else if (!company && line.length <= 65 && !/[.!?]$/.test(line)) {
      if (!ROLE_RE.test(jobTitle) && ROLE_RE.test(line)) {
        company = jobTitle;
        jobTitle = line.trim();
      } else {
        company = line.trim();
      }
    } else {
      notes.push(line);
    }
  }

  return {
    jobTitle: jobTitle || company || "Experience",
    company: jobTitle ? company : "",
    location,
    date: prettyDate(entry.date),
    duration: calcDuration(entry.date),
    bullets,
    notes,
  };
}

export function parseEducationEntry(entry) {
  const bullets = entry.lines.filter((l) => l.type === "li").map((l) => l.text);
  const rawNotes = entry.lines.filter((l) => l.type === "ln").map((l) => l.text);
  let degree = "";
  let institution = "";
  let location = "";
  let gpa = "";
  const details = [];

  const absorbGpa = (text) => {
    const m = text.match(GPA_RE);
    if (!m) return text;
    if (!gpa) gpa = m[1].replace(/\s+/g, "");
    return text.replace(m[0], "").replace(/^[\s|,•·–—-]+|[\s|,•·–—-]+$/g, "").trim();
  };

  const assignSegment = (seg) => {
    const clean = absorbGpa(seg);
    if (!clean) return;
    if (!institution && INST_RE.test(clean)) { institution = clean; return; }
    if (!degree && DEGREE_RE.test(clean)) { degree = clean; return; }
    if (!location && isLocationLike(clean)) { location = clean; return; }
    if (!degree) { degree = clean; return; }
    if (!institution && clean.length <= 75 && !/[.!?]$/.test(clean)) { institution = clean; return; }
    details.push(clean);
  };

  for (const seg of splitSegments(entry.title || "")) assignSegment(seg);
  for (const line of rawNotes) {
    const segs = splitSegments(line);
    if (segs.length >= 2) segs.forEach(assignSegment);
    else assignSegment(line);
  }
  for (const b of bullets) {
    const clean = absorbGpa(b);
    if (clean) details.push(clean);
  }

  return {
    degree: degree || institution || "Education",
    institution: degree ? institution : "",
    location,
    date: prettyDate(entry.date),
    gpa,
    details,
  };
}

export const formatUrlDisplay = (v) => v.replace(/^(?:https?:\/\/)?(?:www\.)?/i, "").replace(/\/$/, "");
export const normalizeUrl = (v) => (/^https?:/i.test(v) ? v : /^\/\//.test(v) ? `https:${v}` : `https://${v}`);

const PREFIXED_URL_RE = /(?:https?:\/\/[^\s,;|•·)]+|www\.[^\s,;|•·)]+|(?<![@\w.-])(?:linkedin\.com|github\.com|gitlab\.com|bitbucket\.org|behance\.net|dribbble\.com|medium\.com|kaggle\.com|codepen\.io|vercel\.app|netlify\.app|pages\.dev|github\.io|gitlab\.io|herokuapp\.com|onrender\.com|fly\.dev|notion\.site|linktr\.ee|figma\.com|stackoverflow\.com|dev\.to|hashnode\.dev|substack\.com|twitter\.com|x\.com|youtube\.com|youtu\.be)[^\s,;|•·)]*)/gi;
const BARE_URL_RE = /(?<![@\w.-])(?!(?:asp|vb|ado)\.net\b(?!\/)|socket\.io\b(?!\/))(?:[A-Za-z0-9-]+\.)+(?:com|org|net|io|dev|me|app|ai|co|tech|xyz|site|online|info|edu|gov)(?:\/[^\s,;|•·)]*)?/g;
export const cleanUrlToken = (u) => u.replace(/[),.;:]+$/, "").trim();
export function findUrlMatches(text) {
  const s = String(text || "");
  const out = [];
  for (const re of [PREFIXED_URL_RE, BARE_URL_RE]) {
    re.lastIndex = 0;
    for (const m of s.matchAll(re)) {
      if (out.some((x) => m.index >= x.index && m.index < x.index + x[0].length)) continue;
      if (cleanUrlToken(m[0])) out.push(m);
    }
  }
  return out.sort((a, b) => a.index - b.index);
}
export const isUrlLike = (v) => findUrlMatches(v).length > 0;

const EXTRA_PLATFORMS = [
  [/gitlab\.com/i, "GitLab"],
  [/bitbucket\.org/i, "Bitbucket"],
  [/behance\.net/i, "Behance"],
  [/dribbble\.com/i, "Dribbble"],
  [/medium\.com/i, "Medium"],
  [/kaggle\.com/i, "Kaggle"],
  [/codepen\.io/i, "CodePen"],
  [/figma\.com/i, "Figma"],
  [/stackoverflow\.com/i, "Stack Overflow"],
  [/dev\.to/i, "Dev.to"],
  [/hashnode\.dev/i, "Hashnode"],
  [/substack\.com/i, "Substack"],
  [/twitter\.com|x\.com/i, "X / Twitter"],
  [/youtube\.com|youtu\.be/i, "YouTube"],
  [/linktr\.ee/i, "Linktree"],
  [/notion\.site/i, "Notion"],
];

export function linkLabelFor(url, rawLabel = "") {
  if (/linkedin/i.test(url)) return "LinkedIn";
  if (/github\.com/i.test(url)) return "GitHub";
  const plat = EXTRA_PLATFORMS.find(([re]) => re.test(url));
  if (plat) return plat[1];
  const lbl = (rawLabel || "").trim();
  if (lbl && !/^(url|link|links)$/i.test(lbl)) {
    if (/portfolio|website|web|site|homepage|personal/i.test(lbl)) return "Portfolio";
    return lbl.replace(/\b\w/g, (c) => c.toUpperCase());
  }
  return "Portfolio";
}

const LINK_LINE_PREFIX_RE = /^(?:urls?|links?|live\s*(?:demo|site|app)?|demo|repo(?:sitory)?|source(?:\s*code)?|github|gitlab|website|portfolio(?:\s*url)?|project\s*(?:url|link)|deployed(?:\s+(?:at|on))?|view(?:\s+project)?|visit)\s*[:-]\s*/i;

export function extractEntryLinks(entry) {
  const explicit = Array.isArray(entry.links) ? entry.links.filter(Boolean) : [];
  const found = [...explicit];
  const seen = new Set(explicit.map((u) => formatUrlDisplay(u).toLowerCase()));

  const addUrl = (raw) => {
    const url = cleanUrlToken(raw);
    if (!url) return;
    const key = formatUrlDisplay(url).toLowerCase();
    if (!seen.has(key)) { seen.add(key); found.push(url); }
  };

  let title = entry.title || "";
  const titleMatches = findUrlMatches(title);
  if (titleMatches.length) {
    for (const m of titleMatches) {
      addUrl(m[0]);
      title = title.replace(m[0], "");
    }
    title = title
      .replace(/\(\s*\)/g, "")
      .replace(/\s*[|•·—–-]\s*(?:urls?|links?|live\s*(?:demo|site)?|demo|repo(?:sitory)?|source(?:\s*code)?|github|gitlab|website|portfolio)\s*$/i, "")
      .replace(/^(?:live\s*demo|demo|repo(?:sitory)?|source(?:\s*code)?|link|url)\s*[:-]\s*$/i, "")
      .replace(/[\s|•·—–-]+$/g, "")
      .replace(/^[\s|•·—–-]+/g, "")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  const lines = [];
  for (const l of entry.lines || []) {
    const raw = (l.text || "").trim();
    if (!raw) continue;
    const withoutPrefix = raw.replace(LINK_LINE_PREFIX_RE, "").trim();
    const matches = findUrlMatches(withoutPrefix);
    let residual = withoutPrefix;
    for (const m of matches) residual = residual.replace(m[0], "");
    residual = residual.replace(/\b(?:live\s*demo|demo|repo(?:sitory)?|source(?:\s*code)?|github|gitlab|link|url)\b/gi, "").replace(/[\s|•·,;/()–—-]+/g, "").trim();
    if (matches.length > 0 && residual.length === 0) {
      matches.forEach((m) => addUrl(m[0]));
    } else {
      lines.push(l);
    }
  }

  return { title, links: found, lines };
}

function extractPersonal(header) {
  const mails = header.contacts.filter((c) => c.kind === "mail").map((c) => c.value);
  const phones = header.contacts.filter((c) => c.kind === "phone").map((c) => c.value);
  const texts = header.contacts.filter((c) => c.kind === "text").map((c) => c.value);
  const links = header.contacts.filter((c) => c.kind === "link");

  let linkedin = "";
  let github = "";
  let portfolio = "";
  const extra = [...(header.extra || []).map((e) => ({ label: e.label, value: e.value }))];

  mails.slice(1).forEach((value) => extra.push({ label: "Email", value }));
  phones.slice(1).forEach((value) => extra.push({ label: "Phone", value }));
  texts.slice(1).forEach((value) => extra.push({ label: "Other", value }));

  for (const c of links) {
    const val = c.value;
    if (/linkedin/i.test(val) && !linkedin) { linkedin = val; continue; }
    if (/github\.com/i.test(val) && !github) { github = val; continue; }
    const lbl = linkLabelFor(val, c.label);
    if (lbl === "Portfolio" && !portfolio) { portfolio = val; continue; }
    extra.push({ label: lbl, value: val, isLink: true });
  }

  return {
    fullName: header.name || "",
    title: header.headline || "",
    email: mails[0] || "",
    phone: phones[0] || "",
    location: texts[0] || "",
    linkedin,
    github,
    portfolio,
    extra,
  };
}

const addRank = (title) => {
  const i = ADD_ORDER.findIndex((re) => re.test(title.toLowerCase()));
  return i < 0 ? ADD_ORDER.length : i;
};

const CERT_DATE_RE = /\b(?:(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+|\d{1,2}\/)?(?:19|20)\d{2}\b/i;

export function parseCertificates(section) {
  if (section.kind === "certificates") return section.items || [];
  const items = [];
  const parseLine = (raw, fallbackDate = "", extraLines = []) => {
    let text = String(raw || "").trim();
    if (!text) return;
    let issueDate = fallbackDate ? (formatStoredMonth(fallbackDate) || prettyDate(fallbackDate)) : "";
    if (!issueDate) {
      const dm = text.match(CERT_DATE_RE);
      if (dm) {
        issueDate = formatStoredMonth(dm[0]) || dm[0].trim();
        text = text.replace(dm[0], "").replace(/\(\s*\)/g, "").replace(/^[\s|,•·—–-]+|[\s|,•·—–-]+$/g, "").trim();
      }
    }
    const segs = splitSegments(text);
    let name = segs[0] || text;
    let provider = segs.slice(1).join(" · ");
    if (!provider) {
      const byMatch = name.match(/^(.+?)\s+(?:by|from)\s+(.+)$/i);
      if (byMatch) { name = byMatch[1].trim(); provider = byMatch[2].trim(); }
    }
    if (!provider && extraLines.length) provider = extraLines.join(" · ");
    if (name || provider || issueDate) items.push({ name, issueDate, provider });
  };

  for (const e of section.entries || []) {
    if (e.title) {
      parseLine(e.title, e.date, e.lines.map((l) => l.text));
    } else {
      for (const l of e.lines || []) parseLine(l.text, e.date);
    }
  }
  return items;
}

export function parseLanguages(section) {
  if (section.kind === "languages") return section.items || [];
  const items = [];
  const parseItem = (raw) => {
    const t = String(raw || "").trim();
    if (!t) return;
    const paren = t.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
    if (paren) { items.push({ language: paren[1].trim(), level: paren[2].trim() }); return; }
    const sep = t.match(/^(.+?)\s*(?:-|–|—|:)\s*(.+)$/);
    if (sep) { items.push({ language: sep[1].trim(), level: sep[2].trim() }); return; }
    items.push({ language: t, level: "" });
  };

  for (const g of section.groups || []) {
    if (g.label && g.items.length === 1 && !/^(?:languages?|spoken|written)$/i.test(g.label)) {
      items.push({ language: g.label.trim(), level: g.items[0].trim() });
    } else {
      for (const it of g.items || []) parseItem(it);
    }
  }
  for (const e of section.entries || []) {
    if (e.title) parseItem(e.title);
    for (const l of e.lines || []) parseItem(l.text);
  }
  return items;
}

export function createBlankSections() {
  return {
    personal: { fullName: "", title: "", email: "", phone: "", location: "", linkedin: "", github: "", portfolio: "", extra: [] },
    summary: { paragraphs: [] },
    skills: { groups: [] },
    experience: [],
    education: [],
    additional: [
      { id: "projects", title: "Projects", kind: "entries", entries: [] },
      { id: "certifications", title: "Certifications", kind: "certificates", items: [] },
      { id: "languages", title: "Languages", kind: "languages", items: [] },
    ],
  };
}

export function sectionsToText(s) {
  const parts = [];
  const p = s.personal || {};
  if (p.fullName) parts.push(p.fullName);
  if (p.title) parts.push(p.title);
  const contacts = [p.email, p.phone, p.location, p.portfolio, p.linkedin, p.github, ...(p.extra || []).map((e) => e.value)].filter(Boolean);
  if (contacts.length) parts.push(contacts.join(" | "));
  if (s.summary?.paragraphs?.length) parts.push("Summary\n" + s.summary.paragraphs.join("\n\n"));
  if (s.experience?.length) {
    parts.push("Experience\n" + s.experience.map((e) =>
      [[e.jobTitle, e.company, e.location, e.date].filter(Boolean).join(" | "), ...(e.bullets || [])].join("\n")
    ).join("\n\n"));
  }
  if (s.education?.length) {
    parts.push("Education\n" + s.education.map((e) =>
      [[e.degree, e.institution, e.location, e.date, e.gpa].filter(Boolean).join(" | "), ...(e.details || [])].join("\n")
    ).join("\n\n"));
  }
  if (s.skills?.groups?.length) {
    parts.push("Skills\n" + s.skills.groups.map((g) => (g.label ? `${g.label}: ${g.items.join(", ")}` : g.items.join(", "))).join("\n"));
  }
  for (const sec of s.additional || []) {
    if (sec.kind === "languages" && parseLanguages(sec).length) {
      parts.push(`${sec.title}\n` + parseLanguages(sec).map((l) => (l.level ? `${l.language} (${l.level})` : l.language)).join(", "));
    } else if (sec.kind === "certificates" || /certif/i.test(sec.title || "")) {
      const certs = parseCertificates(sec);
      if (certs.length) parts.push(`${sec.title}\n` + certs.map((c) => [c.name, c.provider, c.issueDate].filter(Boolean).join(" | ")).join("\n"));
    } else if (sec.kind === "chips" && sec.groups?.length) {
      parts.push(`${sec.title}\n` + sec.groups.map((g) => g.items.join(", ")).join("\n"));
    } else if (sec.kind === "text" && sec.paragraphs?.length) {
      parts.push(`${sec.title}\n` + sec.paragraphs.join("\n"));
    } else if (sec.entries?.length) {
      parts.push(`${sec.title}\n` + sec.entries.map((e) => [e.title, e.date, ...(e.links || []), ...(e.lines || []).map((l) => l.text)].filter(Boolean).join("\n")).join("\n\n"));
    }
  }
  return parts.join("\n\n");
}

export function buildCvSections(cv) {
  const edits = cv.edits || {};
  if ((cv.scratch || (!cv.lines && !cv.text)) && cv.sections) {
    return {
      personal: edits.personal ?? cv.sections.personal,
      summary: edits.summary ?? cv.sections.summary,
      skills: edits.skills ?? cv.sections.skills,
      experience: edits.experience ?? cv.sections.experience,
      education: edits.education ?? cv.sections.education,
      additional: edits.additional ?? cv.sections.additional,
    };
  }

  const parsed = parseCv(cv.lines ?? cv.text);

  const personal = edits.personal ?? extractPersonal(parsed.header);

  const summarySections = parsed.sections.filter((s) => SUMMARY_RE.test(s.title));
  const summary = edits.summary ?? {
    paragraphs: summarySections.flatMap((s) => s.paragraphs || s.entries?.flatMap((e) => e.lines.map((l) => l.text)) || []),
  };

  const skillSections = parsed.sections.filter((s) => SKILL_RE.test(s.title) && !LANG_INT_RE.test(s.title));
  const skills = edits.skills ?? {
    groups: skillSections.flatMap((s) =>
      s.groups?.length
        ? s.groups
        : s.entries
          ? [{ label: s.title === "Skills" ? "" : s.title, items: s.entries.flatMap((e) => [e.title, ...e.lines.map((l) => l.text)]).filter(Boolean) }]
          : []
    ).filter((g) => g.items.length > 0),
  };

  const expSections = parsed.sections.filter((s) => EXP_RE.test(s.title));
  const experience = edits.experience ?? expSections.flatMap((s) => (s.entries || []).map(parseExperienceEntry));

  const eduSections = parsed.sections.filter((s) => EDU_RE.test(s.title));
  const education = edits.education ?? eduSections.flatMap((s) => (s.entries || []).map(parseEducationEntry));

  const used = new Set([...summarySections, ...skillSections, ...expSections, ...eduSections]);
  const additional = edits.additional ?? parsed.sections
    .filter((s) => !used.has(s))
    .sort((a, b) => addRank(a.title) - addRank(b.title))
    .map((s, idx) => ({ id: `${s.title}-${idx}`, ...s }));

  return { personal, summary, skills, experience, education, additional };
}

export const hasPersonalData = (p) =>
  Boolean(p.fullName || p.title || p.email || p.phone || p.location || p.linkedin || p.github || p.portfolio || p.extra?.some((e) => e.value));

export const hasSkillsData = (sk) => Boolean(sk?.groups?.some((g) => g.items?.length > 0));
