export type Value = string | number;

export interface NumberInput {
  name: string;
  label: string;
  kind: "number";
  min: number;
  max: number;
  step: number;
  integer: boolean;
  unit: string;
  hint: string;
}

export interface ChoiceInput {
  name: string;
  label: string;
  kind: "choice";
  options: Value[];
  optionLabels: string[];
  hint: string;
}

export type InputSpec = NumberInput | ChoiceInput;

export interface Curve {
  feature: string;
  x: number[];
  y: number[];
}

export interface Prediction {
  value: number;
  label?: number;
  probabilities?: Record<string, number>;
}

export interface Experiment {
  key: string;
  title: string;
  notebook: string;
  task: "classification" | "regression";
  target: string;
  targetLabel: string;
  inputs: InputSpec[];
  sweepFeatures: string[];
  caratScalesDims: boolean;
  preprocessing: string[];
  metrics: Record<string, any>;
  extras: {
    features: string[];
    observed?: { features: string[]; rows: number[][] };
    holdout?: { actual: number[]; predicted: number[]; n_shown: number };
    intercept?: number;
    coefficients?: Record<string, number>;
  };
}

export interface Sample {
  inputs: Record<string, Value>;
  actual: number;
  row: number;
}

export interface PredictResult {
  prediction: Prediction;
  curve?: Curve;
}

export class InputErrors extends Error {
  constructor(public errors: Record<string, string>) {
    super("Some inputs need attention.");
  }
}

async function json<T>(res: Response): Promise<T> {
  if (res.status === 422) {
    const body = await res.json();
    throw new InputErrors(body.errors ?? { _form: body.detail ?? "Invalid input." });
  }
  if (!res.ok) throw new Error(`Server error ${res.status}`);
  return res.json();
}

export const api = {
  experiments: () => fetch("/api/experiments").then((r) => json<Experiment[]>(r)),
  sample: (key: string) => fetch(`/api/experiments/${key}/sample`).then((r) => json<Sample>(r)),
  predict: (key: string, inputs: Record<string, Value>, sweep: string | null, lang: string, signal?: AbortSignal) =>
    fetch(`/api/experiments/${key}/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ inputs, sweep, lang }),
      signal,
    }).then((r) => json<PredictResult>(r)),
};
