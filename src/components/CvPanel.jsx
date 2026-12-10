import { useMemo, useState } from "react";
import { useAppStore } from "../store/useAppStore";
import { useCvUpload } from "../hooks/useCvUpload";
import { cvPositions } from "../lib/positions";
import { findTerms } from "../lib/cv";
import { FilePick } from "./FileButtons";
import Card from "./ui/Card";

export default function CvPanel() {
  const cv = useAppStore((s) => s.cv), setCv = useAppStore((s) => s.setCv), skills = useAppStore((s) => s.profile.skills);
  const { upload, busy, error } = useCvUpload();
  const [drag, setDrag] = useState(false);
  const counts = useMemo(() => cv && { skills: findTerms(cv.text, Object.keys(skills)).length, positions: cvPositions(cv.text).length }, [cv, skills]);

  return (
    <Card className="cv" icon="file" title="Your CV" subtitle="Used to suggest positions and rank jobs">
      <div className={`drop ${drag ? "over" : ""}`}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); upload(e.dataTransfer.files[0]); }}>
        {busy ? <p>Reading your CV...</p> : cv ? (
          <>
            <p><b>{cv.name}</b></p>
            <p>Found {counts.skills} skills and {counts.positions} positions.{cv.added > 0 && ` ${cv.added} new skills were added to your ranking.`}</p>
          </>
        ) : (
          <>
            <p><b>Drop your CV here</b></p>
            <p>PDF, Word or text. It stays in your browser.</p>
          </>
        )}
        <div className="row center">
          <FilePick label={cv ? "Replace" : "Choose file"} accept=".pdf,.docx,.txt,.md" multiple={false} className={cv ? "btn" : "btn primary"} onFiles={(f) => upload(f[0])} />
          {cv && <button className="btn" onClick={() => setCv(null)}>Remove</button>}
        </div>
      </div>
      {error && <p className="note warn-text">{error}</p>}
      {cv && <p className="note">Your positions now appear on the Search page under "From my CV".</p>}
    </Card>
  );
}
