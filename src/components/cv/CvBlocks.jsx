import { useMemo } from "react";
import { parseCv } from "../../lib/cvParse";
import { useHighlight } from "./highlight";
import CvHeaderBlock from "./CvHeaderBlock";
import CvEntriesBlock from "./CvEntriesBlock";
import CvSkillsBlock from "./CvSkillsBlock";
import CvTextBlock from "./CvTextBlock";

/** The CV as separate blocks: a header block, then one block per section. */
const ORDER = [/summary|profile|about|objective/, /experience|employment|work/, /education|academic/, /project/, /skill|technolog|tool|stack|competenc|expertise/, /certif|award|achiev|course|training/, /language/];
const rank = (title) => { const i = ORDER.findIndex((re) => re.test(title.toLowerCase())); return i < 0 ? ORDER.length : i; };

export default function CvBlocks({ cv, skills }) {
  const parsed = useMemo(() => parseCv(cv.lines ?? cv.text), [cv]);
  const header = parsed.header, sections = [...parsed.sections].sort((a, b) => rank(a.title) - rank(b.title));
  const hl = useHighlight(skills);
  return (
    <div className="blocks">
      <CvHeaderBlock header={header} />
      {sections.map((s, i) => s.kind === "entries" ? <CvEntriesBlock key={i} section={s} hl={hl} />
        : s.kind === "chips" ? <CvSkillsBlock key={i} section={s} skills={skills} />
        : <CvTextBlock key={i} section={s} hl={hl} />)}
    </div>
  );
}
