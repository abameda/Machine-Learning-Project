import type { ReactNode } from "react";
import { useSize } from "../hooks";

export const M = { top: 20, right: 24, bottom: 52, left: 72 };

export interface Box {
  width: number;
  height: number;
  iw: number;
  ih: number;
}

/** Measures its container and renders an SVG of that size; children draw in the inner plot box. */
export function Frame({ label, children }: { label: string; children: (box: Box) => ReactNode }) {
  const [ref, size] = useSize<HTMLDivElement>();
  const iw = Math.max(0, size.width - M.left - M.right);
  const ih = Math.max(0, size.height - M.top - M.bottom);
  return (
    <div ref={ref} className="chart-frame">
      {size.width > 0 && size.height > 0 && (
        <svg width={size.width} height={size.height} role="img" aria-label={label}>
          <g transform={`translate(${M.left},${M.top})`}>{children({ ...size, iw, ih })}</g>
        </svg>
      )}
    </div>
  );
}

interface AxisProps {
  box: Box;
  ticks: number[];
  pos: (v: number) => number;
  format: (v: number) => string;
  label: string;
}

export function XAxis({ box, ticks, pos, format, label }: AxisProps) {
  return (
    <g className="axis">
      <line x1={0} x2={box.iw} y1={box.ih} y2={box.ih} className="axis__line" />
      {ticks.map((t) => (
        <g key={t} transform={`translate(${pos(t)},${box.ih})`}>
          <line y2={6} className="axis__tick" />
          <text y={22} textAnchor="middle">
            {format(t)}
          </text>
        </g>
      ))}
      <text className="axis__label" x={box.iw / 2} y={box.ih + 46} textAnchor="middle">
        {label}
      </text>
    </g>
  );
}

export function YAxis({ box, ticks, pos, format, label }: AxisProps) {
  return (
    <g className="axis">
      {ticks.map((t) => (
        <g key={t} transform={`translate(0,${pos(t)})`}>
          <line x2={box.iw} className="axis__grid" />
          <text x={-10} dy="0.32em" textAnchor="end">
            {format(t)}
          </text>
        </g>
      ))}
      <text className="axis__label" transform={`translate(${-58},${box.ih / 2}) rotate(-90)`} textAnchor="middle">
        {label}
      </text>
    </g>
  );
}

export function linePath(xs: number[], ys: number[], sx: (v: number) => number, sy: (v: number) => number) {
  return xs.map((x, i) => `${i ? "L" : "M"}${sx(x).toFixed(1)},${sy(ys[i]).toFixed(1)}`).join("");
}
