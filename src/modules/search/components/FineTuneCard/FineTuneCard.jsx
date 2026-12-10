import { useEffect, useState } from "react";
import Card from "../../../../shared/components/Card/Card";
import Icon from "../../../../shared/components/Icon/Icon";
import { useCvStore } from "../../../cv/cvStore";
import { useSearchStore } from "../../searchStore";
import "./FineTuneCard.scss";

export default function FineTuneCard() {
  const cv = useCvStore((s) => s.cv);
  const profile = useSearchStore((s) => s.profile);
  const profileSeeded = useSearchStore((s) => s.profileSeeded);
  const updateProfile = useSearchStore((s) => s.updateProfile);
  const populateFromCv = useSearchStore((s) => s.populateFromCv);
  const resetProfile = useSearchStore((s) => s.resetProfile);

  const [skillInput, setSkillInput] = useState("");
  const [excludeInput, setExcludeInput] = useState("");

  useEffect(() => {
    if (cv && !profileSeeded) {
      populateFromCv(cv, { replace: Object.keys(profile.skills || {}).length === 0 });
    }
  }, [cv, profileSeeded, profile.skills, populateFromCv]);

  const skillKeys = Object.keys(profile.skills || {});
  const excludedKeys = [...new Set([...(profile.softNeg || []), ...(profile.hardNeg || [])])];

  const addSkill = () => {
    const clean = skillInput.trim().toLowerCase();
    if (!clean) return;
    updateProfile({ skills: { ...(profile.skills || {}), [clean]: profile.skills?.[clean] ?? 3 } });
    setSkillInput("");
  };

  const removeSkill = (key) => {
    const next = { ...(profile.skills || {}) };
    delete next[key];
    updateProfile({ skills: next });
  };

  const addExcluded = () => {
    const clean = excludeInput.trim().toLowerCase();
    if (!clean || excludedKeys.includes(clean)) {
      setExcludeInput("");
      return;
    }
    updateProfile({ softNeg: [...(profile.softNeg || []), clean] });
    setExcludeInput("");
  };

  const removeExcluded = (key) => {
    updateProfile({
      softNeg: (profile.softNeg || []).filter((x) => x !== key),
      hardNeg: (profile.hardNeg || []).filter((x) => x !== key),
    });
  };

  return (
    <Card
      icon="sliders"
      title="Fine-tune ranking"
      subtitle={cv ? "Populated from your CV — add or remove anytime" : "Upload a CV to auto-fill, or add your own"}
      action={
        cv && (
          <button
            type="button"
            className="btn pill sync-btn"
            onClick={() => populateFromCv(cv, { replace: false })}
          >
            Sync from CV
          </button>
        )
      }
      className="wrap-head"
    >
      <label className="field inline">
        <span>Max years of experience</span>
        <input
          type="number"
          min="0"
          max="15"
          value={profile.maxYears ?? 3}
          onChange={(e) => updateProfile({ maxYears: +e.target.value })}
        />
      </label>

      <div className="ft-group">
        <div className="ft-head">
          <h4>Skills &amp; keywords</h4>
          <small>{skillKeys.length}</small>
        </div>
        {skillKeys.length > 0 ? (
          <ul className="tags">
            {skillKeys.map((k) => (
              <li key={k} className="tag">
                <span>{k}</span>
                <button type="button" aria-label={`Remove ${k}`} onClick={() => removeSkill(k)}>×</button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="note">No skills added yet.</p>
        )}
        <div className="add-row">
          <span className="input-wrap lead">
            <Icon name="plusCircle" />
            <input
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addSkill()}
              placeholder="Add skill or keyword"
            />
          </span>
          <button type="button" className="btn soft" onClick={addSkill}>Add</button>
        </div>
      </div>

      <div className="ft-group">
        <div className="ft-head">
          <h4>Exclude title words</h4>
          <small>{excludedKeys.length}</small>
        </div>
        {excludedKeys.length > 0 && (
          <ul className="tags">
            {excludedKeys.map((k) => (
              <li key={k} className="tag">
                <span>{k}</span>
                <button type="button" aria-label={`Remove ${k}`} onClick={() => removeExcluded(k)}>×</button>
              </li>
            ))}
          </ul>
        )}
        <div className="add-row">
          <span className="input-wrap lead">
            <Icon name="plusCircle" />
            <input
              value={excludeInput}
              onChange={(e) => setExcludeInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addExcluded()}
              placeholder="Exclude title word"
            />
          </span>
          <button type="button" className="btn soft" onClick={addExcluded}>Add</button>
        </div>
      </div>

      <div className="ft-foot">
        <button type="button" className="link" style={{ padding: 0 }} onClick={() => resetProfile(cv)}>
          {cv ? "Reset to CV defaults" : "Clear all"}
        </button>
      </div>
    </Card>
  );
}
