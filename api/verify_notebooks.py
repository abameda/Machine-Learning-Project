"""Check the reusable pipelines against the notebooks.

Two independent checks per experiment:
  1. Literal replay: re-run the notebook's own code path (get_dummies on the whole frame,
     then split, scale and fit) and require the pipeline to give the same predictions on
     every held-out row.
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
from sklearn.compose import ColumnTransformer
from sklearn.linear_model import LinearRegression, LogisticRegression
from sklearn.metrics import classification_report, confusion_matrix, mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.naive_bayes import GaussianNB
from sklearn.neighbors import KNeighborsClassifier
from sklearn.preprocessing import OneHotEncoder, PolynomialFeatures, StandardScaler
from sklearn.svm import SVC
from sklearn.tree import DecisionTreeClassifier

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


def ints(text: str) -> list[int]:
    return [int(v) for v in re.findall(r"\d+", text)]


def header(exp: P.Experiment) -> None:
    print(f"\n{exp.notebook}  ->  {exp.key}")


def ours(exp: P.Experiment, field: str = "value") -> np.ndarray:
    return np.array([p[field] for p in exp.predict(exp.X_test.to_dict("records"))])


# ----------------------------------------------------------------- notebook replays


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


def replay_onelinreg():
    Data = pd.read_csv(P.DATA_DIR / "diamonds.csv").drop("Unnamed: 0", axis=1)
    Data = pd.get_dummies(Data, columns=["cut", "color", "clarity"], drop_first=True)
    Data = Data[(Data["x"] > 0) & (Data["y"] > 0) & (Data["z"] > 0)]
    q1, q3 = Data["price"].quantile(0.25), Data["price"].quantile(0.75)
    iqr = q3 - q1
    Data = Data[Data["price"].between(q1 - 1.5 * iqr, q3 + 1.5 * iqr)]
    x, y = Data["carat"], Data["price"]
    x_train, x_test, y_train, y_test = train_test_split(x, y, test_size=0.30, random_state=101)
    reg = LinearRegression().fit(x_train.array.reshape(-1, 1), y_train)
    return x_test, reg.predict(x_test.array.reshape(-1, 1)), reg


def depression_dummies():
    """logreg.ipynb / dt_knn_nb.ipynb: dummies on the whole frame, then map the target."""
    Data = pd.read_csv(P.DATA_DIR / "Student_Depression_Dataset.csv")
    Data = pd.get_dummies(Data, columns=P.DEP_CATEGORICAL, drop_first=True)
    Data["Depression"] = Data["Depression"].map({"Yes": 1, "No": 0})
    return Data.drop("Depression", axis=1), Data["Depression"]


def scaled_split(x, y, **split):
    x_train, x_test, y_train, y_test = train_test_split(x, y, test_size=0.3, random_state=101, **split)
    x_train, x_test = x_train.copy(), x_test.copy()
    num_cols = x_train.select_dtypes(include="int").columns
    scaler = StandardScaler()
    x_train[num_cols] = scaler.fit_transform(x_train[num_cols])
    x_test[num_cols] = scaler.transform(x_test[num_cols])
    return list(num_cols), x_train, x_test, y_train, y_test


def replay_logreg():
    x, y = depression_dummies()
    num_cols, x_train, x_test, y_train, y_test = scaled_split(x, y, stratify=y)
    model = LogisticRegression().fit(x_train, y_train)
    return list(x.columns), num_cols, x_test, model.predict_proba(x_test)[:, 1], model.predict(x_test)


def replay_dt_knn_nb():
    x, y = depression_dummies()
    num_cols, x_train, x_test, y_train, y_test = scaled_split(x, y)
    tree = DecisionTreeClassifier(criterion="entropy", max_depth=3, random_state=0).fit(x_train, y_train)
    accuracy = [KNeighborsClassifier(n_neighbors=k).fit(x_train, y_train).score(x_test, y_test) for k in range(1, 40, 2)]
    best_k = range(1, 40, 2)[accuracy.index(max(accuracy))]
    knn = KNeighborsClassifier(n_neighbors=best_k).fit(x_train, y_train)
    gnb = GaussianNB().fit(x_train, y_train)
    models = {"depression-tree": tree, "depression-knn": knn, "depression-nb": gnb}
    return list(x.columns), num_cols, x_test, best_k, {k: (m.predict_proba(x_test)[:, 1], m.predict(x_test))
                                                      for k, m in models.items()}


def replay_svm(drop_health: bool = False):
    df = pd.read_csv(P.DATA_DIR / "Student_Depression_Dataset.csv")
    X, y = df.drop("Depression", axis=1), df["Depression"]
    if drop_health:
        X = X.drop("Health_condition", axis=1)
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.20, random_state=42, stratify=y)
    pre = ColumnTransformer([
        ("cat", OneHotEncoder(handle_unknown="ignore"), X.select_dtypes(include="str").columns),
        ("num", StandardScaler(), X.select_dtypes(include="number").columns),
    ])
    model = SVC().fit(pre.fit_transform(X_train), y_train)
    return X_test, y_test, model.predict(pre.transform(X_test))


# ----------------------------------------------------------------------- checks


def verify_diamonds(exp: P.Experiment, poly: bool) -> None:
    header(exp)
    cols, x_test, pred, reg = replay_diamonds(poly)
    check(cols == exp.extras["features"], "feature columns match notebook", f"{len(cols)} columns")
    check(list(x_test.index) == list(exp.X_test.index), f"same {len(x_test)} held-out rows")
    mine = ours(exp)
    diff = float(np.max(np.abs(mine - pred)))
    check(diff < 1e-6, "predictions equal literal replay on all held-out rows", f"max |diff| = ${diff:.2e}")

    by_index = dict(zip(exp.X_test.index, mine))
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


def verify_onelinreg(exp: P.Experiment) -> None:
    header(exp)
    x_test, pred, reg = replay_onelinreg()
    check(list(x_test.index) == list(exp.X_test.index), f"same {len(x_test)} held-out rows (after IQR filter)")
    diff = float(np.max(np.abs(ours(exp) - pred)))
    check(diff < 1e-6, "predictions equal literal replay on all held-out rows", f"max |diff| = ${diff:.2e}")

    intercept, slope = notebook_output(exp.notebook, "print(regressor.intercept_)").replace("[", " ").replace("]", " ").split()
    check(abs(exp.extras["intercept"] - float(intercept)) < 1e-6
          and abs(exp.extras["coefficients"]["carat"] - float(slope)) < 1e-6,
          "intercept and slope reproduced", f"{float(intercept):.2f} + {float(slope):.2f} × carat")
    m = exp.metrics
    out = notebook_output(exp.notebook, "r2 = r2_score")
    rec = dict(re.findall(r"^(R2 Score|MAE|RMSE): (\S+)$", out, re.M))
    check(abs(m["r2_test"] - float(rec["R2 Score"])) < 1e-9 and abs(m["mae"] - float(rec["MAE"])) < 1e-6
          and abs(m["rmse"] - float(rec["RMSE"])) < 1e-6,
          "printed R², MAE and RMSE reproduced", f"R² {m['r2_test']:.4f}, MAE {m['mae']:.2f}, RMSE {m['rmse']:.2f}")
    out = notebook_output(exp.notebook, "regressor.score(x_train")
    check(f"Train Score {m['r2_train']:.2f}" in out and f"Test Score {m['r2_test']:.2f}" in out,
          "train/test R² reproduced", f"{m['r2_train']:.4f} / {m['r2_test']:.4f}")


def verify_classifier(exp: P.Experiment, x_test, proba, labels, report_marker: str | None, *, cols=None) -> None:
    if cols is not None:
        check(cols == exp.extras["features"], "feature columns match notebook", f"{len(cols)} columns")
    check(list(x_test.index) == list(exp.X_test.index), f"same {len(x_test)} held-out rows")
    if proba is not None:
        diff = float(np.max(np.abs(ours(exp) - proba)))
        check(diff < 1e-9, "probabilities equal literal replay on all held-out rows", f"max |diff| = {diff:.2e}")
    mine = ours(exp, "label")
    check(bool(np.all(mine == labels)), "predicted classes equal literal replay on all held-out rows",
          f"accuracy {exp.metrics['accuracy']:.4f}")
    if report_marker:
        report = classification_report(exp.y_test, mine)
        check(report.strip() == notebook_output(exp.notebook, report_marker).strip(),
              "classification report identical to notebook")


def verify_logreg(exp: P.Experiment) -> None:
    header(exp)
    cols, num_cols, x_test, proba, labels = replay_logreg()
    check(num_cols == P.DEP_SCALED, "scaled columns match notebook", ", ".join(num_cols))
    verify_classifier(exp, x_test, proba, labels, "classification_report(y_test, y_pred)", cols=cols)
    m = exp.metrics
    check(f"Accuracy: {m['accuracy']:.4f}" in notebook_output(exp.notebook, "print('Accuracy"), "printed accuracy reproduced")
    check(ints(notebook_output(exp.notebook, "cm = confusion_matrix(y_test, y_pred)")) == sum(m["confusion"], []),
          "confusion matrix identical to notebook", str(m["confusion"]))
    out = notebook_output(exp.notebook, "model.score(x_train")
    check(f"Train Score: {m['accuracy_train']:.2f}" in out and f"Test Score: {m['accuracy']:.2f}" in out,
          "train/test score reproduced")


def verify_dt_knn_nb(exps: dict[str, P.Experiment]) -> None:
    cols, num_cols, x_test, best_k, replays = replay_dt_knn_nb()
    nb = "dt_knn_nb.ipynb"
    for key, marker in [("depression-tree", None), ("depression-knn", "classification_report(y_test, y_pred_knn)"),
                        ("depression-nb", "classification_report(y_test, y_pred_nb)")]:
        exp = exps[key]
        header(exp)
        if key == "depression-tree":
            check(num_cols == P.DEP_SCALED, "scaled columns match notebook", ", ".join(num_cols))
        verify_classifier(exp, x_test, *replays[key], marker, cols=cols)
    m = exps["depression-tree"].metrics
    out = notebook_output(nb, "dectree.score(x_train")
    check(f"Train Score: {m['accuracy_train']:.4f}" in out and f"Test Score: {m['accuracy']:.4f}" in out,
          "tree: train/test score reproduced", f"{m['accuracy_train']:.4f} / {m['accuracy']:.4f}")
    recorded_k = int(notebook_output(nb, "best_k = ks[").split()[0])
    check(exps["depression-knn"].metrics["best_k"] == recorded_k == best_k, "knn: best k reproduced", f"k = {recorded_k}")
    m = exps["depression-nb"].metrics
    check(f"Accuracy: {m['accuracy']:.4f}" in notebook_output(nb, "accuracy_score(y_test, y_pred_nb)"),
          "nb: printed accuracy reproduced", f"{m['accuracy']:.4f}")


def verify_svm(exp: P.Experiment) -> None:
    header(exp)
    x_test, y_test, labels = replay_svm()
    verify_classifier(exp, x_test, None, (labels == "Yes").astype(int), None)
    m = exp.metrics
    out = notebook_output(exp.notebook, 'print("Accuracy:", accuracy_score(y_test, y_pred))')
    check(f"Accuracy: {m['accuracy']}" in out, "printed accuracy reproduced exactly", f"{m['accuracy']}")
    check(ints(out.split("Confusion Matrix:")[1].split("Classification")[0]) == sum(m["confusion"], []),
          "confusion matrix identical to notebook", str(m["confusion"]))
    report = classification_report(y_test, np.where(ours(exp, "label") == 1, "Yes", "No"))
    check(report.strip() in out, "classification report identical to notebook")
    _, y_alt, alt = replay_svm(drop_health=True)
    out = notebook_output(exp.notebook, "X_without_health = ")
    w = m["without_health"]
    check(f"Accuracy: {w['accuracy']}" in out and abs(w["accuracy"] - float(np.mean(alt == y_alt))) < 1e-12,
          "without Health_condition: accuracy reproduced", f"{w['accuracy']:.4f}, recall (Yes) {w['recall_1']:.2f}")


def main() -> int:
    sys.stdout.reconfigure(encoding="utf-8")
    exps = P.build_all()
    verify_onelinreg(exps["diamonds-simple"])
    verify_diamonds(exps["diamonds-linear"], poly=False)
    verify_diamonds(exps["diamonds-poly"], poly=True)
    verify_logreg(exps["depression-logreg"])
    verify_dt_knn_nb(exps)
    verify_svm(exps["depression-svm"])
    print("\n" + ("All checks passed." if not FAILURES else f"{len(FAILURES)} check(s) failed: {FAILURES}"))
    return 1 if FAILURES else 0


if __name__ == "__main__":
    sys.exit(main())
