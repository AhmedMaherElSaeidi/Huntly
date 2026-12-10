import "./Hero.scss";

const v = (name) => ({ fill: `var(${name})` });

function Art() {
  return (
    <svg className="hero-art" viewBox="0 0 520 190" aria-hidden="true">
      <defs>
        <linearGradient id="art-body" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: "var(--ill-1)" }} />
          <stop offset="1" style={{ stopColor: "var(--ill-2)" }} />
        </linearGradient>
      </defs>
      <path d="M290 190L370 92 450 190z" style={v("--ill-soft")} opacity=".8" />
      <path d="M380 190L452 108 520 190z" style={v("--ill-soft")} />
      <g transform="rotate(8 235 100)">
        <rect x="178" y="26" width="112" height="146" rx="12" style={v("--ill-doc")} />
        <circle cx="206" cy="58" r="10" style={v("--ill-1")} />
        <rect x="196" y="72" width="20" height="8" rx="4" style={v("--ill-1")} />
        <rect x="226" y="52" width="46" height="6" rx="3" style={v("--ill-soft")} />
        <rect x="226" y="64" width="34" height="6" rx="3" style={v("--ill-soft")} />
        {[96, 112, 128, 144].map((y) => (
          <rect key={y} x="196" y={y} width={y % 32 ? 76 : 62} height="6" rx="3" style={v("--ill-soft")} />
        ))}
      </g>
      <path d="M78 76V58a14 14 0 0 1 14-14h42a14 14 0 0 1 14 14v18" fill="none" strokeWidth="12" style={{ stroke: "var(--ill-2)" }} />
      <rect x="40" y="70" width="150" height="124" rx="18" fill="url(#art-body)" />
      <path d="M40 124h150" stroke="#fff" strokeOpacity=".25" strokeWidth="3" />
      <rect x="100" y="110" width="30" height="28" rx="7" style={v("--ill-soft")} />
    </svg>
  );
}

export default function Hero({ title, subtitle }) {
  return (
    <section className="hero">
      <div>
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
      <Art />
    </section>
  );
}
