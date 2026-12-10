import { CV_ROLE_RULES, MAX_CV_POSITIONS, PRESET_POSITIONS } from "../config/positions";
import { termPattern } from "./scoring";

const unique = (list) => { const seen = new Set(); return list.filter((t) => !seen.has(t.toLowerCase()) && seen.add(t.toLowerCase())); };

/** Job titles suggested by a CV: titles written in it, then titles implied by its skills. */
export function cvPositions(text) {
  const t = (text || "").toLowerCase();
  const written = PRESET_POSITIONS.filter((p) => t.includes(p.toLowerCase()));
  const implied = CV_ROLE_RULES.filter((r) => r.any.some((k) => termPattern(k).test(t))).map((r) => r.title);
  const out = [...written];
  if (implied.includes("Frontend Developer") && implied.includes("Backend Developer")) out.push("Full Stack Developer");
  if (implied.length) out.push("Software Engineer");
  return unique([...out, ...implied]).slice(0, MAX_CV_POSITIONS);
}

/** The positions a search uses: the picked list, the CV suggestions (minus switched-off ones), or both. */
export function effectivePositions(search, cvText) {
  const picked = search.positions;
  const fromCv = cvPositions(cvText).filter((p) => !search.cvOff.includes(p));
  const list = search.positionSource === "selected" ? picked : search.positionSource === "cv" ? fromCv : [...picked, ...fromCv];
  return unique(list);
}
