"""Kalam Data API + static front end, served from one origin.

Run:  .venv\\Scripts\\python -m uvicorn api.main:app --port 8765
"""

from __future__ import annotations

import math
import random
import warnings
from contextlib import asynccontextmanager
from functools import lru_cache
from io import BytesIO
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.responses import HTMLResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from PIL import Image, ImageOps
from pillow_heif import register_heif_opener
from pydantic import BaseModel

from .pipelines import Experiment, build_all

warnings.filterwarnings("ignore", module="sklearn")  # notebook-faithful lbfgs stops at 100 iterations
register_heif_opener()  # iPhone photos (.heic) open like any other image

DIST = Path(__file__).resolve().parent.parent / "web" / "dist"
MEDIA = Path(__file__).resolve().parent.parent / "media"
PHOTO_SUFFIXES = {".jpg", ".jpeg", ".png", ".webp", ".heic", ".heif"}
PHOTO_MAX_SIDE = 1800
EXPERIMENTS: dict[str, Experiment] = {}


@asynccontextmanager
async def lifespan(_: FastAPI):
    EXPERIMENTS.update(build_all())
    yield


app = FastAPI(title="Kalam Data", lifespan=lifespan)


MESSAGES = {
    "en": {
        "attention": "Some inputs need attention.",
        "required": "Required.",
        "choose": "Choose one of: {options}.",
        "sep": ", ",
        "number": "Enter a number.",
        "range": "Must be {lo}–{hi}, the range in the data.",
        "whole": "Must be a whole number.",
        "unknown": "Unknown input.",
        "sweep": "'{sweep}' is not a sweep option for this experiment.",
    },
    "ar": {
        "attention": "فيه مدخلات محتاجة تتظبط.",
        "required": "مطلوب.",
        "choose": "اختار واحدة من: {options}.",
        "sep": "، ",
        "number": "اكتب رقم.",
        "range": "لازم يكون بين {lo} و{hi}، وده المدى الموجود في البيانات.",
        "whole": "لازم يكون رقم صحيح.",
        "unknown": "مدخل مش معروف.",
        "sweep": "'{sweep}' مش من المتغيرات المتاحة في التجربة دي.",
    },
}


def messages(lang: str) -> dict[str, str]:
    return MESSAGES.get(lang, MESSAGES["en"])


class InputError(Exception):
    def __init__(self, errors: dict[str, str], detail: str):
        self.errors = errors
        self.detail = detail


@app.exception_handler(InputError)
async def input_error_handler(_, exc: InputError):
    return JSONResponse(status_code=422, content={"detail": exc.detail, "errors": exc.errors})


class PredictRequest(BaseModel):
    inputs: dict[str, Any]
    sweep: str | None = None
    lang: str = "en"


def _fmt(v: float) -> str:
    return f"{v:g}"


def validate(exp: Experiment, inputs: dict[str, Any], lang: str = "en") -> dict[str, Any]:
    """Check every input against the experiment's spec; raise InputError with per-field messages in `lang`."""
    msg = messages(lang)
    errors: dict[str, str] = {}
    clean: dict[str, Any] = {}
    for spec in exp.inputs:
        name = spec["name"]
        if name not in inputs or inputs[name] is None or inputs[name] == "":
            errors[name] = msg["required"]
            continue
        value = inputs[name]
        if spec["kind"] == "choice":
            if value not in spec["options"] or isinstance(value, bool):
                errors[name] = msg["choose"].format(options=msg["sep"].join(map(str, spec["options"])))
            else:
                clean[name] = value
            continue
        if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
            errors[name] = msg["number"]
        elif not spec["min"] <= value <= spec["max"]:
            errors[name] = msg["range"].format(lo=_fmt(spec["min"]), hi=_fmt(spec["max"]))
        elif spec["integer"] and value != int(value):
            errors[name] = msg["whole"]
        else:
            clean[name] = int(value) if spec["integer"] else float(value)
    for name in inputs.keys() - set(exp.input_names):
        errors[name] = msg["unknown"]
    if errors:
        raise InputError(errors, msg["attention"])
    return clean


def get_experiment(key: str) -> Experiment:
    if key not in EXPERIMENTS:
        raise HTTPException(status_code=404, detail=f"Unknown experiment '{key}'.")
    return EXPERIMENTS[key]


def describe(exp: Experiment) -> dict[str, Any]:
    return {
        "key": exp.key,
        "title": exp.title,
        "notebook": exp.notebook,
        "task": exp.task,
        "target": exp.target,
        "targetLabel": exp.target_label,
        "inputs": exp.inputs,
        "sweepFeatures": exp.sweep_features,
        "caratScalesDims": exp.carat_scales_dims,
        "preprocessing": exp.preprocessing,
        "metrics": exp.metrics,
        "extras": exp.extras,
    }


@app.get("/api/health")
def health():
    return {"ok": bool(EXPERIMENTS), "experiments": list(EXPERIMENTS)}


def media_photos() -> dict[str, Path]:
    """Every photo in media/, by file name. Lookups go through this listing, so a name can never escape the folder."""
    if not MEDIA.is_dir():
        return {}
    files = sorted(MEDIA.iterdir(), key=lambda p: p.name.lower())
    return {p.name: p for p in files if p.is_file() and p.suffix.lower() in PHOTO_SUFFIXES}


@lru_cache(maxsize=64)
def web_jpeg(path: Path, mtime_ns: int) -> bytes:
    """Upright, browser-ready JPEG no larger than PHOTO_MAX_SIDE; keyed on mtime so a replaced file is re-encoded."""
    with Image.open(path) as im:
        im = ImageOps.exif_transpose(im).convert("RGB")
        im.thumbnail((PHOTO_MAX_SIDE, PHOTO_MAX_SIDE))
        buf = BytesIO()
        im.save(buf, "JPEG", quality=85, progressive=True)
    return buf.getvalue()


@app.get("/api/team-photos")
def team_photos():
    """File names of the photos in media/; adding or removing one needs only a page refresh."""
    return list(media_photos())


@app.get("/api/team-photos/{name}")
def team_photo(name: str):
    path = media_photos().get(name)
    if path is None:
        raise HTTPException(status_code=404, detail="No photo with that name in media.")
    try:
        data = web_jpeg(path, path.stat().st_mtime_ns)
    except (OSError, ValueError) as exc:
        raise HTTPException(status_code=415, detail="That photo could not be read.") from exc
    return Response(data, media_type="image/jpeg", headers={"Cache-Control": "no-cache"})


@app.get("/api/experiments")
def experiments():
    return [describe(e) for e in EXPERIMENTS.values()]


@app.get("/api/experiments/{key}/sample")
def sample(key: str):
    """A random row from the held-out test set, so the true answer is known and unseen by the model."""
    exp = get_experiment(key)
    idx = random.choice(list(exp.X_test.index))
    return {"inputs": exp.row_inputs(exp.X_test, idx), "actual": float(exp.y_test.loc[idx]), "row": int(idx)}


@app.post("/api/experiments/{key}/predict")
def predict(key: str, req: PredictRequest):
    exp = get_experiment(key)
    if req.sweep is not None and req.sweep not in exp.sweep_features:
        msg = messages(req.lang)
        raise InputError({"sweep": msg["sweep"].format(sweep=req.sweep)}, msg["attention"])
    inputs = validate(exp, req.inputs, req.lang)
    result: dict[str, Any] = {"prediction": exp.predict([inputs])[0]}
    if req.sweep:
        result["curve"] = exp.curve(inputs, req.sweep)
    return result


if DIST.is_dir():
    app.mount("/", StaticFiles(directory=DIST, html=True), name="web")
else:

    @app.get("/", response_class=HTMLResponse)
    def missing_build():
        return "<p>Front end not built. Run <code>npm run build</code> in <code>web/</code>.</p>"
