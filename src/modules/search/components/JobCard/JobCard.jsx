import { formatYears } from "../../utils/experience";
import { cleanUrl } from "../../utils/jobId";
import "./JobCard.scss";

export default function JobCard({ job: j, tone }) {
  return (
    <li className={`job ${tone}`}>
      <div className="score" title="Match score"><b>{j.score}</b></div>
      <div className="job-body">
        <a className="job-title" href={cleanUrl(j.link)} target="_blank" rel="noreferrer">{j.title}</a>
        <p className="meta">
          <span>{j.companyName}</span>
          <span>{j.country || j.location}</span>
          <span>{j.postedAt}</span>
        </p>
        <div className="chips">
          {j.kindLabel && <span className="chip">{j.kindLabel}</span>}
          <span className="chip">Years: {formatYears(j)}</span>
          {j.seniorityLevel && <span className="chip">{j.seniorityLevel}</span>}
          {j.fits !== undefined && (
            <span className={`chip ${j.fits ? "ok" : "warn"}`}>{j.fits ? "Fits your years" : "Wants more years"}</span>
          )}
          {j.access && <span className="chip">{j.access}</span>}
          {j.tier && <span className={`chip ${j.tier.startsWith("Explicit") ? "ok" : "warn"}`}>{j.tier}</span>}
          {j.skills?.map((s) => <span key={s} className="chip skill">{s}</span>)}
        </div>
        {j.evidence && <p className="evidence">{j.evidence.replace(/&amp;/g, "&")}</p>}
      </div>
    </li>
  );
}
