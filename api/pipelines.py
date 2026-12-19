"""Reusable versions of the three notebook models.

Each experiment reproduces its notebook exactly:
  * the same row cleaning (done before the split, as in the notebook),
  * the same train/test split (test_size=0.30, random_state=101),
  * the same estimator settings,
and wraps the column handling (pd.get_dummies(drop_first=True)) in a scikit-learn
transformer so the fitted pipeline accepts raw, human-readable inputs.

`api/verify_notebooks.py` checks these pipelines against the notebooks' own outputs.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
from sklearn.base import BaseEstimator, TransformerMixin
from sklearn.linear_model import LinearRegression, LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    confusion_matrix,
    mean_absolute_error,
    mean_squared_error,
    precision_recall_fscore_support,
    r2_score,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import PolynomialFeatures, StandardScaler

DATA_DIR = Path(__file__).resolve().parent.parent
SPLIT = {"test_size": 0.30, "random_state": 101}


class NotebookDummies(BaseEstimator, TransformerMixin):
    """`pd.get_dummies(df, columns=categorical, drop_first=True)` with categories frozen at fit.

    Output column order matches the notebooks: numeric columns first (in the given order),
    then one indicator per non-first category of each categorical column.
    """

    def __init__(self, numeric: list[str], categorical: list[str]):
        self.numeric = numeric
        self.categorical = categorical

    def fit(self, X: pd.DataFrame, y=None):
        self.categories_ = {c: sorted(X[c].unique()) for c in self.categorical}
        self.feature_names_ = list(self.numeric) + [
            f"{c}_{v}" for c in self.categorical for v in self.categories_[c][1:]
        ]
        return self

    def transform(self, X: pd.DataFrame) -> pd.DataFrame:
        out = X[self.numeric].astype(float).copy()
        for c in self.categorical:
            for v in self.categories_[c][1:]:
                out[f"{c}_{v}"] = (X[c] == v).astype(float)
        return out

    def get_feature_names_out(self, input_features=None):
        return np.asarray(self.feature_names_, dtype=object)


# ---------------------------------------------------------------- data loading


def load_titanic() -> pd.DataFrame:
    """Rows and columns exactly as logreg.ipynb prepares them before get_dummies."""
    df = pd.read_csv(DATA_DIR / "Titanic.csv")
    df = df.drop("Cabin", axis=1)
    df["Age"] = df["Age"].fillna(df["Age"].median())
    df["Embarked"] = df["Embarked"].fillna(df["Embarked"].mode()[0])
    return df.drop("PassengerId", axis=1)


def load_diamonds() -> pd.DataFrame:
    """Rows and columns exactly as mullinreg/polylinreg.ipynb prepare them."""
    df = pd.read_csv(DATA_DIR / "diamonds.csv").drop("Unnamed: 0", axis=1)
    return df[(df["x"] > 0) & (df["y"] > 0) & (df["z"] > 0)]


TITANIC_NUMERIC = ["Pclass", "Age", "SibSp", "Parch", "Fare"]
TITANIC_CATEGORICAL = ["Sex", "Embarked"]
DIAMOND_NUMERIC = ["carat", "depth", "table", "x", "y", "z"]
DIAMOND_CATEGORICAL = ["cut", "color", "clarity"]

CUT_ORDER = ["Fair", "Good", "Very Good", "Premium", "Ideal"]
COLOR_ORDER = ["J", "I", "H", "G", "F", "E", "D"]  # worst -> best
CLARITY_ORDER = ["I1", "SI2", "SI1", "VS2", "VS1", "VVS2", "VVS1", "IF"]  # worst -> best


def titanic_pipeline() -> Pipeline:
    return Pipeline(
        [
            ("encode", NotebookDummies(TITANIC_NUMERIC, TITANIC_CATEGORICAL)),
            # Notebook default: lbfgs, max_iter=100 (it stops at the limit with a
            # ConvergenceWarning in the notebook too; kept as-is to match its results).
            ("model", LogisticRegression()),
        ]
    )


def diamonds_linear_pipeline() -> Pipeline:
    return Pipeline(
        [
            ("encode", NotebookDummies(DIAMOND_NUMERIC, DIAMOND_CATEGORICAL)),
            ("model", LinearRegression()),
        ]
    )


def diamonds_poly_pipeline() -> Pipeline:
    return Pipeline(
        [
            ("encode", NotebookDummies(DIAMOND_NUMERIC, DIAMOND_CATEGORICAL)),
            ("scale", StandardScaler()),
            ("poly", PolynomialFeatures(degree=2)),
            ("model", LinearRegression()),
        ]
    )


# ---------------------------------------------------------------- experiments


@dataclass
class Experiment:
    key: str
    title: str
    notebook: str
    task: str  # "classification" | "regression"
    target: str
    target_label: str
    pipeline: Pipeline
    X_train: pd.DataFrame
    X_test: pd.DataFrame
    y_train: pd.Series
    y_test: pd.Series
    inputs: list[dict[str, Any]]
    sweep_features: list[str]
    preprocessing: list[str]
    carat_scales_dims: bool = False
    metrics: dict[str, Any] = field(default_factory=dict)
    extras: dict[str, Any] = field(default_factory=dict)

    @property
    def input_names(self) -> list[str]:
        return [f["name"] for f in self.inputs]

    def frame(self, rows: list[dict[str, Any]]) -> pd.DataFrame:
        return pd.DataFrame(rows, columns=self.input_names)

    def predict(self, rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
        X = self.frame(rows)
        if self.task == "classification":
            proba = self.pipeline.predict_proba(X)[:, 1]
            labels = self.pipeline.predict(X)
            return [
                {"value": float(p), "label": int(lab), "probabilities": {"0": float(1 - p), "1": float(p)}}
                for p, lab in zip(proba, labels)
            ]
        return [{"value": float(v)} for v in self.pipeline.predict(X)]

    def curve(self, inputs: dict[str, Any], feature: str, n: int = 81) -> dict[str, Any]:
        """Model output as `feature` sweeps the central 99% of its training values.

        Every other input is held at `inputs`, except that for diamonds a carat sweep
        rescales x, y and z by (carat ratio)^(1/3), so each point is a physically
        possible stone with the same proportions rather than a heavier stone with
        unchanged dimensions.
        """
        col = self.X_train[feature]
        lo, hi = float(col.quantile(0.005)), float(col.quantile(0.995))
        xs = np.linspace(lo, hi, n)
        rows = []
        for x in xs:
            row = {**inputs, feature: float(x)}
            if feature == "carat" and self.carat_scales_dims:
                ratio = (x / inputs["carat"]) ** (1 / 3)
                row.update({d: inputs[d] * ratio for d in ("x", "y", "z")})
            rows.append(row)
        ys = [p["value"] for p in self.predict(rows)]
        return {"feature": feature, "x": xs.round(4).tolist(), "y": [round(y, 5) for y in ys]}

    def row_inputs(self, X: pd.DataFrame, idx) -> dict[str, Any]:
        row = X.loc[idx]
        out: dict[str, Any] = {}
        for f in self.inputs:
            v = row[f["name"]]
            out[f["name"]] = v.item() if hasattr(v, "item") else v
        return out


def _num(name, label, s: pd.Series, *, step, unit="", integer=False, hint=""):
    return {
        "name": name,
        "label": label,
        "kind": "number",
        "min": float(s.min()),
        "max": float(s.max()),
        "step": step,
        "integer": integer,
        "unit": unit,
        "hint": hint,
    }


def _choice(name, label, options, labels=None, hint=""):
    return {
        "name": name,
        "label": label,
        "kind": "choice",
        "options": options,
        "optionLabels": labels or [str(o) for o in options],
        "hint": hint,
    }


def build_titanic() -> Experiment:
    df = load_titanic()
    X, y = df[TITANIC_NUMERIC + TITANIC_CATEGORICAL], df["Survived"]
    # The notebook splits after get_dummies; the split depends only on row count and
    # seed, so splitting the raw frame selects the identical rows.
    X_train, X_test, y_train, y_test = train_test_split(X, y, **SPLIT)
    pipe = titanic_pipeline().fit(X_train, y_train)
    y_pred = pipe.predict(X_test)
    p, r, f1, support = precision_recall_fscore_support(y_test, y_pred)
    inputs = [
        _choice("Sex", "Sex", ["female", "male"], ["Female", "Male"]),
        _choice("Pclass", "Ticket class", [1, 2, 3], ["1st", "2nd", "3rd"]),
        _num("Age", "Age", X["Age"], step=1, unit="yrs", hint="Missing ages were filled with the median (28)"),
        _num("Fare", "Fare", X["Fare"], step=0.5, unit="£"),
        _num("SibSp", "Siblings / spouses aboard", X["SibSp"], step=1, integer=True),
        _num("Parch", "Parents / children aboard", X["Parch"], step=1, integer=True),
        _choice("Embarked", "Port of embarkation", ["C", "Q", "S"], ["Cherbourg", "Queenstown", "Southampton"]),
    ]
    exp = Experiment(
        key="titanic",
        title="Who survived the Titanic?",
        notebook="logreg.ipynb",
        task="classification",
        target="Survived",
        target_label="Survival probability",
        pipeline=pipe,
        X_train=X_train,
        X_test=X_test,
        y_train=y_train,
        y_test=y_test,
        inputs=inputs,
        sweep_features=["Age", "Fare"],
        preprocessing=[
            "Dropped Cabin, PassengerId, Name and Ticket",
            "Filled missing Age with the median (28) and missing Embarked with the mode (S)",
            "One-hot encoded Sex and Embarked, dropping the first level (female, C)",
            "70/30 train/test split, random_state=101",
            "LogisticRegression() with default settings (lbfgs, 100 iterations, no scaling)",
        ],
    )
    exp.metrics = {
        "accuracy": float(accuracy_score(y_test, y_pred)),
        "per_class": {
            str(c): {"precision": float(p[i]), "recall": float(r[i]), "f1": float(f1[i]), "support": int(support[i])}
            for i, c in enumerate([0, 1])
        },
        "confusion": confusion_matrix(y_test, y_pred).tolist(),
        "n_train": int(len(X_train)),
        "n_test": int(len(X_test)),
    }
    pts = X_train.assign(Survived=y_train)
    exp.extras["observed"] = {
        "features": ["Age", "Fare"],
        "rows": pts[["Age", "Fare", "Survived"]].round(2).values.tolist(),
    }
    exp.extras["features"] = list(pipe.named_steps["encode"].feature_names_)
    return exp


def _diamond_inputs(X: pd.DataFrame) -> list[dict[str, Any]]:
    return [
        _num("carat", "Carat", X["carat"], step=0.01, unit="ct"),
        _choice("cut", "Cut", CUT_ORDER),
        _choice("color", "Color", COLOR_ORDER, hint="J is the worst, D the best"),
        _choice("clarity", "Clarity", CLARITY_ORDER, hint="I1 is the worst, IF the best"),
        _num("depth", "Depth", X["depth"], step=0.1, unit="%"),
        _num("table", "Table", X["table"], step=0.5, unit="%"),
        _num("x", "Length (x)", X["x"], step=0.01, unit="mm"),
        _num("y", "Width (y)", X["y"], step=0.01, unit="mm"),
        _num("z", "Depth (z)", X["z"], step=0.01, unit="mm"),
    ]


def _regression_metrics(pipe, X_train, X_test, y_train, y_test) -> tuple[dict[str, Any], np.ndarray]:
    pred_test = pipe.predict(X_test)
    mse = float(mean_squared_error(y_test, pred_test))
    return {
        "r2_train": float(r2_score(y_train, pipe.predict(X_train))),
        "r2_test": float(r2_score(y_test, pred_test)),
        "mse": mse,
        "rmse": mse**0.5,
        "mae": float(mean_absolute_error(y_test, pred_test)),
        "n_train": int(len(X_train)),
        "n_test": int(len(X_test)),
    }, pred_test


def _diamond_split():
    df = load_diamonds()
    X, y = df[DIAMOND_NUMERIC + DIAMOND_CATEGORICAL], df["price"]
    return X, train_test_split(X, y, **SPLIT)


def build_diamonds_linear() -> Experiment:
    X, (X_train, X_test, y_train, y_test) = _diamond_split()
    pipe = diamonds_linear_pipeline().fit(X_train, y_train)
    metrics, pred_test = _regression_metrics(pipe, X_train, X_test, y_train, y_test)
    exp = Experiment(
        key="diamonds-linear",
        title="Pricing a diamond, line by line",
        notebook="mullinreg.ipynb",
        task="regression",
        target="price",
        target_label="Predicted price",
        pipeline=pipe,
        X_train=X_train,
        X_test=X_test,
        y_train=y_train,
        y_test=y_test,
        inputs=_diamond_inputs(X),
        sweep_features=[],
        carat_scales_dims=True,
        preprocessing=[
            "Dropped the row-index column and 20 rows with a zero x, y or z",
            "One-hot encoded cut, color and clarity, dropping the first level (Fair, D, I1)",
            "70/30 train/test split, random_state=101",
            "LinearRegression() on 23 unscaled features",
        ],
        metrics=metrics,
    )
    rng = np.random.default_rng(7)
    pick = rng.choice(len(X_test), size=600, replace=False)
    exp.extras["holdout"] = {
        "actual": y_test.to_numpy()[pick].astype(float).tolist(),
        "predicted": pred_test[pick].round(2).tolist(),
        "n_shown": 600,
    }
    model = pipe.named_steps["model"]
    names = pipe.named_steps["encode"].feature_names_
    exp.extras["features"] = list(names)
    exp.extras["intercept"] = float(model.intercept_)
    exp.extras["coefficients"] = {n: float(c) for n, c in zip(names, model.coef_)}
    return exp


def build_diamonds_poly() -> Experiment:
    X, (X_train, X_test, y_train, y_test) = _diamond_split()
    pipe = diamonds_poly_pipeline().fit(X_train, y_train)
    metrics, _ = _regression_metrics(pipe, X_train, X_test, y_train, y_test)
    metrics["n_poly_terms"] = int(pipe.named_steps["poly"].n_output_features_)
    exp = Experiment(
        key="diamonds-poly",
        title="Pricing a diamond, with curves",
        notebook="polylinreg.ipynb",
        task="regression",
        target="price",
        target_label="Predicted price",
        pipeline=pipe,
        X_train=X_train,
        X_test=X_test,
        y_train=y_train,
        y_test=y_test,
        inputs=_diamond_inputs(X),
        sweep_features=["carat", "depth", "table"],
        carat_scales_dims=True,
        preprocessing=[
            "Dropped the row-index column and 20 rows with a zero x, y or z",
            "One-hot encoded cut, color and clarity, dropping the first level (Fair, D, I1)",
            "70/30 train/test split, random_state=101",
            "StandardScaler fitted on the training set",
            "PolynomialFeatures(degree=2): 23 features become 300 terms (squares and pairwise products)",
            "LinearRegression() on the expanded terms",
        ],
        metrics=metrics,
    )
    sample = X_train.assign(price=y_train).sample(500, random_state=7)
    exp.extras["observed"] = {
        "features": ["carat", "depth", "table"],
        "rows": sample[["carat", "depth", "table", "price"]].values.tolist(),
    }
    exp.extras["features"] = list(pipe.named_steps["encode"].feature_names_)
    return exp


def build_all() -> dict[str, Experiment]:
    exps = [build_titanic(), build_diamonds_linear(), build_diamonds_poly()]
    return {e.key: e for e in exps}
