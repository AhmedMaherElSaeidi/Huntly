import { useState } from "react";
import Block from "./Block";

/** "Professional Summary": readable paragraph card with inline editing. */
export default function CvTextBlock({ summary, hl, onSave }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");

  const startEdit = () => { setText((summary.paragraphs || []).join("\n\n")); setEditing(true); };
  const cancel = () => setEditing(false);
  const save = () => {
    const paragraphs = text.split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean);
    onSave({ paragraphs });
    setEditing(false);
  };

  return (
    <Block icon="alignLeft" title="Professional Summary" editing={editing} onEdit={startEdit} onSave={save} onCancel={cancel}>
      {editing ? (
        <textarea className="cv-textarea" rows={5} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write your professional summary..." />
      ) : (
        <div className="cv-summary">
          {summary.paragraphs.map((p, i) => <p key={i} className="cv-para">{hl(p)}</p>)}
        </div>
      )}
    </Block>
  );
}
