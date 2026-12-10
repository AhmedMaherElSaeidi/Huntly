import { useMemo } from "react";
import { useAppStore } from "../../store/useAppStore";
import { buildCvSections, hasPersonalData, hasSkillsData } from "./cvSections";
import { useHighlight } from "./highlight";
import CvHeaderBlock from "./CvHeaderBlock";
import CvTextBlock from "./CvTextBlock";
import CvSkillsBlock from "./CvSkillsBlock";
import CvExperienceBlock from "./CvExperienceBlock";
import CvEducationBlock from "./CvEducationBlock";
import CvAdditionalBlock from "./CvAdditionalBlock";

/** Structured CV preview rendered as independent, editable section cards. */
export default function CvBlocks({ cv, skills }) {
  const setCv = useAppStore((s) => s.setCv);
  const { personal, summary, skills: cvSkills, experience, education, additional } = useMemo(() => buildCvSections(cv), [cv]);
  const hl = useHighlight(skills);

  const saveSection = (key, value) => {
    setCv({ ...cv, edits: { ...(cv.edits || {}), [key]: value } });
  };

  return (
    <div className="cv-blocks">
      {hasPersonalData(personal) && (
        <CvHeaderBlock personal={personal} onSave={(val) => saveSection("personal", val)} />
      )}
      {summary.paragraphs.length > 0 && (
        <CvTextBlock summary={summary} hl={hl} onSave={(val) => saveSection("summary", val)} />
      )}
      {experience.length > 0 && (
        <CvExperienceBlock entries={experience} hl={hl} onSave={(val) => saveSection("experience", val)} />
      )}
      {education.length > 0 && (
        <CvEducationBlock entries={education} hl={hl} onSave={(val) => saveSection("education", val)} />
      )}
      {hasSkillsData(cvSkills) && (
        <CvSkillsBlock skillsSection={cvSkills} profileSkills={skills} onSave={(val) => saveSection("skills", val)} />
      )}
      {additional.length > 0 && (
        <CvAdditionalBlock sections={additional} profileSkills={skills} hl={hl} onSave={(val) => saveSection("additional", val)} />
      )}
    </div>
  );
}
