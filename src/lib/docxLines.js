/** Word documents: turn mammoth's HTML into the same line shape as PDFs (headings become larger lines). */
const HEADING_SIZE = { h1: 1.8, h2: 1.5, h3: 1.3, h4: 1.1, h5: 1.1, h6: 1.1 };
const normLink = (u) => u.toLowerCase().replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");

function textWithLinks(el) {
  let text = el.textContent.replace(/\s+/g, " ").trim();
  if (!text) return "";
  for (const a of el.querySelectorAll("a[href]")) {
    const href = a.getAttribute("href") || "";
    const val = href.startsWith("mailto:") ? href.slice(7) : href;
    if (/^(https?:|mailto:)/i.test(href) && !text.toLowerCase().includes(normLink(val))) {
      text += ` | ${val}`;
    }
  }
  return text;
}

export function htmlToLines(html) {
  const doc = new DOMParser().parseFromString(html, "text/html"), out = [];
  const push = (text, size = 1, x = 0) => { const t = text.replace(/\s+/g, " ").trim(); if (t) out.push({ t, size, x }); };
  const walk = (el) => {
    for (const n of el.children) {
      const tag = n.tagName.toLowerCase();
      if (HEADING_SIZE[tag]) { out.push({ t: "", size: 0, x: 0 }); push(textWithLinks(n), HEADING_SIZE[tag]); }
      else if (tag === "ul" || tag === "ol") n.querySelectorAll("li").forEach((li) => push("• " + textWithLinks(li), 1, 1));
      else if (tag === "p") push(textWithLinks(n));
      else if (n.children.length) walk(n); // tables, divs: keep reading order
      else push(textWithLinks(n));
    }
  };
  walk(doc.body);
  return out;
}
