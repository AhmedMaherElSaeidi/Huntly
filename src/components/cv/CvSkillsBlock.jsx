import { useState } from "react";
import Block from "./Block";

/** "Skills": grouped pill-shaped chips with profile-match highlights and inline editing. */
export default function CvSkillsBlock({ skillsSection, profileSkills, onSave }) {
  const [editing, setEditing] = useState(false);
  const [groups, setGroups] = useState([]);

  const startEdit = () => {
    const existing = (skillsSection.groups || []).map((g) => ({ label: g.label || "", raw: g.items.join(", ") }));
    setGroups(existing.length ? existing : [{ label: "", raw: "" }]);
    setEditing(true);
  };
  const cancel = () => setEditing(false);
  const save = () => {
    const cleaned = groups
      .map((g) => ({
        label: g.label.trim(),
        items: g.raw.split(",").map((s) => s.trim()).filter(Boolean),
      }))
      .filter((g) => g.items.length > 0);
    onSave({ groups: cleaned });
    setEditing(false);
  };

  const updateGroup = (idx, patch) => setGroups(groups.map((g, i) => (i === idx ? { ...g, ...patch } : g)));
  const removeGroup = (idx) => setGroups(groups.filter((_, i) => i !== idx));
  const addGroup = () => setGroups([...groups, { label: "", raw: "" }]);

  return (
    <Block icon="code" title="Skills" editing={editing} onEdit={startEdit} onSave={save} onCancel={cancel}>
      {editing ? (
        <div className="cv-edit-stack">
          {groups.map((g, idx) => (
            <div key={idx} className="cv-edit-group">
              <div className="cv-edit-group-row">
                <input type="text" value={g.label} onChange={(e) => updateGroup(idx, { label: e.target.value })} placeholder="Category (optional)" />
                <button type="button" className="cv-act-btn" onClick={() => removeGroup(idx)}>Remove</button>
              </div>
              <input type="text" value={g.raw} onChange={(e) => updateGroup(idx, { raw: e.target.value })} placeholder="Comma-separated skills (e.g. React, TypeScript, Node.js)" />
            </div>
          ))}
          <div><button type="button" className="cv-act-btn" onClick={addGroup}>+ Add skill group</button></div>
        </div>
      ) : skillsSection.groups.some((g) => g.items.length > 0) ? (
        <div className="cv-skill-groups">
          {skillsSection.groups.map((g, i) => (
            <div key={i} className="cv-skill-group inline">
              {g.label && <span className="cv-skill-cat">{g.label}:</span>}
              <div className="cv-chips">
                {g.items.map((s, k) => (
                  <span key={k} className={s.toLowerCase() in profileSkills ? "cv-chip hit" : "cv-chip"}>{s}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="cv-empty">No skills added yet. Click Edit to add skill categories and skills.</p>
      )}
    </Block>
  );
}
