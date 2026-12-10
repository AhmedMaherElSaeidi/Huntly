import { useMemo, useState } from "react";
import { useAppStore } from "../store/useAppStore";
import { useCvUpload } from "../hooks/useCvUpload";
import { cvPositions } from "../lib/positions";
import { findTerms } from "../lib/cv";
import { createBlankSections } from "./cv/cvSections";
import { FilePick } from "./FileButtons";
import Card from "./ui/Card";

export default function CvPanel() {
  const cv = useAppStore((s) => s.cv), setCv = useAppStore((s) => s.setCv), skills = useAppStore((s) => s.profile.skills);
  const { upload, busy, error } = useCvUpload();
  const [drag, setDrag] = useState(false);
  const counts = useMemo(() => cv && { skills: findTerms(cv.text, Object.keys(skills)).length, positions: cvPositions(cv.text).length }, [cv, skills]);

  const startFromScratch = () => {
    setCv({ name: "Custom CV", text: "", scratch: true, added: 0, sections: createBlankSections() });
  };

  const title = cv?.scratch ? (cv.edits?.personal?.fullName || cv.sections?.personal?.fullName || "Custom CV") : cv?.name;

  return (
    <Card className="cv" icon="file" title="Your CV" subtitle="Used to suggest positions and rank jobs">
      <div className={`drop ${drag ? "over" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); upload(e.dataTransfer.files[0]); }}>
        {busy ? <p>Reading your CV...</p> : cv ? (
          <>
            <p><b>{title}</b></p>
            <p>
              {cv.scratch && !cv.text.trim()
                ? "Fill out your sections on the right, then download as PDF."
                : `Found ${counts.skills} skills and ${counts.positions} positions.${cv.added > 0 ? ` ${cv.added} new skills were added to your ranking.` : ""}`}
            </p>
          </>
        ) : (
          <>
            <p><b>Drop your CV here</b></p>
            <p>PDF, Word or text, or build one from scratch. It stays in your browser.</p>
          </>
        )}
        <div className="row center">
          <FilePick label={cv ? "Replace" : "Choose file"} accept=".pdf,.docx,.txt,.md" multiple={false} className={cv ? "btn" : "btn primary"} onFiles={(f) => upload(f[0])} />
          {!cv && <button type="button" className="btn" onClick={startFromScratch}>Build from scratch</button>}
          {cv && <button type="button" className="btn" onClick={() => setCv(null)}>Remove</button>}
        </div>
      </div>
      {error && <p className="note warn-text">{error}</p>}
      {cv && <p className="note">Your positions now appear on the Search page under "From my CV".</p>}
    </Card>
  );
}
