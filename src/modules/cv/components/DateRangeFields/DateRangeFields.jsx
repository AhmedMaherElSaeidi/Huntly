import "./DateRangeFields.scss";

/** Two <input type="date"> fields (From / To) with an optional "Present" toggle. */
export default function DateRangeFields({ from, to, present, onChange, allowPresent = true, toLabel = "To" }) {
  return (
    <div className="cv-date-range">
      <label className="cv-edit-field">
        <span>From</span>
        <input type="date" value={from || ""} onChange={(e) => onChange({ from: e.target.value, to, present })} />
      </label>
      <div className="cv-edit-field">
        <div className="cv-date-to-head">
          <span>{toLabel}</span>
          {allowPresent && (
            <label className="cv-present-check">
              <input
                type="checkbox"
                checked={Boolean(present)}
                onChange={(e) => onChange({ from, to: e.target.checked ? "" : to, present: e.target.checked })}
              />
              <span>Present</span>
            </label>
          )}
        </div>
        <input
          type="date"
          value={present ? "" : to || ""}
          disabled={Boolean(present)}
          onChange={(e) => onChange({ from, to: e.target.value, present: false })}
        />
      </div>
    </div>
  );
}
