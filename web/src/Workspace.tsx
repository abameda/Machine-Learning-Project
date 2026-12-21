import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api, InputErrors, type Curve, type Experiment, type Prediction, type Sample, type Value } from "./api";
import { Controls, sameValue } from "./Controls";
import { Result, type Change } from "./Result";
import { HowItWorks } from "./HowItWorks";
import { ResponseCurve } from "./charts/ResponseCurve";
import { HoldoutScatter } from "./charts/HoldoutScatter";
import { labelFor } from "./format";
import { useI18n, useT } from "./i18n";

interface Baseline {
  inputs: Record<string, Value>;
  prediction: Prediction;
  curve: Curve | null;
}

/** Number fields are edited as text; send numbers when they parse, raw text otherwise so the API can explain. */
function toPayload(exp: Experiment, draft: Record<string, Value>): Record<string, Value> {
  const out: Record<string, Value> = {};
  for (const spec of exp.inputs) {
    const v = draft[spec.name];
    if (spec.kind === "number") {
      const s = String(v ?? "").trim();
      const n = Number(s);
      out[spec.name] = s !== "" && Number.isFinite(n) ? n : s;
    } else out[spec.name] = v;
  }
  return out;
}

/** Number fields hold editable text; choice fields keep the option's own type (a numeric option stays a number). */
const toDraft = (exp: Experiment, inputs: Record<string, Value>) =>
  Object.fromEntries(
    exp.inputs.map((s) => {
      const v = inputs[s.name];
      return [s.name, s.kind === "number" && typeof v === "number" ? String(+v.toFixed(4)) : v];
    }),
  );

const finite = (v: Value | undefined) => String(v ?? "").trim() !== "" && Number.isFinite(Number(v)) && Number(v) > 0;

export function Workspace({ exp }: { exp: Experiment }) {
  const [draft, setDraft] = useState<Record<string, Value>>({});
  const [sample, setSample] = useState<Sample | null>(null);
  const [prediction, setPrediction] = useState<Prediction | null>(null);
  const [curve, setCurve] = useState<Curve | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [baseline, setBaseline] = useState<Baseline | null>(null);
  const [sweep, setSweep] = useState<string | null>(exp.sweepFeatures[0] ?? null);
  const [linkDims, setLinkDims] = useState(true);
  const [tab, setTab] = useState<"chart" | "how">("chart");
  const [failure, setFailure] = useState(false);
  const { lang, t } = useI18n();
  // Last valid carat that x, y, z correspond to; lets "clear the field, type 1.2" scale correctly.
  const caratAnchor = useRef<number | null>(null);

  const loadDraft = useCallback(
    (inputs: Record<string, Value>) => {
      caratAnchor.current = finite(inputs.carat) ? Number(inputs.carat) : null;
      setDraft(toDraft(exp, inputs));
    },
    [exp],
  );

  const loadSample = useCallback(async () => {
    try {
      const s = await api.sample(exp.key);
      setSample(s);
      loadDraft(s.inputs);
      setFailure(false);
    } catch {
      setFailure(true);
    }
  }, [exp.key, loadDraft]);

  useEffect(() => {
    loadSample();
  }, [loadSample]);

  // Predict whenever inputs or the swept feature change (debounced; stale requests aborted).
  useEffect(() => {
    if (Object.keys(draft).length === 0) return;
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const r = await api.predict(exp.key, toPayload(exp, draft), sweep, lang, ctrl.signal);
        setPrediction(r.prediction);
        setCurve(r.curve ?? null);
        setErrors({});
        setFailure(false);
      } catch (e) {
        if (ctrl.signal.aborted) return;
        if (e instanceof InputErrors) setErrors(e.errors);
        else setFailure(true);
      }
    }, 140);
    return () => {
      ctrl.abort();
      clearTimeout(timer);
    };
  }, [exp, draft, sweep, lang]);

  // Keep the baseline's curve on the same swept feature as the live one.
  useEffect(() => {
    if (!baseline || !sweep || baseline.curve?.feature === sweep) return;
    const ctrl = new AbortController();
    api
      .predict(exp.key, baseline.inputs, sweep, lang, ctrl.signal)
      .then((r) => setBaseline((b) => (b ? { ...b, curve: r.curve ?? null } : b)))
      .catch(() => {});
    return () => ctrl.abort();
  }, [exp.key, baseline, sweep, lang]);

  const setField = (name: string, value: Value) => {
    const next = { ...draft, [name]: value };
    const spec = exp.inputs.find((s) => s.name === "carat");
    const inRange = spec?.kind === "number" && Number(value) >= spec.min && Number(value) <= spec.max;
    // Only a valid carat moves x, y, z; an out-of-range entry is reported on carat alone.
    if (name === "carat" && exp.caratScalesDims && finite(value) && inRange) {
      const anchor = caratAnchor.current;
      if (linkDims && anchor) {
        const ratio = Math.cbrt(Number(value) / anchor);
        for (const dim of ["x", "y", "z"]) {
          if (finite(draft[dim])) next[dim] = String(+(Number(draft[dim]) * ratio).toFixed(2));
        }
      }
      caratAnchor.current = Number(value);
    }
    setDraft(next);
  };

  const stale = Object.keys(errors).length > 0;
  const payload = useMemo(() => toPayload(exp, draft), [exp, draft]);
  const changes: Change[] = baseline
    ? exp.inputs
        .filter((s) => !sameValue(baseline.inputs[s.name], draft[s.name]))
        .map((s) => ({ spec: s, from: baseline.inputs[s.name], to: draft[s.name] }))
    : [];
  const actual =
    sample && exp.inputs.every((s) => sameValue(sample.inputs[s.name], draft[s.name]))
      ? { value: sample.actual, row: sample.row }
      : null;

  const pin = () => prediction && !stale && setBaseline({ inputs: payload, prediction, curve });
  const restore = () => baseline && loadDraft(baseline.inputs);

  const isClass = exp.task === "classification";
  const sweepX = (inputs: Record<string, Value>) => (sweep ? Number(inputs[sweep]) : 0);

  return (
    <div className="workspace">
      <aside className="panel" aria-label={t.inputs}>
        <div className="panel__head">
          <div>
            <h1 className="panel__title">{t.expTitle(exp)}</h1>
            <p className="panel__src">
              {t.blurb[exp.key]?.model} · <code>{exp.notebook}</code>
            </p>
          </div>
          <button type="button" className="btn btn--sample" onClick={loadSample}>
            <DiceIcon /> {t.newSample}
          </button>
        </div>
        <Controls
          exp={exp}
          draft={draft}
          errors={errors}
          baseline={baseline ? baseline.inputs : null}
          onChange={setField}
          linkDims={linkDims}
          onLinkDims={setLinkDims}
        />
      </aside>

      <section className="stage">
        {failure && <p className="banner">{t.serverUnreachable}</p>}
        <Result
          exp={exp}
          prediction={prediction}
          stale={stale}
          baseline={baseline?.prediction ?? null}
          changes={changes}
          actual={actual}
          onPin={pin}
          onUnpin={() => setBaseline(null)}
          onRestore={restore}
        />

        <div className="card">
          <div className="card__bar">
            <div className="tabs" role="tablist">
              <button role="tab" aria-selected={tab === "chart"} className="tab" onClick={() => setTab("chart")}>
                {isClass ? t.probabilityCurve : exp.sweepFeatures.length ? t.fittedCurve : t.actualVsPredicted}
              </button>
              <button role="tab" aria-selected={tab === "how"} className="tab" onClick={() => setTab("how")}>
                {t.howItWorks}
              </button>
            </div>
            {tab === "chart" && exp.sweepFeatures.length > 0 && (
              <label className="sweep">
                <span>{t.sweep}</span>
                <select value={sweep ?? ""} onChange={(e) => setSweep(e.target.value)}>
                  {exp.sweepFeatures.map((f) => (
                    <option key={f} value={f}>
                      {labelFor(exp, f, t)}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          {tab === "chart" ? (
            <>
              <p className="card__caption">
                <ChartCaption exp={exp} sweep={sweep} />
              </p>
              {exp.extras.holdout ? (
                <HoldoutScatter
                  exp={exp}
                  now={prediction?.value ?? null}
                  base={baseline?.prediction.value ?? null}
                  actual={actual?.value ?? null}
                />
              ) : curve ? (
                <ResponseCurve
                  exp={exp}
                  curve={curve}
                  baseCurve={baseline?.curve?.feature === curve.feature ? baseline.curve : null}
                  now={prediction && !stale ? { x: sweepX(payload), y: prediction.value } : null}
                  base={baseline ? { x: sweepX(baseline.inputs), y: baseline.prediction.value } : null}
                />
              ) : (
                <div className="chart-frame" />
              )}
            </>
          ) : (
            <HowItWorks exp={exp} />
          )}
        </div>
      </section>
    </div>
  );
}

function ChartCaption({ exp, sweep }: { exp: Experiment; sweep: string | null }) {
  const t = useT();
  const key = (cls: string, text: string) => (
    <span className="key">
      <i className={cls} aria-hidden="true" />
      {text}
    </span>
  );
  if (exp.extras.holdout) {
    return (
      <>
        {key("k-obs", t.heldOutDiamonds(exp.extras.holdout.n_shown))}
        {key("k-now", t.thisPrediction)}
        {key("k-base", t.baselineKey)}
      </>
    );
  }
  const held = exp.inputs.length === 1 ? null : sweep === "carat" && exp.caratScalesDims ? t.heldCarat : t.heldOther;
  return (
    <>
      {held && <span className="caption-text">{held}.</span>}
      {exp.task === "classification" ? key("k-rug", t.trainingStudents) : key("k-obs", t.trainingDiamonds)}
      {key("k-now", t.yourInput)}
      {key("k-base", t.baselineKey)}
    </>
  );
}

function DiceIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <rect x="2" y="2" width="14" height="14" rx="3.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="6.2" cy="6.2" r="1.3" fill="currentColor" />
      <circle cx="11.8" cy="11.8" r="1.3" fill="currentColor" />
      <circle cx="9" cy="9" r="1.3" fill="currentColor" />
    </svg>
  );
}
