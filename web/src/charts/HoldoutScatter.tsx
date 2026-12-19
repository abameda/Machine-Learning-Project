import type { Experiment } from "../api";
import { formatAxis, formatValue, niceDomain, niceTicks, scale } from "../format";
import { Frame, XAxis, YAxis } from "./Frame";
import { useT } from "../i18n";

interface Props {
  exp: Experiment;
  now: number | null;
  base?: number | null;
  /** Known true price of the loaded sample, while its inputs are unchanged. */
  actual?: number | null;
}

/** Actual vs predicted price on held-out diamonds; the current prediction is a horizontal marker. */
export function HoldoutScatter({ exp, now, base, actual }: Props) {
  const t = useT();
  const h = exp.extras.holdout!;
  const all = [...h.actual, ...h.predicted, ...(now != null ? [now] : []), ...(base != null ? [base] : [])];
  const [d0, d1] = niceDomain(Math.min(0, ...all), Math.max(...all), 5);

  return (
    <Frame label={t.holdoutAria}>
      {(box) => {
        const sx = scale(d0, d1, 0, box.iw);
        const sy = scale(d0, d1, box.ih, 0);
        const ticks = niceTicks(d0, d1, 5);
        const flip = (v: number) => sy(v) < 24;
        return (
          <>
            <YAxis box={box} ticks={ticks} pos={sy} format={(v) => formatAxis(exp, v)} label={t.predictedPrice} />
            <XAxis box={box} ticks={ticks} pos={sx} format={(v) => formatAxis(exp, v)} label={t.actualPrice} />
            {h.actual.map((a, i) => (
              <circle key={i} className="obs" cx={sx(a)} cy={sy(h.predicted[i])} r={2.6} />
            ))}
            <line className="diagonal" x1={sx(d0)} y1={sy(d0)} x2={sx(d1)} y2={sy(d1)} />
            <text className="diagonal__label" transform={`translate(${sx(d1 * 0.92)},${sy(d1 * 0.92) + 18}) rotate(${(-Math.atan2(box.ih, box.iw) * 180) / Math.PI})`} textAnchor="end">
              {t.perfectPrediction}
            </text>
            {base != null && (
              <g className="hline hline--base" style={{ transform: `translateY(${sy(base)}px)` }}>
                <line x1={0} x2={box.iw} />
                <text x={box.iw} y={flip(base) ? 16 : -8} textAnchor="end">
                  {t.baseline} {formatValue(exp, base)}
                </text>
              </g>
            )}
            {now != null && (
              <g className="hline" style={{ transform: `translateY(${sy(now)}px)` }}>
                <line x1={0} x2={box.iw} />
                <text x={8} y={flip(now) ? 18 : -10}>
                  {t.thisDiamond} {formatValue(exp, now)}
                </text>
                {actual != null && <circle className="dot" cx={sx(actual)} cy={0} r={8} />}
              </g>
            )}
          </>
        );
      }}
    </Frame>
  );
}
