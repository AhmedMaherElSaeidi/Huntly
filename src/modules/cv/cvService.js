import { termPattern } from "../../shared/utils/termMatch";
import { downloadBlob } from "../../shared/utils/download";
import { VOCABULARY } from "./utils/skillVocabulary";
import { pdfToLines } from "./utils/pdfLines";
import { htmlToLines } from "./utils/docxLines";
import { buildCvSections, createBlankSections, sectionsToText } from "./utils/cvSections";
import { buildCvPdf, cvPdfFilename } from "./utils/cvPdf";

const MAX_ORIGINAL_BYTES = 4_000_000;

const toDataUrl = (file) =>
  new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = reject;
    r.readAsDataURL(file);
  });

const asLines = (text) =>
  text
    .replace(/\r/g, "")
    .split("\n")
    .map((t) => ({ t: t.replace(/\s+/g, " ").trim(), size: 0, x: 0 }));

export async function loadPdfJs() {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = `${import.meta.env.BASE_URL}pdf.worker.min.mjs`;
  return pdfjs;
}

export const findTerms = (text, terms) => terms.filter((t) => termPattern(t).test(text || ""));

/** Reads a CV file (PDF, DOCX, or text) in the browser. */
export async function readCvFile(file) {
  const ext = file.name.split(".").pop().toLowerCase();
  if (ext === "pdf") {
    const pdf = await (await loadPdfJs()).getDocument({ data: await file.arrayBuffer() }).promise;
    const lines = await pdfToLines(pdf);
    return {
      text: lines.map((l) => l.t).join("\n"),
      lines,
      dataUrl: file.size <= MAX_ORIGINAL_BYTES ? await toDataUrl(file) : undefined,
    };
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

/** Validates, reads, and parses a CV file, returning { cv, newSkills }. */
export async function processCvUpload(file, existingSkills = {}) {
  const { text, lines, html, dataUrl } = await readCvFile(file);
  if (!text.trim()) {
    throw new Error("No text found in this file. If it is a scan, export it as a text PDF first.");
  }
  const sections = buildCvSections({ text, lines });
  const newSkills = findTerms(text, VOCABULARY).filter((k) => !(k in existingSkills));
  const cv = { name: file.name, text, lines, html, dataUrl, added: newSkills.length, sections };
  return { cv, newSkills };
}

export function createBlankCv() {
  return { name: "Custom CV", text: "", scratch: true, added: 0, sections: createBlankSections() };
}

const EMPTY_CORE = {
  personal: { fullName: "", title: "", email: "", phone: "", location: "", linkedin: "", github: "", portfolio: "", extra: [] },
  summary: { paragraphs: [] },
  experience: [],
  education: [],
  skills: { groups: [] },
};

export function applySectionUpdate(cv, key, value) {
  const currentSections = buildCvSections(cv);
  const removed = (cv.edits?.removed || []).filter((k) => k !== key);
  const nextEdits = { ...(cv.edits || {}), [key]: value, removed };
  const nextSections = { ...currentSections, [key]: value };
  const nextText = cv.scratch ? sectionsToText(nextSections) : cv.text;
  return { ...cv, text: nextText, edits: nextEdits };
}

export function applySectionRemoval(cv, key) {
  const value = EMPTY_CORE[key];
  const currentSections = buildCvSections(cv);
  const removed = [...new Set([...(cv.edits?.removed || []), key])];
  const nextEdits = { ...(cv.edits || {}), [key]: value, removed };
  const nextSections = { ...currentSections, [key]: value };
  const nextText = cv.scratch ? sectionsToText(nextSections) : cv.text;
  return { ...cv, text: nextText, edits: nextEdits };
}

export function clearCvEdits(cv) {
  const { edits: _gone, ...rest } = cv;
  return cv.scratch ? { ...rest, text: "" } : rest;
}

export async function exportCvPdf(cv) {
  if (!cv) return;
  const sections = buildCvSections(cv);
  const blob = await buildCvPdf(sections);
  downloadBlob(blob, cvPdfFilename(sections, cv.name));
}
