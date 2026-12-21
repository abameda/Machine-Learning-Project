import { useEffect, useId, useRef } from "react";
import { useT } from "./i18n";

/**
 * Kalam Data's hanging café sign. The board hangs from a wall bracket, LED letters boot with an
 * old-power flicker, and a tea glass rides on top. Motion is a small physics loop:
 *  - the board is a damped pendulum pushed by a gentle wind;
 *  - the tea surface stays level (counter-rotates) and lags behind, so it sloshes;
 *  - the steam leans with the wind.
 * In right-to-left pages the bracket and glass are mirrored, so the bracket always comes out of
 * the wall on the reading-start side; the lettering itself never mirrors.
 * "full" is the big scene (home, footer); "nav" is the same sign cut to hang off the page edge in the header.
 */
type Variant = "full" | "nav";

const BOARD =
  "M132 110h416a22 22 0 0 1 22 22v176a22 22 0 0 1-22 22H232l-52 42v-42h-48a22 22 0 0 1-22-22V132a22 22 0 0 1 22-22z";

/** The board pivots between its two chains. */
const PIVOT_X = 340, PIVOT_Y = 40;
const GLASS_X = 519, GLASS_Y = 96;

const SPEC = {
  full: { viewBox: "0 0 680 392", wall: 136, ledSize: 6, ledR: 2.3, bulbGap: 20.2, bulbR: 3.2, word: { y: 240, size: 112 }, sub: true },
  nav: { viewBox: "60 0 560 380", wall: 60, ledSize: 8, ledR: 3.1, bulbGap: 28, bulbR: 4.8, word: { y: 258, size: 124 }, sub: false },
};

/** With `loading`, the marquee bulbs run round the frame one after another, like a spinner. */
export function KalamSign({ variant = "full", label, loading = false }: { variant?: Variant; label: string; loading?: boolean }) {
  const t = useT();
  const rtl = t.dir === "rtl";
  const id = useId().replace(/:/g, "");
  const swing = useRef<SVGGElement>(null);
  const liquid = useRef<SVGGElement>(null);
  const steam = useRef<SVGGElement>(null);
  const spec = SPEC[variant];
  const mirror = rtl ? "matrix(-1 0 0 1 680 0)" : undefined;

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // A rotation drawn inside the mirrored glass turns the other way on screen.
    const m = rtl ? -1 : 1;
    let a = 0, va = 0; // board angle, deg
    let s = 0, vs = 0; // tea surface angle in the world, deg
    let last = performance.now(), raf = 0;

    const step = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      const wind = 12 * Math.sin(now / 900) + 4 * Math.sin(now / 370);
      va += (-9 * a - 1.6 * va + wind) * dt;
      a += va * dt;
      // The tea wants to stay level; it lags and overshoots a little.
      vs += (-26 * s - 2.2 * vs) * dt - va * dt * 0.9;
      s += vs * dt;
      swing.current?.setAttribute("transform", `rotate(${a.toFixed(3)} ${PIVOT_X} ${PIVOT_Y})`);
      liquid.current?.setAttribute("transform", `rotate(${(m * (-a + s)).toFixed(3)} ${GLASS_X} ${GLASS_Y})`);
      steam.current?.setAttribute(
        "transform",
        `translate(${GLASS_X} 52) skewX(${(m * -a * 3.5).toFixed(3)}) translate(${-GLASS_X} -52)`,
      );
      raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [rtl]);

  const bulbs = bulbRing(138, 138, 404, 164, spec.bulbGap);
  const wall = spec.wall;

  return (
    <svg className={`ksign ksign--${variant} ${loading ? "ksign--loading" : ""}`} viewBox={spec.viewBox} role="img" aria-label={label} focusable="false">
      <defs>
        <pattern id={`led${id}`} width={spec.ledSize} height={spec.ledSize} patternUnits="userSpaceOnUse">
          <circle cx={spec.ledSize / 2} cy={spec.ledSize / 2} r={spec.ledR} className="ksign__led" />
        </pattern>
        <pattern id={`off${id}`} width={spec.ledSize} height={spec.ledSize} patternUnits="userSpaceOnUse">
          <circle cx={spec.ledSize / 2} cy={spec.ledSize / 2} r={spec.ledR} fill="#2B3A3C" />
        </pattern>
        <pattern id={`mash${id}`} width="28" height="28" patternUnits="userSpaceOnUse">
          <path d="M14 3l3.2 7.8L25 14l-7.8 3.2L14 25l-3.2-7.8L3 14l7.8-3.2z" fill="none" stroke="#1C4650" strokeWidth="1" />
        </pattern>
        <filter id={`glow${id}`} x="-20%" y="-40%" width="140%" height="180%">
          <feGaussianBlur stdDeviation="3.5" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id={`glow2${id}`} x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="2.5" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id={`soft${id}`} x="-200%" y="-50%" width="500%" height="200%">
          <feGaussianBlur stdDeviation="1.8" />
        </filter>
        <clipPath id={`in${id}`}>
          <path d="M496.5 60h45l-5.6 42H502.1z" />
        </clipPath>
        <linearGradient id={`tea${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#C8621E" />
          <stop offset=".45" stopColor="#9A3A12" />
          <stop offset="1" stopColor="#5E1D08" />
        </linearGradient>
        <linearGradient id={`glass${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity=".28" />
          <stop offset=".25" stopColor="#fff" stopOpacity=".06" />
          <stop offset=".8" stopColor="#fff" stopOpacity=".04" />
          <stop offset="1" stopColor="#fff" stopOpacity=".22" />
        </linearGradient>
      </defs>

      {/* Wall plate and bracket, out of the wall on the reading-start side. */}
      <g aria-hidden="true" transform={mirror}>
        <rect x={wall} y="22" width="14" height="32" rx="3" fill="#4A3A2C" />
        <rect x={wall + 12} y="35" width={466 - wall - 12} height="9" rx="4.5" fill="#6B5440" />
        <circle cx="472" cy="39.5" r="9" fill="none" stroke="#6B5440" strokeWidth="5" />
      </g>

      <g ref={swing} className="ksign__swing" aria-hidden="true">
        <g stroke="#8A7A68" strokeWidth="3.5" strokeDasharray="6 4">
          <line x1="230" y1="44" x2="230" y2="110" />
          <line x1="450" y1="44" x2="450" y2="110" />
        </g>
        <path d={BOARD} fill="#12343D" />
        <path d={BOARD} fill={`url(#mash${id})`} />
        <rect x="126" y="126" width="428" height="188" rx="12" fill="none" stroke="#C9A15A" strokeWidth="2" />
        <circle cx="230" cy="110" r="5" fill="#C9A15A" />
        <circle cx="450" cy="110" r="5" fill="#C9A15A" />
        <g filter={`url(#glow2${id})`}>
          {bulbs.map(([x, y], i) => (
            <circle
              key={i}
              cx={x}
              cy={y}
              r={spec.bulbR}
              className={`ksign__bulb ${i % 2 ? "ksign__bulb--b" : ""}`}
              style={{ ["--lag" as string]: `${(-1.4 * i) / bulbs.length}s` }}
            />
          ))}
        </g>

        <text x="340" y={spec.word.y} textAnchor="middle" className="ksign__word" fontSize={spec.word.size} fill={`url(#off${id})`}>
          كلام داتا
        </text>
        <text
          x="340"
          y={spec.word.y}
          textAnchor="middle"
          className="ksign__word"
          fontSize={spec.word.size}
          fill={`url(#led${id})`}
          filter={`url(#glow${id})`}
        >
          <tspan className="ksign__w1">كلام</tspan> <tspan className="ksign__w2">داتا</tspan>
        </text>
        {spec.sub && (
          <text x="340" y="294" textAnchor="middle" className="ksign__sub" lang="en" filter={`url(#glow2${id})`}>
            KALAM DATA • ML EXHIBIT
          </text>
        )}

        <g transform={mirror}>
          <g ref={steam} className="ksign__steam" filter={`url(#soft${id})`}>
            <path className="ksign__wisp" d="M511 50 C504 41, 518 33, 511 24 S503 12, 512 3" strokeWidth="4" />
            <path className="ksign__wisp ksign__wisp--2" d="M524 50 C531 40, 517 31, 525 21 S533 9, 524 1" strokeWidth="3.5" />
            <path className="ksign__wisp ksign__wisp--3" d="M518 49 C513 40, 523 35, 517 27 S512 18, 519 10" strokeWidth="3" />
          </g>
          <ellipse cx="519" cy="110" rx="27" ry="2.5" fill="#000" opacity=".35" />
          <g clipPath={`url(#in${id})`}>
            <g ref={liquid} className="ksign__liquid">
              <rect x="470" y="68" width="100" height="60" fill={`url(#tea${id})`} />
              <rect x="470" y="68" width="100" height="2.2" fill="#E89A4E" opacity=".9" />
              <rect x="470" y="70.2" width="100" height="2" fill="#F2C28A" opacity=".25" />
              <g transform="rotate(-20 527 68)">
                <ellipse cx="527" cy="68" rx="6" ry="2.6" fill="#4E8A3E" />
                <line x1="521.5" y1="68" x2="532.5" y2="68" stroke="#2F5E28" strokeWidth=".8" />
              </g>
              <circle className="ksign__bub" cx="508" cy="98" r="1.2" />
              <circle className="ksign__bub ksign__bub--2" cx="520" cy="100" r="1" />
              <circle className="ksign__bub ksign__bub--3" cx="530" cy="97" r="1.1" />
            </g>
          </g>
          <path
            d="M494 56h50l-6.2 46.5a3 3 0 0 1-3 2.6H503.2a3 3 0 0 1-3-2.6z"
            fill={`url(#glass${id})`}
            stroke="#E8F1EE"
            strokeOpacity=".55"
            strokeWidth="1.2"
          />
          <path d="M500.2 102.5h37.6l-.8 6a3 3 0 0 1-3 2.5h-30a3 3 0 0 1-3-2.5z" fill="#DDE9E6" opacity=".35" />
          <g stroke="#fff" strokeOpacity=".18" strokeWidth="1">
            <line x1="505" y1="58" x2="508" y2="100" />
            <line x1="519" y1="58" x2="519" y2="100" />
            <line x1="533" y1="58" x2="530" y2="100" />
          </g>
          <path d="M497.5 60 L502 98" stroke="#fff" strokeOpacity=".5" strokeWidth="2.2" strokeLinecap="round" />
          <rect x="492.5" y="53.5" width="53" height="4" rx="2" fill="#F0F6F4" opacity=".55" />
        </g>
      </g>
    </svg>
  );
}

/** Marquee bulbs around the inner frame, clockwise from the top-left corner. */
function bulbRing(x0: number, y0: number, w: number, h: number, gap: number): [number, number][] {
  const pts: [number, number][] = [];
  const nx = Math.round(w / gap), ny = Math.round(h / gap);
  for (let i = 0; i < nx; i++) pts.push([x0 + (w * i) / nx, y0]);
  for (let i = 0; i < ny; i++) pts.push([x0 + w, y0 + (h * i) / ny]);
  for (let i = 0; i < nx; i++) pts.push([x0 + w - (w * i) / nx, y0 + h]);
  for (let i = 0; i < ny; i++) pts.push([x0, y0 + h - (h * i) / ny]);
  return pts;
}
