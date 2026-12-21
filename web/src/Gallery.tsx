import { useState } from "react";
import type { Experiment } from "./api";
import { formatValue, scale } from "./format";
import { useSize } from "./hooks";
import { useT, type Text } from "./i18n";
import { KalamSign } from "./KalamSign";

function headline(exp: Experiment, t: Text) {
  const m = exp.metrics;
  return exp.task === "classification"
    ? { value: `${(m.accuracy * 100).toFixed(1)}%`, label: t.testAccuracy }
    : { value: m.r2_test.toFixed(2), label: t.testR2 };
}

export function Gallery({ experiments }: { experiments: Experiment[] }) {
  const t = useT();
  const [line1, line2, moves] = t.galleryTitle;
  const diamonds = experiments.filter((e) => e.task === "regression");
  const students = experiments.filter((e) => e.task === "classification");
  const simple = experiments.find((e) => e.extras.coefficients && e.extras.observed && e.inputs.length === 1);

  return (
    <main className="gallery">
      <section className="signstage" aria-label={t.brand}>
        <KalamSign label={t.signLabel} />
      </section>
      <section className="hero">
        <div className="hero__text">
          <h1 className="hero__title">{line1}</h1>
          <p className="hero__lede">
            {line2} {moves}
          </p>
          <p className="hero__sub">{t.heroSub}</p>
          <a className="btn btn--light" href={`#/${(simple ?? experiments[0]).key}`}>
            {t.heroCta}
          </a>
        </div>
        {simple && <HeroProbe exp={simple} />}
      </section>

      <Chapter id="diamonds" tone="paper" title={t.chapterDiamonds} lede={t.chapterDiamondsLede} exps={diamonds} />
      <Chapter id="students" tone="tea" title={t.chapterStudents} lede={t.chapterStudentsLede} exps={students} />
    </main>
  );
}

function Chapter({ id, tone, title, lede, exps }: { id: string; tone: string; title: string; lede: string; exps: Experiment[] }) {
  const t = useT();
  return (
    <section className={`chapter chapter--${tone}`} aria-labelledby={`ch-${id}`}>
      <header className="chapter__head">
        <h2 id={`ch-${id}`} className="chapter__title">
          {title}
        </h2>
        <p className="chapter__lede">{lede}</p>
      </header>
      <ul className="rows">
        {exps.map((exp, i) => {
          const b = t.blurb[exp.key];
          const h = headline(exp, t);
          return (
            <li key={exp.key} style={{ ["--i" as string]: i }}>
              <a className="row" href={`#/${exp.key}`}>
                <span className="row__main">
                  <h3 className="row__title">{t.expTitle(exp)}</h3>
                  <span className="row__q">{b.question}</span>
                </span>
                <span className="row__metric">
                  <strong>{h.value}</strong>
                  <span>{h.label}</span>
                  <span className="row__model">{b.model}</span>
                  <span className="row__data">{b.data}</span>
                </span>
                <MiniChart exp={exp} />
                <span className="row__go" aria-hidden="true">
                  {t.arrowGo}
                </span>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/**
 * The page's one live thing: the simple model's real line over its real diamonds.
 * Point (or use the arrow keys) to weigh a stone; click to pin a baseline ring, the logo's idea.
 */
function HeroProbe({ exp }: { exp: Experiment }) {
  const t = useT();
  const [ref, size] = useSize<HTMLDivElement>();
  const rows = exp.extras.observed!.rows;
  const a = exp.extras.intercept ?? 0;
  const b = Object.values(exp.extras.coefficients ?? {})[0] ?? 0;
  const spec = exp.inputs[0];
  const lo = spec.kind === "number" ? spec.min : 0.2;
  const hi = Math.min(spec.kind === "number" ? spec.max : 2.5, 2.5);
  const [carat, setCarat] = useState(1);
  const [pin, setPin] = useState<number | null>(null);
  const price = (c: number) => a + b * c;
  const yMax = 19000;

  const pad = { l: 24, r: 24, t: 16, b: 34 };
  const w = size.width, hgt = size.height;
  const sx = scale(lo, hi, pad.l, w - pad.r);
  const sy = scale(0, yMax, hgt - pad.b, pad.t);
  const clamp = (c: number) => Math.min(hi, Math.max(lo, c));
  const fromEvent = (e: React.MouseEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return clamp(lo + ((e.clientX - r.left - pad.l) / (r.width - pad.l - pad.r)) * (hi - lo));
  };
  const c = +carat.toFixed(2);

  return (
    <figure className="probe">
      <div className="probe__read" aria-live="polite">
        <span className="probe__price">{formatValue(exp, Math.max(0, price(c)))}</span>
        <span className="probe__for">{t.probeFor(c.toFixed(2))}</span>
        {pin !== null && (
          <span className="probe__pin">{t.probePinned(pin.toFixed(2), formatValue(exp, Math.max(0, price(pin))))}</span>
        )}
      </div>
      <div ref={ref} className="probe__plot">
        {w > 0 && (
          <svg
            width={w}
            height={hgt}
            role="slider"
            tabIndex={0}
            aria-label={t.probeAria}
            aria-valuemin={lo}
            aria-valuemax={hi}
            aria-valuenow={c}
            aria-valuetext={`${c} ct, ${formatValue(exp, price(c))}`}
            onPointerMove={(e) => setCarat(fromEvent(e))}
            onPointerDown={(e) => setCarat(fromEvent(e))}
            onClick={(e) => setPin(+fromEvent(e).toFixed(2))}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight" || e.key === "ArrowUp") setCarat((v) => clamp(v + 0.05));
              else if (e.key === "ArrowLeft" || e.key === "ArrowDown") setCarat((v) => clamp(v - 0.05));
              else if (e.key === "Enter" || e.key === " ") setPin(c);
              else return;
              e.preventDefault();
            }}
          >
            {rows
              .filter((r) => r[0] <= hi)
              .map((r, i) => (
                <circle key={i} className="probe__obs" cx={sx(r[0])} cy={sy(r[1])} r={2.4} />
              ))}
            <line className="probe__line" x1={sx(lo)} y1={sy(price(lo))} x2={sx(hi)} y2={sy(price(hi))} />
            {[0.5, 1, 1.5, 2, 2.5].map((v) => (
              <text key={v} className="probe__tick" x={sx(v)} y={hgt - 10} textAnchor="middle">
                {v} ct
              </text>
            ))}
            {pin !== null && <circle className="probe__ring" cx={sx(pin)} cy={sy(price(pin))} r={11} />}
            <line className="probe__stem" x1={sx(c)} x2={sx(c)} y1={sy(price(c))} y2={hgt - pad.b} />
            <circle className="probe__dot" cx={sx(c)} cy={sy(price(c))} r={10} />
          </svg>
        )}
      </div>
      <figcaption className="probe__cap">{t.probeHint}</figcaption>
    </figure>
  );
}

/** Small, real-data previews: depressed vs not by the first swept input, held-out fit, and the carat–price cloud. */
function MiniChart({ exp }: { exp: Experiment }) {
  const W = 320, H = 120;
  let marks: React.ReactNode = null;
  if (exp.extras.holdout) {
    const { actual, predicted } = exp.extras.holdout;
    const sx = scale(0, 19000, 6, W - 6), sy = scale(-3000, 19000, H - 6, 6);
    marks = (
      <>
        {actual.slice(0, 300).map((a, i) => (
          <circle key={i} cx={sx(a)} cy={sy(predicted[i])} r={1.8} />
        ))}
        <line className="mini__line" x1={sx(0)} y1={sy(0)} x2={sx(19000)} y2={sy(19000)} />
      </>
    );
  } else if (exp.extras.observed) {
    const rows = exp.extras.observed.rows;
    const last = (r: number[]) => r[r.length - 1];
    if (exp.task === "classification") {
      const xs = rows.map((r) => r[0]);
      const sx = scale(Math.min(...xs), Math.max(...xs), 6, W - 6);
      marks = rows.slice(0, 400).map((r, i) => (
        <circle key={i} cx={sx(r[0])} cy={last(r) === 1 ? 34 + (i % 5) * 4 : 74 + (i % 5) * 4} r={1.8} className={last(r) === 1 ? "" : "mini__dim"} />
      ));
    } else {
      const sx = scale(0.2, 2.6, 6, W - 6), sy = scale(0, 19000, H - 6, 6);
      marks = rows.filter((r) => r[0] <= 2.6).map((r, i) => <circle key={i} cx={sx(r[0])} cy={sy(last(r))} r={1.8} />);
    }
  }
  return (
    <svg className="mini" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      {marks}
    </svg>
  );
}
