import Icon from "../ui/Icon";

const ICONS = [[/personal|summary|profile|about|objective/, "user"], [/experience|employment|work/, "briefcase"], [/education|course|academic/, "cap"],
  [/project/, "folder"], [/skill|technolog|tool|stack|language|interest/, "code"], [/certif|award|achiev/, "award"]];
export const iconFor = (title) => ICONS.find(([re]) => re.test(title.toLowerCase()))?.[1] ?? "file";

/** The card every CV section sits in. `timeline` swaps the icon tile for a round node on a vertical rail. */
export default function Block({ title, timeline, children }) {
  if (timeline) {
    return (
      <section className="panel block timeline">
        <div className="rail"><span className="node"><Icon name={iconFor(title)} /></span></div>
        <div className="tl-body"><h3>{title}</h3>{children}</div>
      </section>
    );
  }
  return (
    <section className="panel block">
      <header className="block-head"><span className="tile"><Icon name={iconFor(title)} /></span><h3>{title}</h3></header>
      {children}
    </section>
  );
}
