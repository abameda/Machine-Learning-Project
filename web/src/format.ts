import type { Experiment, InputSpec, Value } from "./api";
import type { Text } from "./i18n";

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

/** Left-to-right isolate, so "−$120" or "+12" keeps its sign in place inside Arabic (RTL) text. */
export const ltr = (s: string) => `\u2066${s}\u2069`;

export function formatValue(exp: Experiment, v: number): string {
  return ltr(exp.task === "classification" ? `${Math.round(v * 100)}%` : usd.format(v));
}

export function formatDelta(exp: Experiment, d: number, t: Text): string {
  if (exp.task === "classification") {
    const pts = Math.round(d * 100);
    return `${ltr(`${pts > 0 ? "+" : pts < 0 ? "−" : "±"}${Math.abs(pts)}`)} ${t.pts}`;
  }
  const r = Math.round(d);
  return ltr(`${r > 0 ? "+" : r < 0 ? "−" : "±"}${usd.format(Math.abs(r))}`);
}

export function formatAxis(exp: Experiment, v: number): string {
  if (exp.task === "classification") return `${Math.round(v * 100)}%`;
  if (Math.abs(v) >= 1000) return `${v < 0 ? "−" : ""}$${Math.abs(v / 1000)}k`;
  return `${v < 0 ? "−" : ""}$${Math.abs(v)}`;
}

/** Human-readable input value, e.g. "1st", "0.72 ct", "Ideal" (or their Arabic). */
export function formatInput(spec: InputSpec, v: Value, t: Text): string {
  if (spec.kind === "choice") {
    const i = spec.options.findIndex((o) => String(o) === String(v));
    return i >= 0 ? t.option(spec, i) : String(v);
  }
  const unit = t.unit(spec);
  return spec.unit === "£" ? ltr(`£${v}`) : `${ltr(String(v))}${unit ? " " + unit : ""}`;
}

export function labelFor(exp: Experiment, feature: string, t: Text): string {
  const spec = exp.inputs.find((i) => i.name === feature);
  if (!spec) return feature;
  const unit = t.unit(spec);
  return unit ? `${t.label(spec)} (${unit})` : t.label(spec);
}

/** Evenly spaced "nice" tick values covering [lo, hi]. */
export function niceTicks(lo: number, hi: number, count = 5): number[] {
  if (hi <= lo) return [lo];
  const raw = (hi - lo) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const out: number[] = [];
  for (let t = Math.ceil(lo / step) * step; t <= hi + step * 1e-9; t += step) out.push(+t.toFixed(10));
  return out;
}

export function niceDomain(lo: number, hi: number, count = 5): [number, number] {
  const t = niceTicks(lo, hi, count);
  const step = t.length > 1 ? t[1] - t[0] : 1;
  return [Math.floor(lo / step) * step, Math.ceil(hi / step) * step];
}

export const scale = (d0: number, d1: number, r0: number, r1: number) => (v: number) =>
  r0 + ((v - d0) / (d1 - d0 || 1)) * (r1 - r0);
