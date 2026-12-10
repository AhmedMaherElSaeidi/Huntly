import { useState } from "react";
import SectionCard from "../SectionCard/SectionCard";
import "./SummaryCard.scss";

export default function SummaryCard({ summary, hl, onSave, onRemove }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");

  const startEdit = () => {
    setText((summary.paragraphs || []).join("\n\n"));
    setEditing(true);
  };

  const save = () => {
    const paragraphs = text
      .split(/\n\s*\n/)
      .map((p) => p.replace(/\s*\n\s*/g, " ").trim())
      .filter(Boolean);
    onSave({ paragraphs });
    setEditing(false);
  };

  return (
    <SectionCard icon="alignLeft" title="Professional Summary" editing={editing} onEdit={startEdit} onRemove={onRemove} onSave={save} onCancel={() => setEditing(false)}>
      {editing ? (
        <textarea className="cv-textarea" rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write your professional summary..." />
      ) : summary.paragraphs.length > 0 ? (
        <div className="cv-summary">
          {summary.paragraphs.map((p, i) => <p key={i} className="cv-para">{hl(p)}</p>)}
        </div>
      ) : (
        <p className="cv-empty">No summary added yet. Click Edit to write your professional summary.</p>
      )}
    </SectionCard>
  );
}
