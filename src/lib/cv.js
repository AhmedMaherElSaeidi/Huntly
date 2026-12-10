import { termPattern } from "./scoring";
import { pdfToLines } from "./pdfLines";
import { htmlToLines } from "./docxLines";

const MAX_ORIGINAL_BYTES = 4_000_000; // larger PDFs are read for text only, not kept for the Original view

const toDataUrl = (file) => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(r.result); r.onerror = reject; r.readAsDataURL(file);
});

export async function loadPdfJs() {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  return pdfjs;
}

const asLines = (text) => text.replace(/\r/g, "").split("\n").map((t) => ({ t: t.replace(/\s+/g, " ").trim(), size: 0, x: 0 }));

/** Reads a CV in the browser (nothing is uploaded). Returns { text, lines, html?, dataUrl? }. */
export async function readCv(file) {
  const ext = file.name.split(".").pop().toLowerCase();
  if (ext === "pdf") {
    const pdf = await (await loadPdfJs()).getDocument({ data: await file.arrayBuffer() }).promise;
    const lines = await pdfToLines(pdf);
    return { text: lines.map((l) => l.t).join("\n"), lines, dataUrl: file.size <= MAX_ORIGINAL_BYTES ? await toDataUrl(file) : undefined };
  }
  if (ext === "docx") {
    const mammoth = await import("mammoth/mammoth.browser");
    const html = (await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() })).value;
    const lines = htmlToLines(html);
    return { text: lines.map((l) => l.t).join("\n"), lines, html };
  }
  const text = await file.text();
  return { text, lines: asLines(text) };
}

export const findTerms = (text, terms) => terms.filter((t) => termPattern(t).test(text));
