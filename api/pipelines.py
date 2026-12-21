"""Reusable versions of the notebook models.

Each experiment reproduces its notebook exactly:
  * the same row cleaning (done before the split, as in the notebook),
  * the same train/test split (size, seed and stratification),
  * the same scaling and estimator settings,
and wraps the column handling (pd.get_dummies(drop_first=True), partial scaling) in
scikit-learn transformers so the fitted pipeline accepts raw, human-readable inputs.

`api/verify_notebooks.py` checks these pipelines against the notebooks' own outputs.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
from sklearn.base import BaseEstimator, TransformerMixin
from sklearn.compose import ColumnTransformer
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
from sklearn.naive_bayes import GaussianNB
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, PolynomialFeatures, StandardScaler
from sklearn.svm import SVC
from sklearn.tree import DecisionTreeClassifier

DATA_DIR = Path(__file__).resolve().parent.parent
SPLIT = {"test_size": 0.30, "random_state": 101}
KNN_KS = list(range(1, 40, 2))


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


class ScaleColumns(BaseEstimator, TransformerMixin):
    """StandardScaler on some columns only, in place, as `x_train[cols] = scaler.fit_transform(...)` does."""

    def __init__(self, columns: list[str]):
        self.columns = columns

    def fit(self, X: pd.DataFrame, y=None):
        self.scaler_ = StandardScaler().fit(X[self.columns])
        return self

    def transform(self, X: pd.DataFrame) -> pd.DataFrame:
        out = X.copy()
        out[self.columns] = self.scaler_.transform(X[self.columns])
        return out


# ---------------------------------------------------------------- data loading


def load_diamonds() -> pd.DataFrame:
    """Rows and columns exactly as the diamond notebooks prepare them."""
    df = pd.read_csv(DATA_DIR / "diamonds.csv").drop("Unnamed: 0", axis=1)
    return df[(df["x"] > 0) & (df["y"] > 0) & (df["z"] > 0)]


def iqr_bounds(s: pd.Series) -> tuple[float, float]:
    """onelinreg.ipynb's remove_out: keep values within 1.5 IQR of the quartiles."""
    q1, q3 = s.quantile(0.25), s.quantile(0.75)
    return float(q1 - 1.5 * (q3 - q1)), float(q3 + 1.5 * (q3 - q1))


def load_depression() -> pd.DataFrame:
    return pd.read_csv(DATA_DIR / "Student_Depression_Dataset.csv")


DIAMOND_NUMERIC = ["carat", "depth", "table", "x", "y", "z"]
DIAMOND_CATEGORICAL = ["cut", "color", "clarity"]

CUT_ORDER = ["Fair", "Good", "Very Good", "Premium", "Ideal"]
COLOR_ORDER = ["J", "I", "H", "G", "F", "E", "D"]  # worst -> best
CLARITY_ORDER = ["I1", "SI2", "SI1", "VS2", "VS1", "VVS2", "VVS1", "IF"]  # worst -> best

DEP_NUMERIC = ["Age", "Current_semester", "CGPA", "Cost_without_study"]
DEP_CATEGORICAL = [
    "Gender",
    "Family_background",
    "Relationship_status",
    "Marital_status",
    "Living_style",
    "friend_circle",
    "Health_condition",
    "Home_division",
]
# The notebooks scale `select_dtypes(include='int')`: every numeric column except CGPA.
DEP_SCALED = ["Age", "Current_semester", "Cost_without_study"]
DEP_SWEEP = ["CGPA", "Age", "Cost_without_study"]


def diamonds_simple_pipeline() -> Pipeline:
    return Pipeline([("model", LinearRegression())])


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


def depression_pipeline(model) -> Pipeline:
    """logreg.ipynb and dt_knn_nb.ipynb: get_dummies(drop_first), then scale the integer columns."""
    return Pipeline(
        [
            ("encode", NotebookDummies(DEP_NUMERIC, DEP_CATEGORICAL)),
            ("scale", ScaleColumns(DEP_SCALED)),
            ("model", model),
        ]
    )


def depression_svm_pipeline(categorical=DEP_CATEGORICAL) -> Pipeline:
    """SVM_Classifiction.ipynb: one-hot every category (no level dropped), scale every number, SVC()."""
    return Pipeline(
        [
            (
                "encode",
                ColumnTransformer(
                    [
                        ("cat", OneHotEncoder(handle_unknown="ignore"), list(categorical)),
                        ("num", StandardScaler(), DEP_NUMERIC),
                    ],
                    verbose_feature_names_out=False,
                ),
            ),
            # probability=True adds Platt scaling for the displayed probability; the fitted
            # SVM, and so every predicted class, is the same as the notebook's SVC().
            ("model", SVC(probability=True, random_state=0)),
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


# ---------------------------------------------------------------- diamonds (regression)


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


def build_diamonds_simple() -> Experiment:
    df = load_diamonds()
    lo, hi = iqr_bounds(df["price"])
    kept = df[df["price"].between(lo, hi)]
    X, y = kept[["carat"]], kept["price"]
    X_train, X_test, y_train, y_test = train_test_split(X, y, **SPLIT)
    pipe = diamonds_simple_pipeline().fit(X_train, y_train)
    metrics, _ = _regression_metrics(pipe, X_train, X_test, y_train, y_test)
    removed = len(df) - len(kept)
    exp = Experiment(
        key="diamonds-simple",
        title="Pricing a diamond by its weight",
        notebook="onelinreg.ipynb",
        task="regression",
        target="price",
        target_label="Predicted price",
        pipeline=pipe,
        X_train=X_train,
        X_test=X_test,
        y_train=y_train,
        y_test=y_test,
        inputs=[_num("carat", "Carat", X["carat"], step=0.01, unit="ct")],
        sweep_features=["carat"],
        preprocessing=[
            "Dropped the row-index column and 20 rows with a zero x, y or z",
            f"Removed {removed:,} price outliers ({removed / len(df):.1%}) with the 1.5 × IQR rule: "
            f"prices above ${hi:,.0f} were dropped",
            "Kept one feature, carat",
            "70/30 train/test split, random_state=101",
            "LinearRegression(): one straight line, price = intercept + slope × carat",
        ],
        metrics=metrics,
    )
    model = pipe.named_steps["model"]
    sample = X_train.assign(price=y_train).sample(500, random_state=7)
    exp.extras["observed"] = {"features": ["carat"], "rows": sample[["carat", "price"]].values.tolist()}
    exp.extras["features"] = ["carat"]
    exp.extras["intercept"] = float(model.intercept_)
    exp.extras["coefficients"] = {"carat": float(model.coef_[0])}
    return exp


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


# ---------------------------------------------------------------- student depression (classification)


def _depression_inputs(X: pd.DataFrame) -> list[dict[str, Any]]:
    return [
        _choice(
            "Health_condition",
            "Health condition",
            ["Good", "Normal", "Abnormal", "Critical"],
            hint="The strongest signal in this data; see How it works",
        ),
        _choice("Gender", "Gender", ["Female", "Male"]),
        _choice("Relationship_status", "Relationship status", ["Single", "In a Relationship", "Complicated"],
                ["Single", "In a relationship", "Complicated"]),
        _choice("Marital_status", "Marital status", ["Unmarried", "Married", "Separated"]),
        _choice("Family_background", "Family background", ["Lower Middle class", "Middle class", "Rich class"],
                ["Lower middle", "Middle", "Rich"]),
        _choice("Living_style", "Living arrangement", ["Bachelor", "Family"], ["Bachelor housing", "With family"]),
        _choice("friend_circle", "Has a friend circle", ["Yes", "No"]),
        _choice(
            "Home_division",
            "Home division",
            ["Barisal", "Chittagong", "Dhaka", "Khulna", "Mymensingh", "Rajshahi", "Rangpur", "Sylhet"],
            hint="Division of Bangladesh",
        ),
        _num("Age", "Age", X["Age"], step=1, unit="yrs", integer=True),
        _num("Current_semester", "Current semester", X["Current_semester"], step=1, integer=True),
        _num("CGPA", "CGPA", X["CGPA"], step=0.01, hint="Out of 4.00"),
        _num("Cost_without_study", "Living costs (excl. study)", X["Cost_without_study"], step=100, integer=True),
    ]


def _depression_frame() -> tuple[pd.DataFrame, pd.Series]:
    df = load_depression()
    return df[DEP_NUMERIC + DEP_CATEGORICAL], (df["Depression"] == "Yes").astype(int).rename("Depression")


def _classification_metrics(pipe, X_train, X_test, y_train, y_test) -> dict[str, Any]:
    y_pred = pipe.predict(X_test)
    p, r, f1, support = precision_recall_fscore_support(y_test, y_pred)
    return {
        "accuracy": float(accuracy_score(y_test, y_pred)),
        "accuracy_train": float(accuracy_score(y_train, pipe.predict(X_train))),
        "per_class": {
            str(c): {"precision": float(p[i]), "recall": float(r[i]), "f1": float(f1[i]), "support": int(support[i])}
            for i, c in enumerate([0, 1])
        },
        "confusion": confusion_matrix(y_test, y_pred).tolist(),
        "n_train": int(len(X_train)),
        "n_test": int(len(X_test)),
    }


def _depression_experiment(key, title, notebook, pipe, split, steps, *, X) -> Experiment:
    X_train, X_test, y_train, y_test = split
    exp = Experiment(
        key=key,
        title=title,
        notebook=notebook,
        task="classification",
        target="Depression",
        target_label="Chance of depression",
        pipeline=pipe,
        X_train=X_train,
        X_test=X_test,
        y_train=y_train,
        y_test=y_test,
        inputs=_depression_inputs(X),
        sweep_features=DEP_SWEEP,
        preprocessing=steps,
        metrics=_classification_metrics(pipe, X_train, X_test, y_train, y_test),
    )
    pts = X_train.assign(Depression=y_train).sample(800, random_state=7)
    exp.extras["observed"] = {"features": DEP_SWEEP, "rows": pts[DEP_SWEEP + ["Depression"]].values.tolist()}
    encode = pipe.named_steps["encode"]
    exp.extras["features"] = [str(f) for f in encode.get_feature_names_out()]
    return exp


DUMMIES_STEP = "One-hot encoded the 8 categorical columns, dropping the first level of each"
SCALE_STEP = "StandardScaler on Age, Current_semester and Cost_without_study (CGPA left as is)"


def build_depression_logreg() -> Experiment:
    X, y = _depression_frame()
    split = train_test_split(X, y, **SPLIT, stratify=y)
    pipe = depression_pipeline(LogisticRegression()).fit(split[0], split[2])
    return _depression_experiment(
        "depression-logreg",
        "Is this student depressed? A logistic answer",
        "logreg.ipynb",
        pipe,
        split,
        [
            DUMMIES_STEP,
            "Mapped Depression to 1 (Yes) and 0 (No)",
            "70/30 train/test split, stratified on Depression, random_state=101",
            SCALE_STEP + ", fitted on the training set",
            "LogisticRegression() with default settings",
        ],
        X=X,
    )


def _dt_knn_nb_split():
    X, y = _depression_frame()
    return X, train_test_split(X, y, **SPLIT)


DT_KNN_NB_STEPS = [
    DUMMIES_STEP,
    "Mapped Depression to 1 (Yes) and 0 (No)",
    "70/30 train/test split, random_state=101 (not stratified)",
    SCALE_STEP + ", fitted on the training set",
]


def build_depression_tree() -> Experiment:
    X, split = _dt_knn_nb_split()
    pipe = depression_pipeline(DecisionTreeClassifier(criterion="entropy", max_depth=3, random_state=0))
    pipe.fit(split[0], split[2])
    exp = _depression_experiment(
        "depression-tree",
        "Is this student depressed? Three yes/no questions",
        "dt_knn_nb.ipynb",
        pipe,
        split,
        DT_KNN_NB_STEPS
        + ["DecisionTreeClassifier(criterion='entropy', max_depth=3, random_state=0): at most 3 questions per answer"],
        X=X,
    )
    exp.metrics["tree_leaves"] = int(pipe.named_steps["model"].get_n_leaves())
    return exp


def build_depression_knn() -> Experiment:
    X, split = _dt_knn_nb_split()
    X_train, X_test, y_train, y_test = split
    # As in the notebook: try odd k from 1 to 39 and keep the best test accuracy.
    scores = [depression_pipeline(KNeighborsClassifier(n_neighbors=k)).fit(X_train, y_train).score(X_test, y_test)
              for k in KNN_KS]
    best_k = KNN_KS[scores.index(max(scores))]
    pipe = depression_pipeline(KNeighborsClassifier(n_neighbors=best_k)).fit(X_train, y_train)
    exp = _depression_experiment(
        "depression-knn",
        "Is this student depressed? Ask the nearest neighbours",
        "dt_knn_nb.ipynb",
        pipe,
        split,
        DT_KNN_NB_STEPS
        + [
            f"Tried k = 1, 3, …, 39 and kept the best test accuracy: k = {best_k}",
            f"KNeighborsClassifier(n_neighbors={best_k}): the answer is a vote of the {best_k} most similar students",
        ],
        X=X,
    )
    exp.metrics["best_k"] = best_k
    exp.extras["k_scores"] = {"k": KNN_KS, "accuracy": [float(s) for s in scores]}
    return exp


def build_depression_nb() -> Experiment:
    X, split = _dt_knn_nb_split()
    pipe = depression_pipeline(GaussianNB()).fit(split[0], split[2])
    return _depression_experiment(
        "depression-nb",
        "Is this student depressed? Weighing the evidence",
        "dt_knn_nb.ipynb",
        pipe,
        split,
        DT_KNN_NB_STEPS + ["GaussianNB(): each column treated as independent evidence, combined with Bayes' rule"],
        X=X,
    )


SVM_SPLIT = {"test_size": 0.20, "random_state": 42}


def build_depression_svm() -> Experiment:
    X, y = _depression_frame()
    split = train_test_split(X, y, **SVM_SPLIT, stratify=y)
    pipe = depression_svm_pipeline().fit(split[0], split[2])
    exp = _depression_experiment(
        "depression-svm",
        "Is this student depressed? Drawing the widest margin",
        "SVM_Classifiction.ipynb",
        pipe,
        split,
        [
            "80/20 train/test split, stratified on Depression, random_state=42",
            "OneHotEncoder on the 8 categorical columns, keeping every level",
            "StandardScaler on all 4 numeric columns (Age, Current_semester, CGPA, Cost_without_study)",
            "SVC() with default settings (RBF kernel, C=1); probabilities shown here come from Platt scaling",
        ],
        X=X,
    )
    # The notebook's follow-up: retrain without Health_condition to test for leakage.
    without = [c for c in DEP_CATEGORICAL if c != "Health_condition"]
    X_tr, X_te, y_tr, y_te = (part.drop(columns="Health_condition") if i < 2 else part for i, part in enumerate(split))
    alt = depression_svm_pipeline(without)
    alt.set_params(model=SVC())
    alt.fit(X_tr, y_tr)
    pred = alt.predict(X_te)
    exp.metrics["without_health"] = {
        "accuracy": float(accuracy_score(y_te, pred)),
        "recall_1": float(precision_recall_fscore_support(y_te, pred)[1][1]),
    }
    return exp


def build_all() -> dict[str, Experiment]:
    exps = [
        build_diamonds_simple(),
        build_diamonds_linear(),
        build_diamonds_poly(),
        build_depression_logreg(),
        build_depression_tree(),
        build_depression_knn(),
        build_depression_nb(),
        build_depression_svm(),
    ]
    return {e.key: e for e in exps}
