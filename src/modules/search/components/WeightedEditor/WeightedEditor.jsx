import { useState } from "react";
import "./WeightedEditor.scss";

/** Edit a { keyword: weight } map. */
export default function WeightedEditor({ title, hint, items, onChange }) {
  const [word, setWord] = useState("");
  const [weight, setWeight] = useState(2);

  const add = () => {
    const k = word.trim().toLowerCase();
    if (k) {
      onChange({ ...items, [k]: weight });
      setWord("");
    }
  };

  const remove = (k) => {
    const { [k]: _gone, ...rest } = items;
    onChange(rest);
  };

  return (
    <details className="panel editor">
      <summary>
        <h3>{title}</h3>
        <small>{Object.keys(items).length}</small>
      </summary>
      <p className="note">{hint}</p>
      <ul className="tags">
        {Object.entries(items).map(([k, w]) => (
          <li key={k} className="tag">
            <span>{k}</span>
            <input
              type="number"
              min="-20"
              max="20"
              value={w}
              aria-label={`Weight for ${k}`}
              onChange={(e) => onChange({ ...items, [k]: +e.target.value })}
            />
            <button type="button" aria-label={`Remove ${k}`} onClick={() => remove(k)}>×</button>
          </li>
        ))}
      </ul>
      <div className="row add">
        <input value={word} onChange={(e) => setWord(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} placeholder="Add a keyword" />
        <input type="number" value={weight} onChange={(e) => setWeight(+e.target.value)} aria-label="Weight" />
        <button type="button" className="btn" onClick={add}>Add</button>
      </div>
    </details>
  );
}
