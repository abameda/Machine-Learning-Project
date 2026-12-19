import type { Curve, Experiment } from "../api";
import { formatAxis, formatValue, labelFor, niceDomain, niceTicks, scale } from "../format";
import { Frame, XAxis, YAxis, linePath } from "./Frame";
import { useT } from "../i18n";

interface Point {
  x: number;
  y: number;
}

interface Props {
  exp: Experiment;
  curve: Curve;
  baseCurve?: Curve | null;
  now: Point | null;
  base?: Point | null;
}

/**
 * Model output as one input sweeps its observed range, others held fixed.
 * Classification: P(survived) with passengers from the training set as a rug
 * (survivors along the top, non-survivors along the bottom).
 * Regression: predicted price over a cloud of training diamonds.
 */
export function ResponseCurve({ exp, curve, baseCurve, now, base }: Props) {
  const t = useT();
  const isClass = exp.task === "classification";
  const obs = exp.extras.observed;
  const col = obs ? obs.features.indexOf(curve.feature) : -1;
  const rows = obs && col >= 0 ? obs.rows : [];
  const yCol = obs ? obs.features.length : 0;

  const xs = [...curve.x, ...(now ? [now.x] : []), ...(base ? [base.x] : [])];
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)];
  let [y0, y1]: [number, number] = [0, 1];
  if (!isClass) {
    const ys = [...curve.y, ...(baseCurve?.y ?? []), ...(now ? [now.y] : []), ...(base ? [base.y] : [])];
    const inRange = rows.filter((r) => r[col] >= x0 && r[col] <= x1).map((r) => r[yCol]);
    [y0, y1] = niceDomain(Math.min(0, ...ys), Math.max(...ys, ...inRange), 5);
  }
  const xLabel = labelFor(exp, curve.feature, t);

  return (
    <Frame label={t.curveAria(t.targetLabel(exp), xLabel)}>
      {(box) => {
        const sx = scale(x0, x1, 0, box.iw);
        const sy = scale(y0, y1, box.ih, 0);
        const yTicks = isClass ? [0, 0.25, 0.5, 0.75, 1] : niceTicks(y0, y1, 5);
        const visible = rows.filter((r) => r[col] >= x0 && r[col] <= x1);
        return (
          <>
            <defs>
              <clipPath id="plot">
                <rect x={-6} y={-6} width={box.iw + 12} height={box.ih + 12} />
              </clipPath>
            </defs>
            <YAxis box={box} ticks={yTicks} pos={sy} format={(v) => formatAxis(exp, v)} label={isClass ? t.pSurvived : t.predictedPrice} />
            <XAxis box={box} ticks={niceTicks(x0, x1, 6)} pos={sx} format={(v) => String(+v.toFixed(2))} label={xLabel} />
            {isClass && (
              <line x1={0} x2={box.iw} y1={sy(0.5)} y2={sy(0.5)} className="threshold">
                <title>{t.threshold}</title>
              </line>
            )}
            <g clipPath="url(#plot)">
              {isClass
                ? visible.map((r, i) => (
                    <line
                      key={i}
                      className={`rug ${r[yCol] === 1 ? "rug--yes" : ""}`}
                      x1={sx(r[col])}
                      x2={sx(r[col])}
                      y1={r[yCol] === 1 ? 0 : box.ih}
                      y2={r[yCol] === 1 ? 12 : box.ih - 12}
                    />
                  ))
                : visible.map((r, i) => <circle key={i} className="obs" cx={sx(r[col])} cy={sy(r[yCol])} r={2.6} />)}
              {baseCurve && <path className="curve curve--base" d={linePath(baseCurve.x, baseCurve.y, sx, sy)} />}
              <path className="curve" d={linePath(curve.x, curve.y, sx, sy)} />
            </g>
            {base && <circle className="dot dot--base" cx={sx(base.x)} cy={sy(base.y)} r={7} />}
            {now && (
              <g className="dot-now" style={{ transform: `translate(${sx(now.x)}px, ${sy(now.y)}px)` }}>
                <line className="dot-now__stem" x1={0} x2={0} y1={0} y2={box.ih - sy(now.y)} />
                <circle className="dot" r={8} />
                <text className="dot-now__label" x={sx(now.x) > box.iw - 120 ? -14 : 14} y={sy(now.y) < 48 ? 28 : -14} textAnchor={sx(now.x) > box.iw - 120 ? "end" : "start"}>
                  {formatValue(exp, now.y)}
                </text>
              </g>
            )}
          </>
        );
      }}
    </Frame>
  );
}
