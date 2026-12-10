import Block from "./Block";

export default function CvTextBlock({ section, hl }) {
  const title = /summary|profile|about|objective/i.test(section.title) ? "Professional Summary" : section.title;
  return (
    <Block title={title}>
      {section.paragraphs.map((p, i) => <p key={i} className="para">{hl(p)}</p>)}
    </Block>
  );
}
