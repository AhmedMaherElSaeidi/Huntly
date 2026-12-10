import { useMemo, useState } from "react";
import { useCvStore } from "../../cvStore";
import { buildCvSections, hasPersonalData, hasSkillsData } from "../../utils/cvSections";
import { useHighlight } from "../../utils/highlight";
import PersonalInfoCard from "../PersonalInfoCard/PersonalInfoCard";
import SummaryCard from "../SummaryCard/SummaryCard";
import SkillsCard from "../SkillsCard/SkillsCard";
import ExperienceCard from "../ExperienceCard/ExperienceCard";
import EducationCard from "../EducationCard/EducationCard";
import AdditionalCard from "../AdditionalCard/AdditionalCard";
import "./CvBlocks.scss";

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

export default function CvBlocks({ cv, skills }) {
  const updateSection = useCvStore((s) => s.updateSection);
  const removeSection = useCvStore((s) => s.removeSection);
  const sections = useMemo(() => buildCvSections(cv), [cv]);
  const { personal, summary, skills: cvSkills, experience, education, additional } = sections;
  const hl = useHighlight(skills);
  const scratch = Boolean(cv.scratch);
  const edits = cv.edits || {};
  const removed = new Set(edits.removed || []);
  const [customTitle, setCustomTitle] = useState("");

  const saveAdditionalSection = (idx, updated) => {
    const next = updated
      ? additional.map((s, i) => (i === idx ? updated : s))
      : additional.filter((_, i) => i !== idx);
    updateSection("additional", next);
  };

  const removeAdditionalSection = (idx) => {
    updateSection("additional", additional.filter((_, i) => i !== idx));
  };

  const addCustomSection = (title, kind = "entries") => {
    const clean = title.trim();
    if (!clean) return;
    const id = `custom-${Date.now()}`;
    const base =
      kind === "chips"
        ? { id, title: clean, kind: "chips", groups: [] }
        : kind === "certificates"
          ? { id, title: clean, kind: "certificates", items: [] }
          : kind === "languages"
            ? { id, title: clean, kind: "languages", items: [] }
            : { id, title: clean, kind: "entries", entries: [] };
    updateSection("additional", [...additional, base]);
    setCustomTitle("");
  };

  const showPersonal = !removed.has("personal") && (scratch || "personal" in edits || hasPersonalData(personal));
  const showSummary = !removed.has("summary") && (scratch || "summary" in edits || summary.paragraphs.length > 0);
  const showExperience = !removed.has("experience") && (scratch || "experience" in edits || experience.length > 0);
  const showEducation = !removed.has("education") && (scratch || "education" in edits || education.length > 0);
  const showSkills = !removed.has("skills") && (scratch || "skills" in edits || hasSkillsData(cvSkills));

  const missingCore = [
    !showPersonal && ["Personal Information", () => updateSection("personal", personal)],
    !showSummary && ["Professional Summary", () => updateSection("summary", { paragraphs: [] })],
    !showExperience && ["Experience", () => updateSection("experience", [])],
    !showEducation && ["Education", () => updateSection("education", [])],
    !showSkills && ["Skills", () => updateSection("skills", { groups: [] })],
  ].filter(Boolean);

  const existingTitles = new Set(additional.map((s) => s.title.toLowerCase()));
  const availablePresets = EXTRA_PRESETS.filter(([t]) => !existingTitles.has(t.toLowerCase()));

  return (
    <div className="cv-blocks">
      {showPersonal && (
        <PersonalInfoCard personal={personal} onSave={(val) => updateSection("personal", val)} onRemove={() => removeSection("personal")} />
      )}
      {showSummary && (
        <SummaryCard summary={summary} hl={hl} onSave={(val) => updateSection("summary", val)} onRemove={() => removeSection("summary")} />
      )}
      {showExperience && (
        <ExperienceCard entries={experience} hl={hl} onSave={(val) => updateSection("experience", val)} onRemove={() => removeSection("experience")} />
      )}
      {showEducation && (
        <EducationCard entries={education} hl={hl} onSave={(val) => updateSection("education", val)} onRemove={() => removeSection("education")} />
      )}
      {showSkills && (
        <SkillsCard skillsSection={cvSkills} profileSkills={skills} onSave={(val) => updateSection("skills", val)} onRemove={() => removeSection("skills")} />
      )}
      {additional.map((sec, idx) => (
        <AdditionalCard
          key={sec.id || `${sec.title}-${idx}`}
          section={sec}
          profileSkills={skills}
          hl={hl}
          onSave={(val) => saveAdditionalSection(idx, val)}
          onRemove={() => removeAdditionalSection(idx)}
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
          <input
            type="text"
            value={customTitle}
            onChange={(e) => setCustomTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addCustomSection(customTitle)}
            placeholder="Custom section title (e.g. Research)"
          />
          <button type="button" className="btn" onClick={() => addCustomSection(customTitle)}>Add section</button>
        </div>
      </div>
    </div>
  );
}
