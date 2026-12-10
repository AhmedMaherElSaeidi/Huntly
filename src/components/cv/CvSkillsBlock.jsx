import Block from "./Block";

export default function CvSkillsBlock({ section, skills }) {
  return (
    <Block title={section.title}>
      {section.groups.map((g, i) => (
        <div key={i} className="skill-group">
          {g.label && <small>{g.label}</small>}
          <div className="chips">
            {/* skills your ranking profile knows about are drawn bolder */}
            {g.items.map((s, k) => <span key={k} className={s.toLowerCase() in skills ? "chip hit" : "chip"}>{s}</span>)}
          </div>
        </div>
      ))}
    </Block>
  );
}
