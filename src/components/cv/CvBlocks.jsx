import { useMemo, useState } from "react";
import { useAppStore } from "../../store/useAppStore";
import { buildCvSections, hasPersonalData, hasSkillsData, sectionsToText } from "./cvSections";
import { useHighlight } from "./highlight";
import CvHeaderBlock from "./CvHeaderBlock";
import CvTextBlock from "./CvTextBlock";
import CvSkillsBlock from "./CvSkillsBlock";
import CvExperienceBlock from "./CvExperienceBlock";
import CvEducationBlock from "./CvEducationBlock";
import CvAdditionalBlock from "./CvAdditionalBlock";

const EXTRA_PRESETS = [
  ["Projects", "entries"],
  ["Certifications", "certificates"],
  ["Languages", "languages"],
  ["Courses", "entries"],
  ["Publications", "entries"],
  ["Awards", "entries"],
  ["Volunteering", "entries"],
  ["Interests", "chips"],
];

/** Structured CV preview rendered as independent, editable section cards. */
export default function CvBlocks({ cv, skills }) {
  const setCv = useAppStore((s) => s.setCv);
  const sections = useMemo(() => buildCvSections(cv), [cv]);
  const { personal, summary, skills: cvSkills, experience, education, additional } = sections;
  const hl = useHighlight(skills);
  const scratch = Boolean(cv.scratch);
  const edits = cv.edits || {};
  const [customTitle, setCustomTitle] = useState("");

  const saveSection = (key, value) => {
    const nextEdits = { ...edits, [key]: value };
    const nextSections = { ...sections, [key]: value };
    const nextText = scratch ? sectionsToText(nextSections) : cv.text;
    setCv({ ...cv, text: nextText, edits: nextEdits });
  };

  const saveAdditionalSection = (idx, updated) => {
    const next = updated
      ? additional.map((s, i) => (i === idx ? updated : s))
      : scratch
        ? additional.map((s, i) => (i === idx ? { ...s, entries: s.entries ? [] : undefined, items: s.items ? [] : undefined, groups: s.groups ? [] : undefined, paragraphs: s.paragraphs ? [] : undefined } : s))
        : additional.filter((_, i) => i !== idx);
    saveSection("additional", next);
  };

  const addCustomSection = (title, kind = "entries") => {
    const clean = title.trim();
    if (!clean) return;
    const id = `custom-${Date.now()}`;
    const base = kind === "chips"
      ? { id, title: clean, kind: "chips", groups: [] }
      : kind === "certificates"
        ? { id, title: clean, kind: "certificates", items: [] }
        : kind === "languages"
          ? { id, title: clean, kind: "languages", items: [] }
          : { id, title: clean, kind: "entries", entries: [] };
    saveSection("additional", [...additional, base]);
    setCustomTitle("");
  };

  const showPersonal = scratch || "personal" in edits || hasPersonalData(personal);
  const showSummary = scratch || "summary" in edits || summary.paragraphs.length > 0;
  const showExperience = scratch || "experience" in edits || experience.length > 0;
  const showEducation = scratch || "education" in edits || education.length > 0;
  const showSkills = scratch || "skills" in edits || hasSkillsData(cvSkills);

  const missingCore = [
    !showPersonal && ["Personal Information", () => saveSection("personal", personal)],
    !showSummary && ["Professional Summary", () => saveSection("summary", { paragraphs: [] })],
    !showExperience && ["Experience", () => saveSection("experience", [])],
    !showEducation && ["Education", () => saveSection("education", [])],
    !showSkills && ["Skills", () => saveSection("skills", { groups: [] })],
  ].filter(Boolean);

  const existingTitles = new Set(additional.map((s) => s.title.toLowerCase()));
  const availablePresets = EXTRA_PRESETS.filter(([t]) => !existingTitles.has(t.toLowerCase()));

  return (
    <div className="cv-blocks">
      {showPersonal && (
        <CvHeaderBlock personal={personal} onSave={(val) => saveSection("personal", val)} />
      )}
      {showSummary && (
        <CvTextBlock summary={summary} hl={hl} onSave={(val) => saveSection("summary", val)} />
      )}
      {showExperience && (
        <CvExperienceBlock entries={experience} hl={hl} onSave={(val) => saveSection("experience", val)} />
      )}
      {showEducation && (
        <CvEducationBlock entries={education} hl={hl} onSave={(val) => saveSection("education", val)} />
      )}
      {showSkills && (
        <CvSkillsBlock skillsSection={cvSkills} profileSkills={skills} onSave={(val) => saveSection("skills", val)} />
      )}
      {additional.map((sec, idx) => (
        <CvAdditionalBlock
          key={sec.id || `${sec.title}-${idx}`}
          section={sec}
          profileSkills={skills}
          hl={hl}
          onSave={(val) => saveAdditionalSection(idx, val)}
        />
      ))}
      <div className="panel cv-add-sec-bar">
        <div className="cv-add-sec-presets">
          <span className="note">Add another section:</span>
          {missingCore.map(([t, addFn]) => (
            <button key={t} type="button" className="cv-act-btn" onClick={addFn}>+ {t}</button>
          ))}
          {availablePresets.map(([t, k]) => (
            <button key={t} type="button" className="cv-act-btn" onClick={() => addCustomSection(t, k)}>+ {t}</button>
          ))}
        </div>
        <div className="row add">
          <input type="text" value={customTitle} onChange={(e) => setCustomTitle(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addCustomSection(customTitle)} placeholder="Custom section title (e.g. Research)" />
          <button type="button" className="btn" onClick={() => addCustomSection(customTitle)}>Add section</button>
        </div>
      </div>
    </div>
  );
}
