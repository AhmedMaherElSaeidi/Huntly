import Block from "./Block";

const site = (v) => (/linkedin/i.test(v) ? "LinkedIn" : /github/i.test(v) ? "GitHub" : "Website");
const shown = (v) => v.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
const url = (v) => (/^https?:/i.test(v) ? v : `https://${v.replace(/^www\./i, "www.")}`);

/** "Personal Information": labelled fields built from the parsed header. */
export default function CvHeaderBlock({ header }) {
  const of = (kind) => header.contacts.filter((c) => c.kind === kind);
  const [place, ...other] = of("text");
  const fields = [
    header.name && { label: "Full Name", value: header.name },
    header.headline && { label: "Title", value: header.headline },
    ...of("mail").map((c) => ({ label: "Email", value: c.value })),
    ...of("phone").map((c) => ({ label: "Phone", value: c.value })),
    place && { label: "Location", value: place.value },
    ...other.map((c) => ({ label: "Other", value: c.value })),
    ...(header.extra || []).map((e) => ({ label: e.label, value: e.value })),
    ...of("link").map((c) => ({ label: site(c.value), value: shown(c.value), href: url(c.value) })),
  ].filter(Boolean);
  return (
    <Block title="Personal Information">
      <div className="fields">
        {fields.map((f, i) => (
          <div key={i} className="fi">
            <small>{f.label}</small>
            {f.href ? <a href={f.href} target="_blank" rel="noreferrer">{f.value}</a> : <b>{f.value}</b>}
          </div>
        ))}
      </div>
    </Block>
  );
}
