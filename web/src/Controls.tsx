import type { ChoiceInput, Experiment, NumberInput, Value } from "./api";
import { formatInput } from "./format";
import { useT } from "./i18n";

interface Props {
  exp: Experiment;
  draft: Record<string, Value>;
  errors: Record<string, string>;
  baseline: Record<string, Value> | null;
  onChange: (name: string, value: Value) => void;
  linkDims: boolean;
  onLinkDims: (on: boolean) => void;
}

export function sameValue(a: Value | undefined, b: Value | undefined): boolean {
  if (a === undefined || b === undefined) return a === b;
  const na = Number(a), nb = Number(b);
  if (String(a).trim() !== "" && String(b).trim() !== "" && Number.isFinite(na) && Number.isFinite(nb)) return na === nb;
  return String(a) === String(b);
}

export function Controls({ exp, draft, errors, baseline, onChange, linkDims, onLinkDims }: Props) {
  const t = useT();
  const isDiamond = exp.caratScalesDims;
  const choices = exp.inputs.filter((i): i is ChoiceInput => i.kind === "choice");
  const numbers = exp.inputs.filter((i): i is NumberInput => i.kind === "number");
  const dims = numbers.filter((n) => ["x", "y", "z"].includes(n.name));
  const others = numbers.filter((n) => !dims.includes(n));

  const fieldProps = (name: string) => ({
    value: draft[name],
    error: errors[name],
    was: baseline && !sameValue(baseline[name], draft[name]) ? baseline[name] : undefined,
    onChange: (v: Value) => onChange(name, v),
  });

  return (
    <div className="controls">
      <div className="choice-grid">
        {choices.map((spec) => (
          <ChoiceField key={spec.name} spec={spec} {...fieldProps(spec.name)} />
        ))}
      </div>
      <div className="num-grid">
        {others.map((spec) => (
          <NumberField key={spec.name} spec={spec} {...fieldProps(spec.name)} />
        ))}
      </div>
      {dims.length > 0 && (
        <>
          <div className="num-grid num-grid--3">
            {dims.map((spec) => (
              <NumberField key={spec.name} spec={spec} {...fieldProps(spec.name)} />
            ))}
          </div>
          {isDiamond && (
            <label className="toggle">
              <input type="checkbox" checked={linkDims} onChange={(e) => onLinkDims(e.target.checked)} />
              <span className="toggle__track" aria-hidden="true" />
              <span>{t.scaleDims}</span>
            </label>
          )}
        </>
      )}
      {errors._form && <p className="field__error">{errors._form}</p>}
    </div>
  );
}

interface FieldProps<S> {
  spec: S;
  value: Value;
  error?: string;
  was?: Value;
  onChange: (v: Value) => void;
}

function Was({ spec, was }: { spec: ChoiceInput | NumberInput; was?: Value }) {
  const t = useT();
  return was === undefined ? null : <span className="field__was">{t.was} {formatInput(spec, was, t)}</span>;
}

function ChoiceField({ spec, value, error, was, onChange }: FieldProps<ChoiceInput>) {
  const t = useT();
  const n = spec.options.length;
  // Many long labels (e.g. eight place names) do not fit one row; short codes (clarity grades) do.
  const wrap = n >= 6 && spec.options.map((_, i) => t.option(spec, i)).join("").length > 40;
  return (
    // Two or three short options share a row with a neighbour; longer sets take the full width.
    <fieldset className={`field ${n >= 4 ? "field--wide" : ""} ${was !== undefined ? "is-changed" : ""} ${error ? "has-error" : ""}`}>
      <legend className="field__label">
        {t.label(spec)}
        <Was spec={spec} was={was} />
      </legend>
      <div
        className={`seg ${n >= 5 ? "seg--dense" : ""} ${wrap ? "seg--wrap" : ""}`}
        style={{ ["--n" as string]: wrap ? Math.ceil(n / 2) : n }}
      >
        {spec.options.map((opt, i) => (
          <label key={String(opt)} className="seg__opt" title={t.hint(spec) || undefined}>
            <input
              type="radio"
              name={spec.name}
              checked={String(value) === String(opt)}
              onChange={() => onChange(opt)}
            />
            <span>{t.option(spec, i)}</span>
          </label>
        ))}
      </div>
      {error && <p className="field__error">{error}</p>}
    </fieldset>
  );
}

function decimals(step: number) {
  const s = String(step);
  return s.includes(".") ? s.split(".")[1].length : 0;
}

function NumberField({ spec, value, error, was, onChange }: FieldProps<NumberInput>) {
  const t = useT();
  const id = `f-${spec.name}`;
  const bump = (dir: 1 | -1) => {
    const n = Number(value);
    const base = String(value).trim() !== "" && Number.isFinite(n) ? n : spec.min;
    const next = Math.min(spec.max, Math.max(spec.min, base + dir * spec.step));
    onChange(String(+next.toFixed(decimals(spec.step))));
  };
  return (
    <div className={`field ${was !== undefined ? "is-changed" : ""} ${error ? "has-error" : ""}`}>
      <label className="field__label" htmlFor={id}>
        {t.label(spec)}
        <Was spec={spec} was={was} />
      </label>
      <div className="num">
        <button type="button" className="num__btn" aria-label={t.decrease(t.label(spec))} onClick={() => bump(-1)}>
          −
        </button>
        <input
          id={id}
          className="num__input"
          inputMode="decimal"
          autoComplete="off"
          value={value}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-err` : undefined}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "ArrowUp" || e.key === "ArrowDown") {
              e.preventDefault();
              bump(e.key === "ArrowUp" ? 1 : -1);
            }
          }}
        />
        {spec.unit && <span className="num__unit">{t.unit(spec)}</span>}
        <button type="button" className="num__btn" aria-label={t.increase(t.label(spec))} onClick={() => bump(1)}>
          +
        </button>
      </div>
      {error && (
        <p className="field__error" id={`${id}-err`}>
          {error}
        </p>
      )}
    </div>
  );
}
