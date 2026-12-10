import { cleanUrlToken, extractEntryLinks, findUrlMatches, formatUrlDisplay, isUrlLike, normalizeUrl, parseCertificates, parseLanguages, prettyDate } from "../components/cv/cvSections.js";

const PAGE_W = 595.28;
const PAGE_H = 841.89;
const MARGIN_X = 44;
const MARGIN_TOP = 46;
const MARGIN_BOT = 44;
const CONTENT_W = PAGE_W - MARGIN_X * 2;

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

const normalizeUnicodeSpaces = (s) =>
  String(s || "")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/[\u2000-\u200A\u202F\u205F\u3000]/g, " ");

function toWinAnsiBytes(str) {
  const bytes = [];
  for (const ch of normalizeUnicodeSpaces(str)) {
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
      ...(s.items || []).flatMap((c) => [c.name, c.provider, c.issueDate, c.language, c.level]),
    ]),
  ];
  return strings.every((s) => !s || toWinAnsiBytes(s) !== null);
}

// Exact Adobe AFM glyph widths (1/1000 em) for Helvetica and Helvetica-Bold (ASCII 32..126).
const HELV_W = [
  278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,
  556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,
  1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,
  667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,
  222,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,
  556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,
];
const HELV_B_W = [
  278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,
  556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,
  975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,
  667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,
  278,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,
  611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,
];
const EXTRA_W = new Map([
  ["\u2022", 350], ["\u2013", 556], ["\u2014", 1000], ["\u2018", 222], ["\u2019", 222],
  ["\u201c", 333], ["\u201d", 333], ["\u2026", 1000], ["\u00b7", 278],
]);
const EXTRA_B_W = new Map([
  ["\u2022", 350], ["\u2013", 556], ["\u2014", 1000], ["\u2018", 278], ["\u2019", 278],
  ["\u201c", 500], ["\u201d", 500], ["\u2026", 1000], ["\u00b7", 278],
]);

function textWidth(text, size, bold = false) {
  const tbl = bold ? HELV_B_W : HELV_W;
  const ext = bold ? EXTRA_B_W : EXTRA_W;
  let em = 0;
  for (const ch of normalizeUnicodeSpaces(text)) {
    const c = ch.codePointAt(0);
    if (c >= 32 && c <= 126) em += tbl[c - 32];
    else em += ext.get(ch) ?? 556;
  }
  return (em / 1000) * size;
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

function collectHeaderItems(personal) {
  const items = [];
  if (personal.email) items.push({ text: personal.email, uri: `mailto:${personal.email}` });
  if (personal.phone) items.push({ text: personal.phone, uri: null });
  if (personal.location) items.push({ text: personal.location, uri: null });

  const rawUrls = [
    personal.portfolio,
    personal.linkedin,
    personal.github,
    ...(personal.extra || []).filter((e) => e.value && (e.isLink || isUrlLike(e.value))).map((e) => e.value),
  ].filter(Boolean);

  const seen = new Set();
  for (const u of rawUrls) {
    const shown = formatUrlDisplay(u);
    const k = shown.toLowerCase();
    if (!seen.has(k)) {
      seen.add(k);
      items.push({ text: shown, uri: normalizeUrl(u) });
    }
  }
  return items;
}

/** Collects all URLs on an entry using extractEntryLinks and returns plain text lines. */
function prepareEntryLinksAndLines(entry) {
  const { title, links, lines } = extractEntryLinks(entry);
  return { title, links, lines: lines.map((l) => l.text).filter(Boolean) };
}

function splitUrlTokens(text) {
  const tokens = [];
  const src = String(text || "");
  let cursor = 0;
  for (const m of findUrlMatches(src)) {
    const url = cleanUrlToken(m[0]);
    if (m.index > cursor) tokens.push({ text: src.slice(cursor, m.index), uri: null });
    if (url) {
      tokens.push({ text: formatUrlDisplay(url), uri: normalizeUrl(url) });
      const trail = m[0].slice(url.length);
      if (trail) tokens.push({ text: trail, uri: null });
    } else {
      tokens.push({ text: m[0], uri: null });
    }
    cursor = m.index + m[0].length;
  }
  if (cursor < src.length) tokens.push({ text: src.slice(cursor), uri: null });
  return tokens;
}

function layoutPipeLines(items, maxW, size) {
  const lines = [];
  let cur = [];
  let curW = 0;
  for (const item of items) {
    const sep = cur.length > 0 ? " | " : "";
    const w = textWidth(sep + item.text, size, false);
    if (cur.length > 0 && curW + w > maxW) {
      lines.push({ items: cur, width: curW });
      cur = [item];
      curW = textWidth(item.text, size, false);
    } else {
      cur.push(item);
      curW += w;
    }
  }
  if (cur.length) lines.push({ items: cur, width: curW });
  return lines;
}

function buildVectorPdf(sections) {
  const pages = [];
  let ops = [];
  let annots = [];
  let y = PAGE_H - MARGIN_TOP;

  const newPage = () => {
    if (ops.length || !pages.length) pages.push({ stream: ops.join("\n"), annots });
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

  // Draws "Bold Category: " and its content starting on the exact same line
  const drawBoldLabelContent = (label, content, x, maxW, size = 9.3, lineH = 13.2) => {
    const labelStr = `${label}: `;
    const labelW = textWidth(labelStr, size, true);
    const words = String(content || "").trim().split(/\s+/).filter(Boolean);
    if (!words.length) return;

    ensureSpace(lineH);
    drawText(labelStr, x, y, { size, bold: true });

    let lineWords = [];
    let avail = Math.max(40, maxW - labelW);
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
      if (textWidth(candidate, size, false) <= avail || !lineWords.length) {
        lineWords.push(w);
      } else {
        flushLine();
        ensureSpace(lineH);
        lineWords.push(w);
      }
    }
    if (lineWords.length) flushLine();
  };

  const drawPipeItems = (items, x, maxW, { size = 8.8, lineH = 13, center = false, prefix = "" } = {}) => {
    if (!items.length) return;
    const prefixW = prefix ? textWidth(prefix, size, false) : 0;
    const lines = layoutPipeLines(items, Math.max(80, maxW - prefixW), size);
    lines.forEach((line, lineIdx) => {
      ensureSpace(lineH);
      const totalW = line.width + (lineIdx === 0 ? prefixW : 0);
      let cx = center ? (PAGE_W - totalW) / 2 : x;
      if (lineIdx === 0 && prefix) cx += drawText(prefix, cx, y, { size });
      line.items.forEach((item, idx) => {
        if (idx > 0) cx += drawText(" | ", cx, y, { size });
        cx += drawText(item.text, cx, y, { size, uri: item.uri });
      });
      y -= lineH;
    });
  };

  const drawSectionHeading = (title) => {
    ensureSpace(32);
    y -= 6;
    drawText(title.toUpperCase(), MARGIN_X, y, { size: 9.8, bold: true });
    y -= 5;
    drawLine(MARGIN_X, y, PAGE_W - MARGIN_X, y, 0.8);
    y -= 14;
  };

  // Centered Header (no bottom line; each section has a single line beneath its heading only)
  const p = sections.personal;
  if (p.fullName) {
    const w = textWidth(p.fullName, 19, true);
    drawText(p.fullName, Math.max(MARGIN_X, (PAGE_W - w) / 2), y, { size: 19, bold: true });
    y -= 20;
  }
  if (p.title) {
    const w = textWidth(p.title, 10.5, false);
    drawText(p.title, Math.max(MARGIN_X, (PAGE_W - w) / 2), y, { size: 10.5 });
    y -= 15;
  }

  const headerItems = collectHeaderItems(p);
  if (headerItems.length) {
    drawPipeItems(headerItems, MARGIN_X, CONTENT_W, { size: 8.9, lineH: 13, center: true });
  }
  y -= 4;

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

  // 4. Skills (category bold, content normal on the same line)
  if (sections.skills.groups?.some((g) => g.items.length)) {
    drawSectionHeading("Skills");
    for (const g of sections.skills.groups) {
      if (!g.items.length) continue;
      if (g.label) drawBoldLabelContent(g.label, g.items.join(", "), MARGIN_X, CONTENT_W, 9.3, 13.2);
      else drawWrapped(g.items.join(", "), MARGIN_X, CONTENT_W, { size: 9.3, lineH: 13.2 });
      y -= 3;
    }
  }

  // 5. Remaining sections as top-level sections
  for (const s of sections.additional) {
    drawSectionHeading(s.title);
    if (s.kind === "languages" || /language/i.test(s.title || "")) {
      for (const l of parseLanguages(s)) {
        const text = l.level ? `${l.language} (${l.level})` : l.language;
        drawRichBullet(text, MARGIN_X + 2, CONTENT_W - 2, 9.1, 13);
      }
    } else if (s.kind === "chips") {
      for (const g of s.groups || []) {
        if (!g.items.length) continue;
        if (g.label) drawBoldLabelContent(g.label, g.items.join(", "), MARGIN_X, CONTENT_W, 9.1, 13);
        else drawWrapped(g.items.join(", "), MARGIN_X, CONTENT_W, { size: 9.1, lineH: 13 });
      }
    } else if (s.kind === "text") {
      for (const para of s.paragraphs || []) {
        drawWrapped(para, MARGIN_X, CONTENT_W, { size: 9.1, lineH: 13 });
      }
    } else if (s.kind === "certificates" || /certif/i.test(s.title || "")) {
      for (const c of parseCertificates(s)) {
        const label = [c.name, c.provider].filter(Boolean).join(" | ");
        const dateW = c.issueDate ? textWidth(c.issueDate, 8.5) + 12 : 0;
        if (c.issueDate) {
          ensureSpace(13);
          drawText(c.issueDate, PAGE_W - MARGIN_X - textWidth(c.issueDate, 8.5), y, { size: 8.5 });
        }
        drawRichBullet(label, MARGIN_X + 2, CONTENT_W - 2 - dateW, 9.0, 12.5);
        y -= 2;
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
          drawPipeItems(
            links.map((u) => ({ text: formatUrlDisplay(u), uri: normalizeUrl(u) })),
            MARGIN_X,
            CONTENT_W,
            { size: 8.6, lineH: 12.5, prefix: "URL: " }
          );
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
  const drawLines = (text, x, w, pt, lhPt, bold = false, center = false) => {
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
    for (const ln of out) {
      ensure(lh);
      const drawX = center ? Math.max(x, (pxW - ctx.measureText(ln).width) / 2) : x;
      ctx.fillText(ln, drawX, y);
      y += lh;
    }
  };
  const drawBoldInline = (label, content, x, w, pt, lhPt) => {
    const labelStr = `${label}: `;
    font(pt, true);
    const labelW = ctx.measureText(labelStr).width;
    ctx.fillStyle = BLACK_HEX;
    const lh = lhPt * scale;
    ensure(lh);
    ctx.fillText(labelStr, x, y);

    font(pt, false);
    const words = String(content || "").trim().split(/\s+/).filter(Boolean);
    let lineWords = [];
    let avail = Math.max(40 * scale, w - labelW);
    let firstLine = true;
    const flush = () => {
      if (lineWords.length) ctx.fillText(lineWords.join(" "), firstLine ? x + labelW : x, y);
      y += lh;
      firstLine = false;
      avail = w;
      lineWords = [];
    };
    for (const word of words) {
      const cand = lineWords.length ? `${lineWords.join(" ")} ${word}` : word;
      if (ctx.measureText(cand).width <= avail || !lineWords.length) lineWords.push(word);
      else { flush(); ensure(lh); lineWords.push(word); }
    }
    if (lineWords.length) flush();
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
  if (p.fullName) drawLines(p.fullName, padX, maxW, 19, 24, true, true);
  if (p.title) drawLines(p.title, padX, maxW, 10.5, 15, false, true);
  const headerDetails = collectHeaderItems(p).map((i) => i.text).join(" | ");
  if (headerDetails) drawLines(headerDetails, padX, maxW, 8.9, 13, false, true);
  y += 4 * scale;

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
      if (g.label) drawBoldInline(g.label, g.items.join(", "), padX, maxW, 9.3, 13.2);
      else drawLines(g.items.join(", "), padX, maxW, 9.3, 13.2, false);
    });
  }
  sections.additional.forEach((s) => {
    heading(s.title);
    if (s.kind === "languages" || /language/i.test(s.title || "")) {
      parseLanguages(s).forEach((l) => {
        const text = l.level ? `${l.language} (${l.level})` : l.language;
        drawLines(`• ${text}`, padX + 8 * scale, maxW - 8 * scale, 9.1, 13);
      });
    } else if (s.kind === "chips") {
      s.groups.forEach((g) => {
        if (g.label) drawBoldInline(g.label, g.items.join(", "), padX, maxW, 9.1, 13);
        else drawLines(g.items.join(", "), padX, maxW, 9.1, 13, false);
      });
    } else if (s.kind === "text") {
      s.paragraphs.forEach((para) => drawLines(para, padX, maxW, 9.1, 13));
    } else if (s.kind === "certificates" || /certif/i.test(s.title || "")) {
      parseCertificates(s).forEach((c) => {
        const line = [c.name, c.provider, c.issueDate].filter(Boolean).join(" | ");
        drawLines(`• ${line}`, padX + 8 * scale, maxW - 8 * scale, 9, 12.5);
      });
    } else {
      s.entries.forEach((e) => {
        const { title, links: elinks, lines } = prepareEntryLinksAndLines(e);
        if (title || e.date) drawLines([title, prettyDate(e.date)].filter(Boolean).join(" | "), padX, maxW, 9.5, 13, true);
        if (elinks.length) drawLines(`URL: ${elinks.map(formatUrlDisplay).join(" | ")}`, padX, maxW, 8.6, 12.5);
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
