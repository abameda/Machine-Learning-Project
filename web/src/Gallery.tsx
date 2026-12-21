import type { Experiment } from "./api";
import { scale } from "./format";
import { useT, type Text } from "./i18n";

function headline(exp: Experiment, t: Text) {
  const m = exp.metrics;
  return exp.task === "classification"
    ? { value: `${(m.accuracy * 100).toFixed(1)}%`, label: t.testAccuracy }
    : { value: m.r2_test.toFixed(2), label: t.testR2 };
}

export function Gallery({ experiments }: { experiments: Experiment[] }) {
  const t = useT();
  const [line1, line2, moves] = t.galleryTitle;
  return (
    <main className="gallery">
      <header className="gallery__intro">
        <p className="eyebrow">{t.galleryEyebrow}</p>
        <h1 className="gallery__title">
          {line1}
          <br />
          {line2} <em>{moves}</em>
        </h1>
      </header>
      <ol className="gallery__grid">
        {experiments.map((exp, i) => {
          const b = t.blurb[exp.key];
          const h = headline(exp, t);
          return (
            <li key={exp.key} style={{ ["--i" as string]: i }}>
              <a className="exhibit" href={`#/${exp.key}`}>
                <span className="exhibit__num">0{i + 1}</span>
                <MiniChart exp={exp} />
                <span className="exhibit__model">{b.model}</span>
                <h2 className="exhibit__title">{t.expTitle(exp)}</h2>
                <p className="exhibit__q">{b.question}</p>
                <span className="exhibit__foot">
                  <span>
                    <strong>{h.value}</strong> {h.label}
                  </span>
                  <span className="muted">{b.data}</span>
                </span>
                <span className="exhibit__cta">{t.openExperiment}</span>
              </a>
            </li>
          );
        })}
      </ol>
    </main>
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
