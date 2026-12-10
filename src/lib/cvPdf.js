import { cleanUrlToken, extractEntryLinks, formatUrlDisplay, normalizeUrl, prettyDate, URL_MATCH_RE } from "../components/cv/cvSections.js";

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN_X = 44;
const MARGIN_TOP = 46;
const MARGIN_BOT = 44;
const CONTENT_W = PAGE_W - MARGIN_X * 2;

const BLACK = [0, 0, 0];
const BLACK_HEX = "#000000";

const WINANSI_MAP = new Map([
  ["\u2022", 0x95], // •
  ["\u2013", 0x96], // –
  ["\u2014", 0x97], // —
  ["\u2018", 0x91], // ‘
  ["\u2019", 0x92], // ’
  ["\u201c", 0x93], // “
  ["\u201d", 0x94], // ”
  ["\u2026", 0x85], // …
  ["\u00a0", 0x20], // nbsp
  ["\u25cf", 0x95], // ● -> •
  ["\u25aa", 0x95], // ▪ -> •
  ["\u25e6", 0x95], // ◦ -> •
  ["\u00b7", 0xb7], // ·
]);

function toWinAnsiBytes(str) {
  const bytes = [];
  for (const ch of String(str || "")) {
    if (WINANSI_MAP.has(ch)) { bytes.push(WINANSI_MAP.get(ch)); continue; }
    const code = ch.codePointAt(0);
    if ((code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff)) bytes.push(code);
    else if (code === 0x09 || code === 0x0a) bytes.push(0x20);
    else return null;
  }
  return bytes;
}

function canEncodeWinAnsi(sections) {
  const strings = [
    sections.personal.fullName,
    sections.personal.title,
    sections.personal.email,
    sections.personal.phone,
    sections.personal.location,
    sections.personal.linkedin,
    sections.personal.github,
    sections.personal.portfolio,
    ...(sections.personal.extra || []).flatMap((e) => [e.label, e.value]),
    ...(sections.summary.paragraphs || []),
    ...(sections.skills.groups || []).flatMap((g) => [g.label, ...g.items]),
    ...sections.experience.flatMap((e) => [e.jobTitle, e.company, e.location, e.date, e.duration, ...e.notes, ...e.bullets]),
    ...sections.education.flatMap((e) => [e.degree, e.institution, e.location, e.date, e.gpa, ...e.details]),
    ...sections.additional.flatMap((s) => [
      s.title,
      ...(s.paragraphs || []),
      ...(s.groups || []).flatMap((g) => [g.label, ...g.items]),
      ...(s.entries || []).flatMap((e) => [e.title, e.date, ...(e.links || []), ...e.lines.map((l) => l.text)]),
    ]),
  ];
  return strings.every((s) => !s || toWinAnsiBytes(s) !== null);
}

const NARROW = new Set("iljtfrI1.,:;!'|()[]{} ");
const WIDE = new Set("mwMWGOQD@%&#");
function textWidth(text, size, bold = false) {
  let em = 0;
  for (const ch of String(text || "")) {
    if (NARROW.has(ch)) em += 0.29;
    else if (WIDE.has(ch)) em += 0.84;
    else if (ch >= "A" && ch <= "Z") em += 0.68;
    else em += 0.54;
  }
  return em * size * (bold ? 1.06 : 1);
}

function wrapText(text, maxWidth, size, bold = false) {
  const words = String(text || "").trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const lines = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (textWidth(next, size, bold) <= maxWidth || !cur) cur = next;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}

function pdfStringHex(bytes) {
  return `<${bytes.map((b) => b.toString(16).padStart(2, "0")).join("")}>`;
}

function pdfAsciiString(str) {
  return `(${String(str).replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)")})`;
}

function assemblePdf(objects) {
  const encoder = new TextEncoder();
  const chunks = [];
  let offset = 0;
  const pushAscii = (s) => { const b = encoder.encode(s); chunks.push(b); offset += b.length; };
  const pushBytes = (b) => { chunks.push(b); offset += b.length; };

  pushAscii("%PDF-1.4\n");
  pushBytes(new Uint8Array([0x25, 0x80, 0x81, 0x82, 0x83, 0x0a]));

  const offsets = [0];
  objects.forEach((obj, idx) => {
    offsets.push(offset);
    pushAscii(`${idx + 1} 0 obj\n`);
    if (typeof obj === "string") pushAscii(obj);
    else pushBytes(obj);
    pushAscii("\nendobj\n");
  });

  const xrefStart = offset;
  pushAscii(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`);
  for (let i = 1; i < offsets.length; i++) {
    pushAscii(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  }
  pushAscii(`trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`);

  const out = new Uint8Array(offset);
  let pos = 0;
  for (const c of chunks) { out.set(c, pos); pos += c.length; }
  return new Blob([out], { type: "application/pdf" });
}

const isLinkValue = (v) => /^https?:\/\/|^www\.|\.[a-z]{2,}(?:\/|$)/i.test(v || "");

function collectHeaderUrls(personal) {
  const raw = [
    personal.portfolio,
    personal.linkedin,
    personal.github,
    ...(personal.extra || []).filter((e) => e.value && (e.isLink || isLinkValue(e.value))).map((e) => e.value),
  ].filter(Boolean);
  const seen = new Set();
  const urls = [];
  for (const u of raw) {
    const k = formatUrlDisplay(u).toLowerCase();
    if (!seen.has(k)) { seen.add(k); urls.push(u); }
  }
  return urls;
}

/** Collects all URLs on an entry (title, explicit links, and standalone link lines) and returns clean remaining lines. */
function prepareEntryLinksAndLines(entry) {
  const { title, links } = extractEntryLinks(entry);
  const seen = new Set(links.map((u) => formatUrlDisplay(u).toLowerCase()));
  const allLinks = [...links];
  const lines = [];

  for (const l of entry.lines || []) {
    const raw = (l.text || "").trim();
    if (!raw) continue;
    // Strip pure link-only lines (e.g. "Live Demo: https://..." or "https://...") into the project's clickable URL row
    const strippedLabel = raw.replace(/^(?:live\s*demo|demo|repo(?:sitory)?|source(?:\s*code)?|github|website|portfolio|link|url)\s*[:-]\s*/i, "").trim();
    const matches = [...strippedLabel.matchAll(URL_MATCH_RE)];
    const cleanedLine = strippedLabel.replace(URL_MATCH_RE, "").replace(/[\s|•·,;-]+/g, "").trim();
    if (matches.length > 0 && cleanedLine.length === 0) {
      for (const m of matches) {
        const u = cleanUrlToken(m[0]);
        if (!u) continue;
        const k = formatUrlDisplay(u).toLowerCase();
        if (!seen.has(k)) { seen.add(k); allLinks.push(u); }
      }
    } else {
      lines.push(raw);
    }
  }

  return { title, links: allLinks, lines };
}

function splitUrlTokens(text) {
  const tokens = [];
  let cursor = 0;
  for (const m of String(text || "").matchAll(URL_MATCH_RE)) {
    const url = cleanUrlToken(m[0]);
    if (m.index > cursor) tokens.push({ text: text.slice(cursor, m.index), uri: null });
    if (url) {
      tokens.push({ text: formatUrlDisplay(url), uri: normalizeUrl(url) });
      const trail = m[0].slice(url.length);
      if (trail) tokens.push({ text: trail, uri: null });
    } else {
      tokens.push({ text: m[0], uri: null });
    }
    cursor = m.index + m[0].length;
  }
  if (cursor < text.length) tokens.push({ text: text.slice(cursor), uri: null });
  return tokens;
}

function buildVectorPdf(sections) {
  const pages = [];
  let ops = [];
  let annots = [];
  let y = PAGE_H - MARGIN_TOP;

  const newPage = () => {
    if (ops.length) pages.push({ stream: ops.join("\n"), annots });
    ops = [];
    annots = [];
    y = PAGE_H - MARGIN_TOP;
  };

  const ensureSpace = (needed) => {
    if (y - needed < MARGIN_BOT) newPage();
  };

  const drawLine = (x1, y1, x2, y2, w = 0.7) => {
    ops.push(`q ${w} w 0 0 0 RG ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S Q`);
  };

  const drawText = (text, x, yPos, { size = 9.5, bold = false, uri = null } = {}) => {
    const bytes = toWinAnsiBytes(text);
    if (!bytes || !bytes.length) return 0;
    const font = bold ? "/F2" : "/F1";
    ops.push(`BT ${font} ${size} Tf 0 0 0 rg ${x.toFixed(2)} ${yPos.toFixed(2)} Td ${pdfStringHex(bytes)} Tj ET`);
    const w = textWidth(text, size, bold);
    if (uri) {
      drawLine(x, yPos - 1.5, x + w, yPos - 1.5, 0.45);
      annots.push({ rect: [x, yPos - 2, x + w, yPos + size], uri });
    }
    return w;
  };

  const drawWrapped = (text, x, maxW, { size = 9.5, lineH = 13.5, bold = false } = {}) => {
    const lines = wrapText(text, maxW, size, bold);
    for (const line of lines) {
      ensureSpace(lineH);
      drawText(line, x, y, { size, bold });
      y -= lineH;
    }
  };

  // Draws a line (with wrapping) that keeps inline URLs clickable in black
  const drawRichBullet = (text, x, maxW, size = 9.2, lineH = 13) => {
    const tokens = splitUrlTokens(text);
    const wordChunks = [];
    for (const tok of tokens) {
      if (tok.uri) {
        wordChunks.push({ text: tok.text, uri: tok.uri });
      } else {
        for (const part of tok.text.split(/(\s+)/)) {
          if (part) wordChunks.push({ text: part, uri: null });
        }
      }
    }

    const visualLines = [];
    let cur = [];
    let curW = 0;
    for (const ch of wordChunks) {
      const w = textWidth(ch.text, size, false);
      if (cur.length && !/^\s+$/.test(ch.text) && curW + w > maxW) {
        while (cur.length && /^\s+$/.test(cur[cur.length - 1].text)) cur.pop();
        visualLines.push(cur);
        cur = [ch];
        curW = w;
      } else {
        if (!cur.length && /^\s+$/.test(ch.text)) continue;
        cur.push(ch);
        curW += w;
      }
    }
    if (cur.length) {
      while (cur.length && /^\s+$/.test(cur[cur.length - 1].text)) cur.pop();
      if (cur.length) visualLines.push(cur);
    }

    visualLines.forEach((vLine, idx) => {
      ensureSpace(lineH);
      if (idx === 0) drawText("•", x, y, { size });
      let cx = x + 10;
      for (const seg of vLine) {
        cx += drawText(seg.text, cx, y, { size, uri: seg.uri });
      }
      y -= lineH;
    });
  };

  // Draws "Bold Category: " followed by normal-weight content wrapping cleanly
  const drawBoldLabelContent = (label, content, x, maxW, size = 9.3, lineH = 13.2) => {
    const labelStr = `${label}: `;
    const labelW = textWidth(labelStr, size, true);
    const words = String(content || "").trim().split(/\s+/).filter(Boolean);
    if (!words.length) return;

    ensureSpace(lineH);
    drawText(labelStr, x, y, { size, bold: true });

    let lineWords = [];
    let avail = maxW - labelW;
    let firstLine = true;
    const flushLine = () => {
      if (lineWords.length) {
        const startX = firstLine ? x + labelW : x;
        drawText(lineWords.join(" "), startX, y, { size, bold: false });
      }
      y -= lineH;
      firstLine = false;
      avail = maxW;
      lineWords = [];
    };

    for (const w of words) {
      const candidate = lineWords.length ? `${lineWords.join(" ")} ${w}` : w;
      if (textWidth(candidate, size, false) <= avail || (!lineWords.length && firstLine && avail > 60)) {
        lineWords.push(w);
      } else {
        flushLine();
        ensureSpace(lineH);
        lineWords.push(w);
      }
    }
    if (lineWords.length) flushLine();
  };

  // Draws clickable URLs separated by " | " with no labels/titles, wrapping across lines dynamically
  const drawPipeUrls = (urls, x, maxW, size = 8.8, lineH = 13) => {
    if (!urls.length) return;
    ensureSpace(lineH);
    let cx = x;
    urls.forEach((u, idx) => {
      const shown = formatUrlDisplay(u);
      const sep = idx > 0 ? " | " : "";
      const needW = textWidth(sep + shown, size);
      if (cx > x && cx + needW > x + maxW) {
        y -= lineH;
        ensureSpace(lineH);
        cx = x;
      } else if (idx > 0) {
        cx += drawText(" | ", cx, y, { size });
      }
      cx += drawText(shown, cx, y, { size, uri: normalizeUrl(u) });
    });
    y -= lineH;
  };

  const drawSectionHeading = (title) => {
    ensureSpace(32);
    y -= 6;
    drawText(title.toUpperCase(), MARGIN_X, y, { size: 9.8, bold: true });
    y -= 5;
    drawLine(MARGIN_X, y, PAGE_W - MARGIN_X, y, 0.8);
    y -= 14;
  };

  // Header
  const p = sections.personal;
  if (p.fullName) {
    drawText(p.fullName, MARGIN_X, y, { size: 19, bold: true });
    y -= 20;
  }
  if (p.title) {
    drawText(p.title, MARGIN_X, y, { size: 10.5 });
    y -= 15;
  }

  const contactBits = [
    p.email ? { text: p.email, uri: `mailto:${p.email}` } : null,
    p.phone ? { text: p.phone } : null,
    p.location ? { text: p.location } : null,
  ].filter(Boolean);

  if (contactBits.length) {
    let cx = MARGIN_X;
    contactBits.forEach((item, idx) => {
      if (idx > 0) cx += drawText(" | ", cx, y, { size: 9 });
      cx += drawText(item.text, cx, y, { size: 9, uri: item.uri });
    });
    y -= 13;
  }

  const headerUrls = collectHeaderUrls(p);
  if (headerUrls.length) {
    drawPipeUrls(headerUrls, MARGIN_X, CONTENT_W, 8.8, 13);
  }

  drawLine(MARGIN_X, y, PAGE_W - MARGIN_X, y, 1.0);
  y -= 14;

  // 1. Summary
  if (sections.summary.paragraphs?.length) {
    drawSectionHeading("Summary");
    for (const para of sections.summary.paragraphs) {
      drawWrapped(para, MARGIN_X, CONTENT_W, { size: 9.4, lineH: 13.5 });
      y -= 4;
    }
  }

  // 2. Experience
  if (sections.experience.length) {
    drawSectionHeading("Experience");
    for (const e of sections.experience) {
      ensureSpace(34);
      const period = [e.date, e.duration].filter(Boolean).join(" | ");
      const periodW = period ? textWidth(period, 8.6) : 0;
      drawText(e.jobTitle, MARGIN_X, y, { size: 10, bold: true });
      if (period) drawText(period, PAGE_W - MARGIN_X - periodW, y, { size: 8.6 });
      y -= 13;

      const sub = [e.company, e.location].filter(Boolean).join(" | ");
      if (sub) {
        drawText(sub, MARGIN_X, y, { size: 9 });
        y -= 13;
      }
      for (const n of e.notes || []) drawRichBullet(n, MARGIN_X + 2, CONTENT_W - 2, 9.1, 13);
      for (const b of e.bullets || []) drawRichBullet(b, MARGIN_X + 2, CONTENT_W - 2, 9.2, 13);
      y -= 5;
    }
  }

  // 3. Education
  if (sections.education.length) {
    drawSectionHeading("Education");
    for (const e of sections.education) {
      ensureSpace(28);
      const rightText = [e.date, e.gpa ? `GPA: ${e.gpa}` : ""].filter(Boolean).join(" | ");
      const rightW = rightText ? textWidth(rightText, 8.6) : 0;
      drawText(e.degree, MARGIN_X, y, { size: 9.8, bold: true });
      if (rightText) drawText(rightText, PAGE_W - MARGIN_X - rightW, y, { size: 8.6 });
      y -= 13;

      const inst = [e.institution, e.location].filter(Boolean).join(" | ");
      if (inst) {
        drawText(inst, MARGIN_X, y, { size: 9 });
        y -= 13;
      }
      for (const d of e.details || []) drawRichBullet(d, MARGIN_X + 2, CONTENT_W - 2, 9.0, 12.5);
      y -= 5;
    }
  }

  // 4. Skills (category bold, content normal)
  if (sections.skills.groups?.some((g) => g.items.length)) {
    drawSectionHeading("Skills");
    for (const g of sections.skills.groups) {
      if (!g.items.length) continue;
      if (g.label) drawBoldLabelContent(g.label, g.items.join(", "), MARGIN_X, CONTENT_W, 9.3, 13.2);
      else drawWrapped(g.items.join(", "), MARGIN_X, CONTENT_W, { size: 9.3, lineH: 13.2 });
      y -= 3;
    }
  }

  // 5. Remaining sections directly as top-level sections (Projects, Certifications, Languages, Courses, Publications, etc.)
  for (const s of sections.additional) {
    drawSectionHeading(s.title);
    if (s.kind === "chips") {
      for (const g of s.groups || []) {
        if (!g.items.length) continue;
        if (g.label) drawBoldLabelContent(g.label, g.items.join(", "), MARGIN_X, CONTENT_W, 9.1, 13);
        else drawWrapped(g.items.join(", "), MARGIN_X, CONTENT_W, { size: 9.1, lineH: 13 });
      }
    } else if (s.kind === "text") {
      for (const para of s.paragraphs || []) {
        drawWrapped(para, MARGIN_X, CONTENT_W, { size: 9.1, lineH: 13 });
      }
    } else {
      for (const e of s.entries || []) {
        const { title, links, lines } = prepareEntryLinksAndLines(e);
        const date = prettyDate(e.date);
        if (title || date) {
          ensureSpace(16);
          if (title) drawText(title, MARGIN_X, y, { size: 9.5, bold: true });
          if (date) {
            const dw = textWidth(date, 8.5);
            drawText(date, PAGE_W - MARGIN_X - dw, y, { size: 8.5 });
          }
          y -= 13;
        }
        if (links.length) {
          drawPipeUrls(links, MARGIN_X, CONTENT_W, 8.6, 12.5);
        }
        for (const ln of lines) drawRichBullet(ln, MARGIN_X + 2, CONTENT_W - 2, 9.0, 12.5);
        y -= 4;
      }
    }
    y -= 2;
  }

  newPage();

  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>",
  ];

  const pageIds = [];
  for (const pg of pages) {
    const pageId = objects.length + 1;
    const contentId = pageId + 1;
    pageIds.push(pageId);

    const annotIds = pg.annots.map((_, idx) => contentId + 1 + idx);
    const annotsEntry = annotIds.length ? ` /Annots [${annotIds.map((id) => `${id} 0 R`).join(" ")}]` : "";
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R${annotsEntry} >>`);
    objects.push(`<< /Length ${pg.stream.length} >>\nstream\n${pg.stream}\nendstream`);

    for (const a of pg.annots) {
      const r = a.rect.map((n) => n.toFixed(2)).join(" ");
      objects.push(`<< /Type /Annot /Subtype /Link /Rect [${r}] /Border [0 0 0] /A << /S /URI /URI ${pdfAsciiString(a.uri)} >> >>`);
    }
  }

  objects[1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;
  return assemblePdf(objects);
}

// Fallback for non-WinAnsi scripts (e.g. Arabic/CJK): strictly black-and-white canvas pages packaged as PDF.
async function buildUnicodeCanvasPdf(sections) {
  const scale = 2;
  const pxW = Math.round(PAGE_W * scale);
  const pxH = Math.round(PAGE_H * scale);
  const padX = Math.round(MARGIN_X * scale);
  const padTop = Math.round(MARGIN_TOP * scale);
  const padBot = Math.round(MARGIN_BOT * scale);
  const maxW = pxW - padX * 2;

  const canvases = [];
  let canvas, ctx, y;
  const startPage = () => {
    canvas = Object.assign(document.createElement("canvas"), { width: pxW, height: pxH });
    ctx = canvas.getContext("2d");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, pxW, pxH);
    canvases.push(canvas);
    y = padTop;
  };
  startPage();

  const ensure = (h) => { if (y + h > pxH - padBot) startPage(); };
  const font = (pt, bold = false) => { ctx.font = `${bold ? "700" : "400"} ${Math.round(pt * scale)}px "Plus Jakarta Sans", system-ui, sans-serif`; };
  const drawLines = (text, x, w, pt, lhPt, bold = false) => {
    font(pt, bold);
    ctx.fillStyle = BLACK_HEX;
    const words = String(text || "").trim().split(/\s+/).filter(Boolean);
    let cur = "";
    const out = [];
    for (const word of words) {
      const next = cur ? `${cur} ${word}` : word;
      if (ctx.measureText(next).width <= w || !cur) cur = next;
      else { out.push(cur); cur = word; }
    }
    if (cur) out.push(cur);
    const lh = lhPt * scale;
    for (const ln of out) { ensure(lh); ctx.fillText(ln, x, y); y += lh; }
  };
  const heading = (t) => {
    ensure(34 * scale);
    y += 8 * scale;
    drawLines(t.toUpperCase(), padX, maxW, 9.8, 13, true);
    ctx.fillStyle = BLACK_HEX;
    ctx.fillRect(padX, y - 6 * scale, maxW, scale);
    y += 6 * scale;
  };

  const p = sections.personal;
  if (p.fullName) drawLines(p.fullName, padX, maxW, 19, 24, true);
  if (p.title) drawLines(p.title, padX, maxW, 10.5, 15, false);
  const contacts = [p.email, p.phone, p.location].filter(Boolean).join(" | ");
  if (contacts) drawLines(contacts, padX, maxW, 9, 13, false);
  const headerUrls = collectHeaderUrls(p).map(formatUrlDisplay).join(" | ");
  if (headerUrls) drawLines(headerUrls, padX, maxW, 8.8, 13, false);
  ctx.fillStyle = BLACK_HEX;
  ctx.fillRect(padX, y, maxW, scale);
  y += 10 * scale;

  if (sections.summary.paragraphs?.length) {
    heading("Summary");
    sections.summary.paragraphs.forEach((para) => { drawLines(para, padX, maxW, 9.4, 13.5); y += 4 * scale; });
  }
  if (sections.experience.length) {
    heading("Experience");
    sections.experience.forEach((e) => {
      drawLines([e.jobTitle, e.date, e.duration].filter(Boolean).join(" | "), padX, maxW, 10, 14, true);
      const sub = [e.company, e.location].filter(Boolean).join(" | ");
      if (sub) drawLines(sub, padX, maxW, 9, 13);
      e.notes?.forEach((n) => drawLines(`• ${n}`, padX + 8 * scale, maxW - 8 * scale, 9.1, 13));
      e.bullets?.forEach((b) => drawLines(`• ${b}`, padX + 8 * scale, maxW - 8 * scale, 9.2, 13));
      y += 5 * scale;
    });
  }
  if (sections.education.length) {
    heading("Education");
    sections.education.forEach((e) => {
      drawLines([e.degree, e.date, e.gpa && `GPA: ${e.gpa}`].filter(Boolean).join(" | "), padX, maxW, 9.8, 14, true);
      const inst = [e.institution, e.location].filter(Boolean).join(" | ");
      if (inst) drawLines(inst, padX, maxW, 9, 13);
      e.details?.forEach((d) => drawLines(`• ${d}`, padX + 8 * scale, maxW - 8 * scale, 9, 12.5));
      y += 4 * scale;
    });
  }
  if (sections.skills.groups?.some((g) => g.items.length)) {
    heading("Skills");
    sections.skills.groups.forEach((g) => {
      if (g.label) {
        drawLines(`${g.label}:`, padX, maxW, 9.3, 13, true);
        drawLines(g.items.join(", "), padX, maxW, 9.3, 13, false);
      } else {
        drawLines(g.items.join(", "), padX, maxW, 9.3, 13, false);
      }
    });
  }
  sections.additional.forEach((s) => {
    heading(s.title);
    if (s.kind === "chips") {
      s.groups.forEach((g) => {
        if (g.label) {
          drawLines(`${g.label}:`, padX, maxW, 9.1, 13, true);
          drawLines(g.items.join(", "), padX, maxW, 9.1, 13, false);
        } else {
          drawLines(g.items.join(", "), padX, maxW, 9.1, 13, false);
        }
      });
    } else if (s.kind === "text") {
      s.paragraphs.forEach((para) => drawLines(para, padX, maxW, 9.1, 13));
    } else {
      s.entries.forEach((e) => {
        const { title, links: elinks, lines } = prepareEntryLinksAndLines(e);
        if (title || e.date) drawLines([title, prettyDate(e.date)].filter(Boolean).join(" | "), padX, maxW, 9.5, 13, true);
        if (elinks.length) drawLines(elinks.map(formatUrlDisplay).join(" | "), padX, maxW, 8.6, 12.5);
        lines.forEach((ln) => drawLines(`• ${ln}`, padX + 8 * scale, maxW - 8 * scale, 9, 12.5));
      });
    }
  });

  const objects = ["<< /Type /Catalog /Pages 2 0 R >>", ""];
  const pageIds = [];
  const encoder = new TextEncoder();

  for (const c of canvases) {
    const dataUrl = c.toDataURL("image/jpeg", 0.92);
    const bin = atob(dataUrl.split(",")[1]);
    const jpg = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) jpg[i] = bin.charCodeAt(i);

    const pageId = objects.length + 1;
    const imgId = pageId + 1;
    const contentId = pageId + 2;
    pageIds.push(pageId);

    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] /Resources << /XObject << /Im0 ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>`);
    const imgHeader = encoder.encode(`<< /Type /XObject /Subtype /Image /Width ${pxW} /Height ${pxH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`);
    const imgFooter = encoder.encode("\nendstream");
    const imgObj = new Uint8Array(imgHeader.length + jpg.length + imgFooter.length);
    imgObj.set(imgHeader, 0);
    imgObj.set(jpg, imgHeader.length);
    imgObj.set(imgFooter, imgHeader.length + jpg.length);
    objects.push(imgObj);

    const stream = `q ${PAGE_W} 0 0 ${PAGE_H} 0 0 cm /Im0 Do Q`;
    objects.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);
  }

  objects[1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageIds.length} >>`;
  return assemblePdf(objects);
}

export async function buildCvPdf(sections) {
  if (canEncodeWinAnsi(sections)) return buildVectorPdf(sections);
  return buildUnicodeCanvasPdf(sections);
}

export function cvPdfFilename(sections, originalName = "") {
  const base = (sections.personal?.fullName || originalName.replace(/\.[^.]+$/, "") || "cv")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${base || "cv"}-cv.pdf`;
}
