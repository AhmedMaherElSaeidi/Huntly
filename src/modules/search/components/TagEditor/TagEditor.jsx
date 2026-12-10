import { useState } from "react";
import "./TagEditor.scss";

/** Edit a plain list of words. */
export default function TagEditor({ title, hint, items, onChange }) {
  const [word, setWord] = useState("");

  const add = () => {
    const k = word.toLowerCase();
    if (k.trim() && !items.includes(k)) onChange([...items, k]);
    setWord("");
  };

  return (
    <details className="panel editor">
      <summary>
        <h3>{title}</h3>
        <small>{items.length}</small>
      </summary>
      <p className="note">{hint}</p>
      <ul className="tags">
        {items.map((k) => (
          <li key={k} className="tag">
            <span>{k}</span>
            <button type="button" aria-label={`Remove ${k}`} onClick={() => onChange(items.filter((x) => x !== k))}>×</button>
          </li>
        ))}
      </ul>
      <div className="row add">
        <input value={word} onChange={(e) => setWord(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} placeholder="Add a word" />
        <button type="button" className="btn" onClick={add}>Add</button>
      </div>
    </details>
  );
}
