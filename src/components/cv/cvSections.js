import { parseCv } from "../../lib/cvParse.js";

const SUMMARY_RE = /summary|profile|about|objective/i;
const EXP_RE = /experience|employment|work|career|history/i;
const EDU_RE = /education|academic|qualification/i;
const SKILL_RE = /skill|technolog|tool|stack|competenc|expertise|proficiency/i;
const LANG_INT_RE = /language|interest|hobb/i;

const ADD_ORDER = [/project/, /certif|award|achiev/, /language/, /course|training/, /publication/, /volunteer|activit/, /interest|hobb/];

const CURRENT_RE = /present|current|now|ongoing/i;
const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
const ROLE_RE = /\b(engineer|developer|programmer|architect|manager|designer|analyst|intern|trainee|fellow|apprentice|lead|director|consultant|specialist|coordinator|officer|administrator|scientist|researcher|head|vp|chief|founder|instructor|teacher|associate|assistant|executive|recruiter|strategist|technician|devops|sre|qa|tester|product|scrum|agile)\b/i;
const INST_RE = /\b(university|institute|college|school|academy|polytechnic|faculty|universit[eé]|hochschule)\b/i;
const DEGREE_RE = /\b(b\.?\s?sc?|m\.?\s?sc?|b\.?\s?a\.?|m\.?\s?a\.?|b\.?\s?eng|m\.?\s?eng|ph\.?\s?d|mba|bachelor|master|doctorate|associate|diploma|certificate|degree|computer science|engineering|information technology|informatics)\b/i;
const LOC_RE = /^(?:remote|hybrid|on-?site|[\p{L} .'-]+,\s*[\p{L} .'-]+(?:\s*\((?:remote|hybrid|on-?site)\))?)$/iu;
const GPA_RE = /\b(?:c?gpa|grade)\b[:\s]*([\d.]+(?:\s*\/\s*[\d.]+)?)/i;
const SPLIT_RE = /\s*(?:\||•|·|—|–|\s-\s)\s*/;

export const prettyDate = (d) => (d ? d.replace(/\s*[-—–]\s*|\s+to\s+/gi, " – ").trim() : "");

function parseYearMonth(token) {
  const m = token.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+((?:19|20)\d{2})\b/i);
  if (m) return { year: +m[2], month: MONTHS[m[1].toLowerCase().slice(0, 3)] };
  const n = token.match(/\b(\d{1,2})\/((?:19|20)\d{2})\b/);
  if (n && +n[1] >= 1 && +n[1] <= 12) return { year: +n[2], month: +n[1] };
  const y = token.match(/\b((?:19|20)\d{2})\b/);
  return y ? { year: +y[1], month: null } : null;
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

  const titleParts = splitSegments(entry.title || "");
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
    const segs = splitSegments(line);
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

export const formatUrlDisplay = (v) => v.replace(/^(?:https?:)?\/\/(www\.)?/i, "").replace(/\/$/, "");
export const normalizeUrl = (v) => (/^https?:/i.test(v) ? v : /^\/\//.test(v) ? `https:${v}` : `https://${v}`);

const KNOWN_URL_RE = /(?:https?:\/\/[^\s,;|•·)]+|www\.[^\s,;|•·)]+|(?:linkedin\.com|github\.com|gitlab\.com|bitbucket\.org|behance\.net|dribbble\.com|medium\.com|kaggle\.com|codepen\.io|vercel\.app|netlify\.app|pages\.dev|github\.io|gitlab\.io|herokuapp\.com|onrender\.com|fly\.dev|notion\.site|linktr\.ee|figma\.com|stackoverflow\.com|dev\.to|hashnode\.dev|substack\.com|twitter\.com|x\.com|youtube\.com|youtu\.be)[^\s,;|•·)]*|(?<![@\w.-])(?:[a-z0-9-]+\.)+(?:com|org|net|io|dev|me|app|ai|co|tech|xyz|site|online|info|edu|gov)(?:\/[^\s,;|•·)]*)?)/gi;
export const URL_MATCH_RE = KNOWN_URL_RE;
export const cleanUrlToken = (u) => u.replace(/[),.;:]+$/, "").trim();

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
    if (/portfolio|website|web|site|homepage|personal/i.test(lbl)) return "Portfolio URL";
    return lbl.replace(/\b\w/g, (c) => c.toUpperCase());
  }
  return "Portfolio URL";
}

export function extractEntryLinks(entry) {
  const explicit = Array.isArray(entry.links) ? entry.links.filter(Boolean) : [];
  let title = entry.title || "";
  const found = [...explicit];
  const seen = new Set(explicit.map((u) => formatUrlDisplay(u).toLowerCase()));

  const absorb = (text) => {
    let out = text;
    for (const m of text.matchAll(KNOWN_URL_RE)) {
      const url = cleanUrlToken(m[0]);
      if (!url) continue;
      const key = formatUrlDisplay(url).toLowerCase();
      if (!seen.has(key)) { seen.add(key); found.push(url); }
      out = out.replace(m[0], "");
    }
    return out
      .replace(/\(\s*\)/g, "")
      .replace(/^(?:live\s*demo|demo|repo(?:sitory)?|source(?:\s*code)?|link|url)\s*[:-]\s*$/i, "")
      .replace(/[\s|•·—–-]+$/g, "")
      .replace(/^[\s|•·—–-]+/g, "")
      .replace(/\s{2,}/g, " ")
      .trim();
  };

  title = absorb(title);
  return { title, links: found };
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
    if (lbl === "Portfolio URL" && !portfolio) { portfolio = val; continue; }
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

export function buildCvSections(cv) {
  const edits = cv.edits || {};
  if (!cv.lines && !cv.text && cv.sections) {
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
