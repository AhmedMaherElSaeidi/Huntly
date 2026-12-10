import "./LogPanel.scss";

export default function LogPanel({ lines }) {
  if (!lines.length) return null;
  return <pre className="log" aria-live="polite">{lines.join("\n")}</pre>;
}
