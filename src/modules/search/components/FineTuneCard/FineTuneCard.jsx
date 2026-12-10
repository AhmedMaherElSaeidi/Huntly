import { useSearchStore } from "../../searchStore";
import WeightedEditor from "../WeightedEditor/WeightedEditor";
import TagEditor from "../TagEditor/TagEditor";
import "./FineTuneCard.scss";

export default function FineTuneCard() {
  const profile = useSearchStore((s) => s.profile);
  const updateProfile = useSearchStore((s) => s.updateProfile);
  const resetProfile = useSearchStore((s) => s.resetProfile);

  return (
    <details className="panel advanced">
      <summary>
        <h3>Fine-tune ranking</h3>
        <small>Optional</small>
      </summary>
      <label className="field inline">
        <span>Most years of experience you accept</span>
        <input type="number" min="0" max="15" value={profile.maxYears} onChange={(e) => updateProfile({ maxYears: +e.target.value })} />
      </label>
      <WeightedEditor
        title="Skills"
        hint="Points added when the keyword appears in the posting or its title."
        items={profile.skills}
        onChange={(skills) => updateProfile({ skills })}
      />
      <WeightedEditor
        title="Title boosts"
        hint="Points added when the job title contains the phrase."
        items={profile.titleBoost}
        onChange={(titleBoost) => updateProfile({ titleBoost })}
      />
      <TagEditor
        title="Title words that cost points"
        hint="Each match in the title subtracts 6 points."
        items={profile.softNeg}
        onChange={(softNeg) => updateProfile({ softNeg })}
      />
      <TagEditor
        title="Title words that cost more"
        hint="Each match in the title subtracts 10 points."
        items={profile.hardNeg}
        onChange={(hardNeg) => updateProfile({ hardNeg })}
      />
      <button type="button" className="btn" onClick={resetProfile}>Reset to defaults</button>
    </details>
  );
}
