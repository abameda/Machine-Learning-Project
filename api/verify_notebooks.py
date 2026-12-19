"""Check the reusable pipelines against the notebooks.

Two independent checks per experiment:
  1. Literal replay: re-run the notebook's own code path (get_dummies on the whole frame,
     then split and fit) and require the pipeline to give the same predictions on every
     held-out row.
  2. Recorded outputs: parse the predictions and metrics printed in the .ipynb files and
     require the pipeline to reproduce them.

Run from the project folder:  .venv\\Scripts\\python -m api.verify_notebooks
Exit code is non-zero if anything disagrees.
"""

from __future__ import annotations

import json
import re
import sys
import warnings

import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression, LogisticRegression
from sklearn.metrics import classification_report, mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import PolynomialFeatures, StandardScaler

from . import pipelines as P

warnings.filterwarnings("ignore")
FAILURES: list[str] = []


def check(ok: bool, label: str, detail: str = "") -> None:
    print(f"  {'PASS' if ok else 'FAIL'}  {label}{('  ' + detail) if detail else ''}")
    if not ok:
        FAILURES.append(label)


def notebook_output(name: str, marker: str) -> str:
    nb = json.loads((P.DATA_DIR / name).read_text(encoding="utf-8"))
    for cell in nb["cells"]:
        if cell["cell_type"] == "code" and marker in "".join(cell["source"]):
            parts = []
            for o in cell.get("outputs", []):
                if "text" in o:
                    parts.append("".join(o["text"]))
                elif "text/plain" in o.get("data", {}):
                    parts.append("".join(o["data"]["text/plain"]))
            return "\n".join(parts)
    raise LookupError(f"{name}: no cell containing {marker!r}")


def table_rows(text: str, ncols: int) -> list[tuple[int, list[float]]]:
    num = r"-?\d+(?:\.\d+)?"
    pat = re.compile(rf"^\s*(\d+)" + rf"\s+({num})" * ncols + r"\s*$")
    return [(int(m.group(1)), [float(g) for g in m.groups()[1:]]) for m in map(pat.match, text.splitlines()) if m]


# ----------------------------------------------------------------- notebook replays


def replay_logreg():
    Data = pd.read_csv(P.DATA_DIR / "Titanic.csv")
    Data = Data.drop("Cabin", axis=1)
    Data["Age"] = Data["Age"].fillna(Data["Age"].median())
    Data["Embarked"] = Data["Embarked"].fillna(Data["Embarked"].mode()[0])
    Data = Data.drop("PassengerId", axis=1)
    Data = pd.get_dummies(Data, columns=["Sex", "Embarked"], drop_first=True)
    Data = Data.drop(["Name", "Ticket"], axis=1)
    x, y = Data.drop("Survived", axis=1), Data["Survived"]
    x_train, x_test, y_train, y_test = train_test_split(x, y, test_size=0.30, random_state=101)
    model = LogisticRegression().fit(x_train, y_train)
    return list(x.columns), x_test, model.predict_proba(x_test)[:, 1]


def replay_diamonds(poly: bool):
    Data = pd.read_csv(P.DATA_DIR / "diamonds.csv").drop("Unnamed: 0", axis=1)
    if poly:
        Data = Data[(Data["x"] > 0) & (Data["y"] > 0) & (Data["z"] > 0)]
        Data = pd.get_dummies(Data, columns=["cut", "color", "clarity"], drop_first=True)
    else:
        Data = pd.get_dummies(Data, columns=["cut", "color", "clarity"], drop_first=True)
        Data = Data[(Data["x"] > 0) & (Data["y"] > 0) & (Data["z"] > 0)]
    x, y = Data.drop("price", axis=1), Data["price"]
    x_train, x_test, y_train, y_test = train_test_split(x, y, test_size=0.30, random_state=101)
    if poly:
        scaler = StandardScaler()
        pf = PolynomialFeatures(degree=2)
        reg = LinearRegression().fit(pf.fit_transform(scaler.fit_transform(x_train)), y_train)
        pred = reg.predict(pf.transform(scaler.transform(x_test)))
    else:
        reg = LinearRegression().fit(x_train, y_train)
        pred = reg.predict(x_test)
    return list(x.columns), x_test, pred, reg


# ----------------------------------------------------------------------- checks


def verify_titanic(exp: P.Experiment) -> None:
    print(f"\n{exp.notebook}  ->  {exp.key}")
    cols, x_test, proba = replay_logreg()
    check(cols == exp.extras["features"], "feature columns match notebook", ", ".join(cols))
    check(list(x_test.index) == list(exp.X_test.index), "same 268 held-out rows")
    ours = np.array([p["value"] for p in exp.predict(exp.X_test.to_dict("records"))])
    diff = float(np.max(np.abs(ours - proba)))
    check(diff < 1e-9, "probabilities equal literal replay on all held-out rows", f"max |diff| = {diff:.2e}")

    labels = {i: p["label"] for i, p in zip(exp.X_test.index, exp.predict(exp.X_test.to_dict("records")))}
    rows = table_rows(notebook_output(exp.notebook, "'Predicted': y_pred"), 2)
    bad = [i for i, (a, pr) in rows if labels[i] != int(pr) or int(exp.y_test.loc[i]) != int(a)]
    check(not bad and len(rows) == 10, f"{len(rows)} printed notebook rows reproduced", f"mismatches: {bad}")

    report = classification_report(exp.y_test, [labels[i] for i in exp.y_test.index])
    recorded = notebook_output(exp.notebook, "classification_report(y_test")
    check(report.strip() == recorded.strip(), "classification report identical to notebook",
          f"accuracy {exp.metrics['accuracy']:.4f}")


def verify_diamonds(exp: P.Experiment, poly: bool) -> None:
    print(f"\n{exp.notebook}  ->  {exp.key}")
    cols, x_test, pred, reg = replay_diamonds(poly)
    check(cols == exp.extras["features"], "feature columns match notebook", f"{len(cols)} columns")
    check(list(x_test.index) == list(exp.X_test.index), f"same {len(x_test)} held-out rows")
    ours = np.array([p["value"] for p in exp.predict(exp.X_test.to_dict("records"))])
    diff = float(np.max(np.abs(ours - pred)))
    check(diff < 1e-6, "predictions equal literal replay on all held-out rows", f"max |diff| = ${diff:.2e}")

    by_index = dict(zip(exp.X_test.index, ours))
    marker = "'thedifference'" if poly else "'Difference'"
    rows = table_rows(notebook_output(exp.notebook, marker), 3)
    worst = max(abs(by_index[i] - v[1]) for i, v in rows)
    check(len(rows) == 10 and worst < 1e-5, f"{len(rows)} printed notebook predictions reproduced",
          f"max |diff| = ${worst:.2e}")

    m = exp.metrics
    if poly:
        out = notebook_output(exp.notebook, "mean_absolute_error(y_test")
        check(f"MSE: {m['mae']:.2f}" in out, "printed error reproduced (notebook labels MAE as 'MSE')",
              f"MAE = {m['mae']:.2f}")
        out = notebook_output(exp.notebook, "r2_score(y_train")
        check(f"Train Score: {m['r2_train']:.2f}" in out and f"Test Score: {m['r2_test']:.2f}" in out,
              "train/test R² reproduced", f"{m['r2_train']:.4f} / {m['r2_test']:.4f}")
    else:
        out = notebook_output(exp.notebook, "metrics.mean_squared_error")
        check(f"Mean Squared Error: {m['mse']:.2f}" in out, "MSE reproduced", f"{m['mse']:.2f}")
        out = notebook_output(exp.notebook, "regressor.score(x_train")
        check(f"Train Score {m['r2_train']:.2f}" in out and f"Test Score {m['r2_test']:.2f}" in out,
              "train/test R² reproduced", f"{m['r2_train']:.4f} / {m['r2_test']:.4f}")
        out = notebook_output(exp.notebook, "print(regressor.intercept_)")
        recorded = float(out.split()[0])
        check(abs(exp.extras["intercept"] - recorded) < 1e-6, "intercept reproduced", f"{recorded}")
    # Sanity: metrics recomputed from the literal replay agree too.
    check(abs(r2_score(exp.y_test, pred) - m["r2_test"]) < 1e-12
          and abs(mean_squared_error(exp.y_test, pred) - m["mse"]) < 1e-6
          and abs(mean_absolute_error(exp.y_test, pred) - m["mae"]) < 1e-9,
          "metrics agree with literal replay")


def main() -> int:
    sys.stdout.reconfigure(encoding="utf-8")
    exps = P.build_all()
    verify_titanic(exps["titanic"])
    verify_diamonds(exps["diamonds-linear"], poly=False)
    verify_diamonds(exps["diamonds-poly"], poly=True)
    print("\n" + ("All checks passed." if not FAILURES else f"{len(FAILURES)} check(s) failed: {FAILURES}"))
    return 1 if FAILURES else 0


if __name__ == "__main__":
    sys.exit(main())
