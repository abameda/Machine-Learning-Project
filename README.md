<div align="center">

<img src="brand/logo/modellab-horizontal-1200.png" alt="Model Lab" width="520">

### Three classic machine learning experiments, turned into an interactive exhibit.

Pick a model, tweak the inputs, and watch the prediction move, with the real features, preprocessing and held-out metrics one click away.

![Python](https://img.shields.io/badge/Python-3.11+-3776AB?logo=python&logoColor=white)
![scikit-learn](https://img.shields.io/badge/scikit--learn-1.9-F7931E?logo=scikitlearn&logoColor=white)
![FastAPI](https://img.shields.io/badge/FastAPI-009688?logo=fastapi&logoColor=white)
![React](https://img.shields.io/badge/React-TypeScript-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white)
![Offline](https://img.shields.io/badge/runs-fully%20offline-1d44d8)

</div>

---

## ✨ What is it?

**Model Lab** wraps three Jupyter notebooks in a polished split-screen web app. Each experiment opens on a random **held-out** sample, so every number you see is honest.

- 🎯 **Live prediction**: a large, instantly updating result as you edit any input
- 🔀 **What If?**: pin a baseline, change one feature, and see the exact difference
- 📈 **Model-specific charts**: survival curves for Titanic, actual-vs-predicted for diamonds
- 🧠 **How it works**: the real features, preprocessing steps and measured metrics
- ✅ **Input validation**: ranges come from the data, with a clear message per field
- 📴 **Offline**: after first setup, fonts and scripts are bundled, no internet needed

## 🧪 The experiments

| # | Notebook | Dataset → target | Model | Held-out result |
|---|----------|------------------|-------|-----------------|
| 01 | `logreg.ipynb` | `Titanic.csv` → `Survived` | Logistic regression | **78.7%** accuracy (268 passengers) |
| 02 | `mullinreg.ipynb` | `diamonds.csv` → `price` | Multiple linear regression | **R² 0.92**, MSE 1,239,243 |
| 03 | `polylinreg.ipynb` | `diamonds.csv` → `price` | Degree-2 polynomial regression | **R² 0.97**, MAE $402 |

## 🏗️ Architecture

```mermaid
flowchart LR
    NB[("Notebooks<br/>+ CSV data")] -->|rebuilt as| P["api/pipelines.py<br/>scikit-learn Pipelines"]
    P --> A["FastAPI<br/>/experiments · /sample · /predict"]
    A <--> W["React + TypeScript<br/>(Vite)"]
    A -->|serves web/dist| B(("Browser<br/>127.0.0.1:8765"))
    W --> B
```

Everything, API and interface, is served from **one address: <http://127.0.0.1:8765/>**.

## 🚀 Quick start

Requirements: **Python 3.11+** and **Node.js 20+** (Node is only needed once, to build the interface).

**Easiest (Windows):** double-click `start-demo.cmd`. On first run it creates `.venv`, installs `requirements.txt`, builds `web/dist` if missing, starts the server, and opens the app when the models are ready (about 5–10 seconds). Keep its window open; close it or press Ctrl+C to stop.

**Manual** (PowerShell, from the repo root):

```powershell
py -3 -m venv .venv
.venv\Scripts\python -m pip install -r requirements.txt
cd web; npm ci; npm run build; cd ..
.venv\Scripts\python -m uvicorn api.main:app --host 127.0.0.1 --port 8765
```

Then open <http://127.0.0.1:8765/>.

**Interface development:** run the API as above, then `npm run dev` in `web/`. Vite proxies `/api` to port 8765.

**Team photos:** drop `.jpg`, `.png`, `.webp` or `.heic` files into `media/` and refresh the **Team** tab for a slideshow. Name a file after a person (`Amr.jpg`) to link it to their name. Photos are git-ignored.

## 🎬 60-second walkthrough

1. **Gallery**: three experiments, each measured on held-out data. Open **01 Titanic**.
2. **Sample**: each experiment starts on a random test-set row. Click **New sample** to see it change.
3. **What If?**: **Pin baseline**, then switch **Sex** or **Ticket class**; baseline and difference sit side by side.
4. **Diamonds, linear**: open **02**, pin a baseline, change **Clarity**. The price difference is that one coefficient.
5. **Diamonds, polynomial**: open **03** and raise **Carat**; x, y and z scale with it and the fitted curve bends upward. Type `9` to see validation.
6. **How it works**: features, preprocessing and held-out metrics.

## 🔬 How the models were extracted

`api/pipelines.py` rebuilds each notebook as a scikit-learn `Pipeline` that accepts raw inputs (`Sex="female"`, `cut="Ideal"`, …):

- the same row cleaning as the notebook (Titanic: median Age, mode Embarked; diamonds: drop the 20 rows with a zero x, y or z)
- `NotebookDummies`, equivalent to `pd.get_dummies(drop_first=True)` with categories fixed at training time
- the same split (`test_size=0.30, random_state=101`) and the same estimators

Models train when the server starts (a few seconds), so there are no stale pickles.

### ✅ Verified against the notebooks

```powershell
.venv\Scripts\python -m api.verify_notebooks
```

This replays each notebook's code and requires identical predictions on every held-out row. It also parses the outputs saved in the `.ipynb` files (prediction tables, classification report, MSE, R², MAE, intercept). All 20 checks pass with the pinned versions.

## 📝 Good to know

- **Input ranges** match the data (e.g. carat 0.2–5.01, Titanic age 0.42–80); the API validates every field.
- **Polynomial notebook label**: the notebook prints `MSE: 401.64`, but it is computed with `mean_absolute_error`. The app labels it as MAE.
- **Linear prices can be negative** for very small stones, exactly as in the notebook's own predictions.
- **Fitted curves** sweep one input over the central 99% of training values; for carat, x, y and z scale by the cube root of the carat ratio so every point is a plausible stone.
- The Titanic model keeps the default `LogisticRegression()` (stops at 100 iterations with a convergence warning, as in the notebook) so results match.

## 📁 Project layout

```
api/pipelines.py         pipelines + experiment metadata
api/main.py              FastAPI: /api/experiments, /sample, /predict; serves web/dist
api/verify_notebooks.py  notebook-equivalence checks
web/src/                 React + TypeScript interface (Vite)
start-demo.cmd           Windows launcher
brand/                   logo kit: masters, lockups, one-colour, icons, GUIDELINES.md
media/                   team photos (git-ignored)
*.ipynb, *.csv           original notebooks and datasets
```
