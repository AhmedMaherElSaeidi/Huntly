import Block from "./Block";

const CURRENT = /present|current|now|ongoing/i;
function duration(date) {
  const years = date.match(/(?:19|20)\d{2}/g);
  if (!years) return "";
  const n = (CURRENT.test(date) ? new Date().getFullYear() : +(years[1] ?? years[0])) - +years[0];
  return n > 0 ? `${n} year${n > 1 ? "s" : ""}` : "";
}
const pretty = (d) => d.replace(/\s*[-—–]\s*|\s+to\s+/gi, " – ");

/** Experience, education, projects: a timeline card with one entry per job or degree. */
export default function CvEntriesBlock({ section, hl }) {
  const work = /experience|employment|work/i.test(section.title);
  return (
    <Block title={section.title} timeline>
      {section.entries.map((e, i) => {
        const bullets = e.lines.filter((l) => l.type === "li"), notes = e.lines.filter((l) => l.type === "ln");
        const meta = [work && e.date ? duration(e.date) : "", e.date ? pretty(e.date) : ""].filter(Boolean).join(" • ");
        return (
          <article key={i} className="entry">
            {e.title && <h4>{hl(e.title)}</h4>}
            {meta && <p className="when">{meta}</p>}
            {notes.map((n, k) => <p key={k} className="note-line">{hl(n.text)}</p>)}
            {bullets.length > 0 && <ul>{bullets.map((b, k) => <li key={k}>{hl(b.text)}</li>)}</ul>}
          </article>
        );
      })}
    </Block>
  );
}
