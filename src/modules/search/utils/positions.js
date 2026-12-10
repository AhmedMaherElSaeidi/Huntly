import { CV_ROLE_RULES, MAX_CV_POSITIONS, PRESET_POSITIONS } from "../config/positions";
import { buildCvSections, sectionsToText } from "../../cv/utils/cvSections";
import { termPattern } from "./scoring";

const unique = (list) => {
  const seen = new Set();
  return list.filter((t) => {
    const clean = String(t || "").trim();
    const key = clean.toLowerCase();
    return clean && !seen.has(key) && seen.add(key);
  });
};

/** Job titles suggested by a CV (string or structured cv object): explicit titles, preset matches, and role rules from skills. */
export function cvPositions(cvOrText) {
  const isObj = cvOrText && typeof cvOrText === "object";
  const sections = isObj ? buildCvSections(cvOrText) : null;
  const rawText = isObj ? [cvOrText.text || "", sectionsToText(sections)].join("\n") : String(cvOrText || "");
  const t = rawText.toLowerCase();

  const explicit = [];
  if (sections?.personal?.title) explicit.push(sections.personal.title);
  for (const exp of sections?.experience || []) {
    if (exp?.jobTitle) explicit.push(exp.jobTitle);
  }

  const written = PRESET_POSITIONS.filter((p) => t.includes(p.toLowerCase()));
  const implied = CV_ROLE_RULES.filter((r) => r.any.some((k) => termPattern(k).test(t))).map((r) => r.title);
  const out = [...explicit, ...written];
  if (implied.includes("Frontend Developer") && implied.includes("Backend Developer")) out.push("Full Stack Developer");
  if (implied.length) out.push("Software Engineer");
  return unique([...out, ...implied]).slice(0, MAX_CV_POSITIONS);
}

/** The positions a search uses: the picked list, the CV suggestions (minus switched-off ones), or both. */
export function effectivePositions(search, cvOrText) {
  const picked = search.positions || [];
  const off = new Set((search.cvOff || []).map((x) => x.toLowerCase()));
  const fromCv = cvPositions(cvOrText).filter((p) => !off.has(p.toLowerCase()));
  const list =
    search.positionSource === "selected"
      ? picked
      : search.positionSource === "cv"
        ? fromCv
        : [...picked, ...fromCv];
  return unique(list);
}
