import type { Experiment } from "./api";
import { useT } from "./i18n";

const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
const money = (v: number) => `$${Math.round(v).toLocaleString("en-US")}`;

export function HowItWorks({ exp }: { exp: Experiment }) {
  const t = useT();
  const m = exp.metrics;
  const isClass = exp.task === "classification";
  const features = exp.extras.features;
  const note = t.notes[exp.key]?.(exp);
  return (
    <div className="how">
      <section>
        <h3>{t.features}</h3>
        <p className="how__lede">
          {t.inputsBecome(exp.inputs.length, <strong>{t.modelColumns(features.length)}</strong>)}
          {exp.key === "diamonds-poly" && t.expandedTo(<strong>{t.polyTerms(m.n_poly_terms)}</strong>)}
          . {t.target}: <code>{exp.target}</code>.
        </p>
        <ul className="tags">
          {features.map((f) => (
            <li key={f}>
              <code>{f}</code>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <h3>{t.preprocessing}</h3>
        <ol className="steps">
          {t.steps(exp).map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        <p className="how__source">
          {t.source(<code>{exp.notebook}</code>, m.n_test.toLocaleString("en-US"))}
        </p>
      </section>
      <section>
        <h3>{t.measured}</h3>
        {isClass ? (
          <>
            <div className="metrics">
              <Metric label={t.accuracy} value={pct(m.accuracy)} />
              <Metric label={t.precisionYes} value={pct(m.per_class["1"].precision)} />
              <Metric label={t.recallYes} value={pct(m.per_class["1"].recall)} />
            </div>
            <table className="confusion">
              <caption>{t.confusionCaption(m.n_test)}</caption>
              <thead>
                <tr>
                  <th />
                  <th scope="col">{t.predNo}</th>
                  <th scope="col">{t.predYes}</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">{t.rowNo}</th>
                  <td className="hit">{m.confusion[0][0]}</td>
                  <td>{m.confusion[0][1]}</td>
                </tr>
                <tr>
                  <th scope="row">{t.rowYes}</th>
                  <td>{m.confusion[1][0]}</td>
                  <td className="hit">{m.confusion[1][1]}</td>
                </tr>
              </tbody>
            </table>
            <p className="how__note">
              {t.studentCounts(m.n_test.toLocaleString("en-US"), m.n_train.toLocaleString("en-US"))}
              {t.healthNote}
              {note}
            </p>
          </>
        ) : (
          <>
            <div className="metrics">
              <Metric label={t.r2Test} value={m.r2_test.toFixed(3)} />
              <Metric label={t.r2Train} value={m.r2_train.toFixed(3)} />
              <Metric label={t.mae} value={money(m.mae)} />
              <Metric label={t.rmse} value={money(m.rmse)} />
            </div>
            <p className="how__note">
              {t.diamondCounts(m.n_test.toLocaleString("en-US"), m.n_train.toLocaleString("en-US"))}
              {note}
            </p>
          </>
        )}
      </section>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="metric">
      <span className="metric__value">{value}</span>
      <span className="metric__label">{label}</span>
    </div>
  );
}
