import type { Experiment, InputSpec, Prediction, Value } from "./api";
import { formatDelta, formatInput, formatValue, ltr } from "./format";
import { useTweened } from "./hooks";
import { useT, type Text } from "./i18n";

export interface Change {
  spec: InputSpec;
  from: Value;
  to: Value;
}

interface Props {
  exp: Experiment;
  prediction: Prediction | null;
  stale: boolean;
  baseline: Prediction | null;
  changes: Change[];
  actual: { value: number; row: number } | null;
  onPin: () => void;
  onUnpin: () => void;
  onRestore: () => void;
}

function Big({ exp, value, className }: { exp: Experiment; value: number; className: string }) {
  const shown = useTweened(value);
  return <span className={className}>{formatValue(exp, shown)}</span>;
}

function verdict(exp: Experiment, p: Prediction, t: Text) {
  if (exp.task !== "classification") return null;
  return p.label === 1 ? t.predictedSurvive : t.predictedNotSurvive;
}

function actualText(exp: Experiment, v: number, t: Text) {
  return exp.task === "classification" ? (v === 1 ? t.survived : t.didNotSurvive) : formatValue(exp, v);
}

export function Result({ exp, prediction, stale, baseline, changes, actual, onPin, onUnpin, onRestore }: Props) {
  const t = useT();
  const isClass = exp.task === "classification";
  const label = isClass ? t.chanceOfSurvival : t.targetLabel(exp);
  // Difference of the values as displayed, so "66% → 12%" reads as −54 pts, not a rounding artefact.
  const shownValue = (v: number) => (isClass ? Math.round(v * 100) / 100 : Math.round(v));
  const delta = prediction && baseline ? shownValue(prediction.value) - shownValue(baseline.value) : 0;
  const deltaShown = useTweened(delta);

  return (
    <section className={`result ${stale ? "is-stale" : ""} ${baseline ? "has-baseline" : ""}`} aria-label={t.prediction}>
      <div className="result__row">
        <div className="readout readout--now">
          <span className="eyebrow">{baseline ? t.now : label}</span>
          <div aria-live="polite" aria-atomic="true">
            {prediction ? <Big exp={exp} value={prediction.value} className="big" /> : <span className="big big--empty">—</span>}
          </div>
          <span className="readout__note">
            {stale ? (
              <strong className="warn">{t.fixInput}</strong>
            ) : (
              <>
                {prediction && verdict(exp, prediction, t)}
                {actual && (
                  <span className="actual">
                    {isClass && prediction ? " · " : ""}{t.actual}: {actualText(exp, actual.value, t)}
                    <span className="muted"> {t.rowHeldOut(actual.row)}</span>
                  </span>
                )}
              </>
            )}
          </span>
        </div>

        {baseline && prediction && (
          <>
            <div className="readout readout--base">
              <span className="eyebrow">{t.baseline}</span>
              <Big exp={exp} value={baseline.value} className="mid mid--base" />
            </div>
            <div className="readout readout--delta">
              <span className="eyebrow">{t.difference}</span>
              <span className={`mid mid--delta ${Math.abs(delta) < 1e-9 ? "is-zero" : ""}`}>
                {formatDelta(exp, deltaShown, t)}
              </span>
            </div>
          </>
        )}
      </div>

      {isClass && prediction?.probabilities && (
        <ProbabilityBar now={prediction.probabilities["1"]} base={baseline?.probabilities?.["1"]} />
      )}

      <div className="whatif">
        {!baseline ? (
          <>
            <button type="button" className="btn btn--primary" onClick={onPin} disabled={!prediction || stale}>
              <PinIcon /> {t.pinBaseline}
            </button>
            <span className="whatif__hint">
              <strong>{t.whatIf}</strong> {t.whatIfHint}
            </span>
          </>
        ) : (
          <>
            <ul className="changes" aria-label={t.changedInputs}>
              {changes.length === 0 ? (
                <li className="changes__empty">{t.changeAny}</li>
              ) : (
                changes.map((c) => (
                  <li key={c.spec.name} className="chip">
                    <span className="chip__name">{t.label(c.spec)}</span> {formatInput(c.spec, c.from, t)}
                    <span className="chip__arrow"> {t.arrow} </span>
                    <strong>{formatInput(c.spec, c.to, t)}</strong>
                  </li>
                ))
              )}
            </ul>
            <div className="whatif__actions">
              <button type="button" className="btn" onClick={onRestore} disabled={changes.length === 0}>
                {t.backToBaseline}
              </button>
              <button type="button" className="btn btn--ghost" onClick={onUnpin}>
                {t.unpin}
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

function ProbabilityBar({ now, base }: { now: number; base?: number }) {
  const t = useT();
  const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
  return (
    <div className="pbar">
      <div className="pbar__labels">
        <span>{t.barSurvived} {ltr(`${Math.round(now * 100)}%`)}</span>
        <span>{t.barNotSurvived} {ltr(`${Math.round((1 - now) * 100)}%`)}</span>
      </div>
      <div className="pbar__track" role="img" aria-label={t.survivedPercent(Math.round(now * 100))}>
        <div className="pbar__fill" style={{ width: pct(now) }} />
        {base !== undefined && <div className="pbar__base" style={{ insetInlineStart: pct(base) }} title={t.baseline} />}
      </div>
    </div>
  );
}

function PinIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M5 1.5h6l-1 4 2.5 3H3.5L6 5.5z M8 8.5v6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}
