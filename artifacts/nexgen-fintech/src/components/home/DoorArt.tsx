import type { ProductKey } from "@/data/site-data";

const INK = "#331238",
  GOLD = "#F6B01E",
  PINK = "#D93A73",
  TEAL = "#0F7C78",
  PALE = "#F3EEF5";

/** Carved, brass-studded house door. */
function HomeLeaf() {
  return (
    <svg viewBox="0 0 100 400" preserveAspectRatio="none" aria-hidden="true">
      <path fill={TEAL} d="M0 0h100v400H0z" />
      <path fill="#0A5F5C" d="M0 0h7v400H0zM94 0h6v400h-6z" />
      {[18, 142, 268].map((y) => (
        <g key={y}>
          <path fill="#0A5F5C" d={`M18 ${y}h64v104H18z`} />
          <path fill="#1C938E" d={`M24 ${y + 8}h52v88H24z`} />
          <path fill={TEAL} d={`M50 ${y + 14}l20 38-20 38-20-38z`} />
          <path fill={GOLD} d={`M50 ${y + 36}l8 16-8 16-8-16z`} />
        </g>
      ))}
      {[132, 257, 386].map((y) =>
        [18, 34, 50, 66, 82].map((x) => (
          <ellipse
            key={`${x}-${y}`}
            cx={x}
            cy={y}
            rx="3.4"
            ry="3.4"
            fill={GOLD}
          />
        )),
      )}
      <ellipse
        cx="88"
        cy="206"
        rx="7"
        ry="10"
        fill="none"
        stroke={GOLD}
        strokeWidth="3.5"
      />
    </svg>
  );
}

/** Tall louvred door of an older building. */
function PropertyLeaf() {
  return (
    <svg viewBox="0 0 100 400" preserveAspectRatio="none" aria-hidden="true">
      <path fill={PINK} d="M0 0h100v400H0z" />
      <path
        fill="#B52459"
        d="M0 0h7v400H0zM16 16h68v216H16zM16 256h68v126H16z"
      />
      {Array.from({ length: 15 }, (_, i) => (
        <path key={i} fill="#EC5E92" d={`M18 ${20 + i * 14}h64v7H18z`} />
      ))}
      <path fill={PINK} d="M24 266h52v106H24z" />
      <path fill="#EC5E92" d="M24 266h52v5H24z" />
      <path fill={GOLD} d="M86 216h8v46h-8z" />
    </svg>
  );
}

/** Rolling shop shutter. */
function BusinessShutter() {
  return (
    <svg viewBox="0 0 200 400" preserveAspectRatio="none" aria-hidden="true">
      <path fill="#CFC2D6" d="M0 0h200v400H0z" />
      {Array.from({ length: 25 }, (_, i) => (
        <g key={i}>
          <path fill={PALE} d={`M0 ${i * 15.5}h200v6H0z`} />
          <path fill="#A794B1" d={`M0 ${i * 15.5 + 12}h200v3.5H0z`} />
        </g>
      ))}
      <path fill={INK} d="M0 386h200v14H0zM84 350h32v12H84z" />
      <path fill={GOLD} d="M93 362h14v18H93z" />
    </svg>
  );
}

/** Flat door with a security grille. */
function PersonalLeaf() {
  return (
    <svg viewBox="0 0 200 400" preserveAspectRatio="none" aria-hidden="true">
      <path fill="#6B2F76" d="M0 0h200v400H0z" />
      <path
        fill="#532060"
        d="M0 0h12v400H0zM30 28h140v148H30zM30 206h140v164H30z"
      />
      <path fill={GOLD} d="M38 36h124v132H38z" />
      <path
        stroke="#532060"
        strokeWidth="6"
        fill="none"
        d="M69 36v132M100 36v132M131 36v132M38 102h124M100 64l31 38-31 38-31-38z"
      />
      <path fill="#7F3E8B" d="M42 218h116v140H42z" />
      <path fill={PALE} d="M70 240h60v20H70z" />
      <circle cx="184" cy="206" r="8" fill={GOLD} />
    </svg>
  );
}

export function DoorLeaves({ kind }: { kind: ProductKey }) {
  if (kind === "business") {
    return (
      <span className="kd-shutter-clip">
        <span className="kd-shutter">
          <BusinessShutter />
        </span>
      </span>
    );
  }
  if (kind === "personal")
    return (
      <span className="kd-leaf is-single">
        <PersonalLeaf />
      </span>
    );
  const Leaf = kind === "home" ? HomeLeaf : PropertyLeaf;
  return (
    <>
      <span className="kd-leaf is-left">
        <Leaf />
      </span>
      <span className="kd-leaf is-right">
        <Leaf />
      </span>
    </>
  );
}

/** What sits above each opening: fanlight, lattice, awning, plain glass. */
export function Transom({ kind }: { kind: ProductKey }) {
  if (kind === "home") {
    return (
      <svg className="kd-transom" viewBox="0 0 200 100" aria-hidden="true">
        <path d="M0 100a100 100 0 0 1 200 0z" fill="hsl(var(--kf-frame))" />
        {[0, 1, 2, 3, 4].map((i) => (
          <path
            key={i}
            d="M58 97 12 97A88 88 0 0 1 24 54L64 77A42 42 0 0 0 58 97Z"
            fill={i % 2 ? PALE : PINK}
            transform={`rotate(${i * 36.5 - 1} 100 100)`}
          />
        ))}
        <path d="M70 100a30 30 0 0 1 60 0z" fill={GOLD} />
      </svg>
    );
  }
  if (kind === "lap") {
    return (
      <svg className="kd-transom" viewBox="0 0 200 64" aria-hidden="true">
        <path d="M0 0h200v64H0z" fill="hsl(var(--kf-frame))" />
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i} transform={`translate(${12 + i * 36} 12)`} fill={PALE}>
            <path d="M16 0l5 11 11 9-11 9-5 11-5-11-11-9 11-9z" />
            <path d="M0 0h6L0 8zM32 0v8l-6-8zM0 40v-8l6 8zM32 40h-6l6-8z" />
          </g>
        ))}
      </svg>
    );
  }
  if (kind === "business") {
    return (
      <svg
        className="kd-transom is-awning"
        viewBox="0 0 220 66"
        aria-hidden="true"
      >
        {Array.from({ length: 10 }, (_, i) => (
          <path
            key={i}
            d={`M${i * 18 + 20} 0h18L${(i + 1) * 22} 48a11 14 0 0 1-22 0z`}
            fill={i % 2 ? PALE : TEAL}
          />
        ))}
      </svg>
    );
  }
  return (
    <svg className="kd-transom" viewBox="0 0 160 44" aria-hidden="true">
      <path d="M0 0h160v44H0z" fill="hsl(var(--kf-frame))" />
      <path d="M10 10h66v28H10zM84 10h66v28H84z" fill={PALE} />
      <path d="M30 10h14L26 38H12zM104 10h14l-18 28H86z" fill={GOLD} />
    </svg>
  );
}

/** Flower garland hung across a door that has just been opened. */
export function Toran() {
  const pts = [
    [8, 5],
    [24, 14],
    [40, 21],
    [56, 25],
    [72, 23],
    [88, 15],
    [100, 7],
    [112, 15],
    [128, 23],
    [144, 25],
    [160, 21],
    [176, 14],
    [192, 5],
  ];
  return (
    <svg className="kd-toran" viewBox="0 0 200 62" aria-hidden="true">
      {[24, 56, 100, 144, 176].map((x) => (
        <path key={x} d={`M${x} 18q9 17 0 36q-9-19 0-36z`} fill="#1C938E" />
      ))}
      {pts.map(([x, y], i) => (
        <circle key={x} cx={x} cy={y} r="8.6" fill={i % 2 ? PALE : PINK} />
      ))}
      {pts.map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="3" fill={GOLD} />
      ))}
    </svg>
  );
}
