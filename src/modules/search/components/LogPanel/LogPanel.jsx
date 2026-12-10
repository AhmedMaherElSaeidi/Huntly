import "./LogPanel.scss";

function formatUsd(cost) {
  if (typeof cost !== "number") return null;
  return `$${cost.toFixed(cost > 0 && cost < 0.01 ? 4 : 3)}`;
}

function formatStepName(name) {
  if (name === "home_onsite") return "Single country (onsite)";
  if (name === "home_remote") return "Single country (remote)";
  if (name === "visa_country") return "Single country (visa)";
  if (name.startsWith("visa_")) {
    return `${name.slice(5).replace(/_/g, " ")} (visa)`;
  }
  const siteMatch = name.match(/^site_(.+)_(onsite|remote)$/);
  if (siteMatch) {
    return `${siteMatch[1].replace(/_/g, " ")} (${siteMatch[2]})`;
  }
  return name;
}

function statusTone(status) {
  if (status === "SUCCEEDED") return "ok";
  if (status === "ERROR" || status === "FAILED" || status === "ABORTED" || status === "TIMED-OUT") return "warn";
  if (status === "RUNNING" || status === "READY" || status === "STARTING") return "active";
  return "";
}

export default function LogPanel({ lines = [], steps = [] }) {
  if (!lines.length && !steps.length) return null;

  const totalItems = steps.reduce((sum, s) => sum + (typeof s.itemsCount === "number" ? s.itemsCount : 0), 0);
  const costSteps = steps.filter((s) => typeof s.costUsd === "number");
  const totalCost = costSteps.reduce((sum, s) => sum + s.costUsd, 0);

  return (
    <section className="panel log-panel" aria-live="polite">
      {steps.length > 0 && (
        <>
          <header className="log-head">
            <h4>Apify runs &amp; cost</h4>
            <div className="log-totals">
              <span>{totalItems} results</span>
              {costSteps.length > 0 && <b>Total: {formatUsd(totalCost)}</b>}
            </div>
          </header>

          <ul className="log-steps">
            {steps.map((s) => {
              const cost = formatUsd(s.costUsd);
              const secs = s.elapsedMs ? `${Math.round(s.elapsedMs / 1000)}s` : "";
              return (
                <li key={s.name} className="log-step">
                  <div className="log-step-main">
                    <strong className="log-step-name">{formatStepName(s.name)}</strong>
                    <span className="log-step-meta">
                      {s.urlsCount ? `${s.urlsCount} URL${s.urlsCount === 1 ? "" : "s"}` : ""}
                      {secs ? ` · ${secs}` : ""}
                    </span>
                  </div>
                  <div className="log-step-stats">
                    {typeof s.itemsCount === "number" && <span className="chip">{s.itemsCount} items</span>}
                    {cost && <span className="chip skill">{cost}</span>}
                    <span className={`chip ${statusTone(s.status)}`}>{s.status}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {lines.length > 0 && <pre className="log">{lines.join("\n")}</pre>}
    </section>
  );
}
