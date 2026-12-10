import "./Hero.scss";

const v = (name) => ({ fill: `var(${name})` });

// The three pyramids of Giza. Each has a lit left face, a shaded right face and faint brick courses.
// apex/split/left/right are x positions; the base sits on y = 190.
const PYRAMIDS = [
  { id: "big", left: 352, apex: 456, split: 472, right: 566, top: 46 },
  { id: "mid", left: 292, apex: 368, split: 380, right: 446, top: 96 },
  { id: "small", left: 514, apex: 566, split: 573, right: 618, top: 130 },
];
const BASE = 190;
const RAYS = Array.from({ length: 12 }, (_, i) => ({ a: i * 30, long: i % 2 === 0 }));

function Pyramid({ id, left, apex, split, right, top }) {
  const leftFace = `${left},${BASE} ${apex},${top} ${split},${BASE}`;
  const rightFace = `${apex},${top} ${right},${BASE} ${split},${BASE}`;
  const courses = [0.25, 0.42, 0.58, 0.72, 0.86].map((t) => top + (BASE - top) * t);
  return (
    <g>
      <clipPath id={`pyr-${id}`}><polygon points={`${left},${BASE} ${apex},${top} ${right},${BASE}`} /></clipPath>
      <polygon points={leftFace} style={v("--ill-soft")} />
      <polygon points={rightFace} style={v("--ill-soft")} />
      <polygon points={rightFace} style={v("--ill-2")} opacity=".28" />
      <g clipPath={`url(#pyr-${id})`} className="art-lines">
        {courses.map((y) => <path key={y} d={`M${left - 10} ${y}H${right + 10}`} />)}
      </g>
      <path d={`M${apex} ${top}L${split} ${BASE}`} className="art-edge" />
    </g>
  );
}

// The Great Sphinx in profile, facing left: nemes headdress with lappets, flat brow, broken nose,
// long straight back, rounded haunch, extended paws and the tail resting along the flank.
function Sphinx() {
  return (
    <g transform="translate(452 125) scale(.86)">
      <ellipse cx="78" cy="80" rx="84" ry="3.2" style={v("--ill-2")} opacity=".28" />
      <path
        d="M2 80C0 76 0 68 5 66L36 66C40 66 42 62 43 57L38 52L38 41L33 40L29 40L28 36L25 31L27 26L27 21L29 14L32 9C40 5 52 5 60 9C64 14 68 30 74 42C80 44 100 42 118 43C136 44 150 52 152 64L152 80Z"
        fill="url(#art-stone)"
      />
      {/* lappet in front of the shoulder, and the cobra on the brow */}
      <path d="M38 41L44 40C42 46 42 52 43 57L38 52Z" style={v("--ill-1")} opacity=".3" />
      <path d="M29 14C27.5 11 29.5 8.5 32 9.5C31 11.5 31 13 31.5 14.5Z" style={v("--ill-doc")} opacity=".7" />
      {/* sunlit edges */}
      <path d="M33 8.5C41 4.6 52 4.6 60 8.5M75 42.5C82 44 100 42 118 43" className="art-sphinx-light" />
      {/* nemes stripes */}
      <path d="M36 12Q52 8 64 16M35 17Q52 13 67 24M36 23Q53 19 70 33M38 29Q54 26 72 41" className="art-sphinx-line" />
      {/* face: eye, mouth, nose and brow */}
      <path d="M26.5 31L28.5 34.5M28.5 36L32.5 36.5M28 21.5L32 20.5" className="art-sphinx-line" />
      <circle cx="30.5" cy="22.5" r="1.1" style={v("--ill-doc")} />
      {/* lappet, foreleg and paw toes */}
      <path d="M44 40C42 46 42 52 43 57M46 58C52 62 56 70 56 80M10 72V78M16 72V78M22 72V78" className="art-sphinx-line" />
      {/* haunch and tail */}
      <path d="M118 46C132 50 139 64 135 80M152 70C146 79 138 79 133 74" className="art-sphinx-line" />
    </g>
  );
}

function Art() {
  return (
    <svg className="hero-art" viewBox="0 0 640 200" aria-hidden="true">
      <defs>
        <linearGradient id="art-body" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: "var(--ill-1)" }} />
          <stop offset="1" style={{ stopColor: "var(--ill-2)" }} />
        </linearGradient>
        <linearGradient id="art-stone" x1=".1" y1="0" x2=".6" y2="1">
          <stop offset="0" style={{ stopColor: "var(--ill-1)" }} />
          <stop offset=".75" style={{ stopColor: "var(--ill-2)" }} />
        </linearGradient>
        <radialGradient id="art-moon-glow" cx=".5" cy=".5" r=".5">
          <stop offset="0" style={{ stopColor: "var(--ill-1)", stopOpacity: 0.45 }} />
          <stop offset="1" style={{ stopColor: "var(--ill-1)", stopOpacity: 0 }} />
        </radialGradient>
        <radialGradient id="art-sun-glow" cx=".5" cy=".5" r=".5">
          <stop offset="0" style={{ stopColor: "var(--sun-glow)", stopOpacity: 0.6 }} />
          <stop offset="1" style={{ stopColor: "var(--sun-glow)", stopOpacity: 0 }} />
        </radialGradient>
        <radialGradient id="art-sun-core" cx=".38" cy=".35" r=".75">
          <stop offset="0" style={{ stopColor: "var(--sun-1)" }} />
          <stop offset="1" style={{ stopColor: "var(--sun-2)" }} />
        </radialGradient>
      </defs>

      {/* sun and sky */}
      {/* light theme shows the sun, dark theme shows the moon (switched in Hero.scss) */}
      <g className="art-sun">
        <circle cx="520" cy="46" r="56" fill="url(#art-sun-glow)" />
        <g className="art-rays">
          {RAYS.map(({ a, long }) => <path key={a} d={long ? "M520 20V11" : "M520 21V16"} transform={`rotate(${a} 520 46)`} />)}
        </g>
        <circle cx="520" cy="46" r="18" fill="url(#art-sun-core)" />
      </g>
      <g className="art-moon">
        <circle cx="520" cy="46" r="46" fill="url(#art-moon-glow)" />
        <circle cx="520" cy="46" r="17" style={v("--ill-1")} opacity=".55" />
        <circle cx="514" cy="40" r="3.2" style={v("--ill-2")} opacity=".3" />
        <circle cx="526" cy="52" r="4" style={v("--ill-2")} opacity=".25" />
        <circle cx="524" cy="38" r="2" style={v("--ill-2")} opacity=".25" />
      </g>
      <path d="M300 30h26M312 22h14M570 84h22" className="art-sky" />

      {/* pyramids, back to front */}
      {PYRAMIDS.map((p) => <Pyramid key={p.id} {...p} />)}

      {/* dunes in front of the pyramid bases */}
      <path d="M250 200C300 178 352 186 410 180C470 174 540 188 640 176V200Z" style={v("--ill-soft")} />
      <path d="M330 200C390 190 450 194 500 190C560 186 600 192 640 188V200Z" style={v("--ill-1")} opacity=".18" />

      <Sphinx />

      {/* document */}
      <g transform="rotate(8 235 100)">
        <rect x="178" y="26" width="112" height="146" rx="12" style={v("--ill-doc")} />
        <circle cx="206" cy="58" r="10" style={v("--ill-1")} />
        <rect x="196" y="72" width="20" height="8" rx="4" style={v("--ill-1")} />
        <rect x="226" y="52" width="46" height="6" rx="3" style={v("--ill-soft")} />
        <rect x="226" y="64" width="34" height="6" rx="3" style={v("--ill-soft")} />
        {[96, 112, 128, 144].map((y) => (
          <rect key={y} x="196" y={y} width={y % 32 ? 76 : 62} height="6" rx="3" style={v("--ill-soft")} />
        ))}
        <path d="M262 150l5 5 10-11" className="art-check" />
      </g>

      {/* briefcase */}
      <ellipse cx="115" cy="197" rx="86" ry="4" style={v("--ill-2")} opacity=".18" />
      <path d="M78 76V58a14 14 0 0 1 14-14h42a14 14 0 0 1 14 14v18" fill="none" strokeWidth="12" style={{ stroke: "var(--ill-2)" }} />
      <rect x="40" y="70" width="150" height="124" rx="18" fill="url(#art-body)" />
      <path d="M40 124h150" stroke="#fff" strokeOpacity=".25" strokeWidth="3" />
      <path d="M52 82h126" stroke="#fff" strokeOpacity=".16" strokeWidth="2" strokeDasharray="5 5" />
      <rect x="100" y="110" width="30" height="28" rx="7" style={v("--ill-soft")} />
      <rect x="110" y="120" width="10" height="9" rx="3" style={v("--ill-2")} opacity=".55" />
    </svg>
  );
}

export default function Hero({ title, subtitle }) {
  return (
    <section className="hero">
      <div className="hero-text">
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>
      <Art />
    </section>
  );
}