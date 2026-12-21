<div align="center">

<img src="brand/sign/kalamdata-sign.svg" alt="Kalam Data (كلام داتا): a hanging café sign lit in old LED bulbs, with a glass of tea on top" width="680">

# كلام داتا · Kalam Data

### مش كلام فاضي… ده كلام داتا
**Not idle talk. Data talk.**

Eight classic machine learning models, served like tea at an Egyptian café.<br>
Pull up a chair, change one input, and watch the prediction move.

![Python](https://img.shields.io/badge/Python-3.11+-0E1B20?logo=python&logoColor=FFE6A8)
![scikit-learn](https://img.shields.io/badge/scikit--learn-1.9-0E1B20?logo=scikitlearn&logoColor=F2A65A)
![FastAPI](https://img.shields.io/badge/FastAPI-0E1B20?logo=fastapi&logoColor=8CC9A1)
![React](https://img.shields.io/badge/React-TypeScript-0E1B20?logo=react&logoColor=8CC9A1)
![Vite](https://img.shields.io/badge/Vite-0E1B20?logo=vite&logoColor=FFE6A8)
![Offline](https://img.shields.io/badge/runs-fully%20offline-A8481A)
![Arabic first](https://img.shields.io/badge/%D8%B9%D8%B1%D8%A8%D9%8A-first-C9A15A)

</div>

---

## ☕ What is it?

**Kalam Data** wraps six Jupyter notebooks (eight models) in a split-screen web app, in Egyptian Arabic first, with English one click away. Each experiment opens on a random **held-out** sample, so every number you see is honest.

<table>
<tr>
<td width="50%"><img src="brand/readme/home.png" alt="Home: the hanging Kalam Data sign over the live diamond-price probe"></td>
<td width="50%"><img src="brand/readme/model.png" alt="A model page: inputs on one side, the live prediction and its probability curve on the other"></td>
</tr>
<tr>
<td align="center"><sub>The sign sways, the tea sloshes, the bulbs chase.</sub></td>
<td align="center"><sub>Every input and the live answer on one screen.</sub></td>
</tr>
</table>

- 🎯 **Live prediction**: a large result that updates as you edit any input
- 🔀 **What If?**: pin a baseline, change one feature, and see the exact difference
- 📈 **Model-specific charts**: probability curves for the depression classifiers, fitted lines and actual-vs-predicted for diamonds
- 🧠 **How it works**: the real features, preprocessing steps and measured metrics
- ✅ **Input validation**: ranges come from the data, with a clear message per field
- 🪧 **A sign with physics**: the board is a damped pendulum in the wind, the tea surface stays level and lags behind, and the LED letters boot with an old-power flicker. Reduced motion stills it all.
- 📴 **Offline**: after first setup, fonts and scripts are bundled, no internet needed

## 🧪 The experiments

| # | Notebook | Dataset → target | Model | Held-out result |
|---|----------|------------------|-------|-----------------|
| 01 | `onelinreg.ipynb` | `diamonds.csv` → `price` | Simple linear regression (carat only) | **R² 0.84**, MAE $706 |
| 02 | `mullinreg.ipynb` | `diamonds.csv` → `price` | Multiple linear regression | **R² 0.92**, MSE 1,239,243 |
| 03 | `polylinreg.ipynb` | `diamonds.csv` → `price` | Degree-2 polynomial regression | **R² 0.97**, MAE $402 |
| 04 | `logreg.ipynb` | `Student_Depression_Dataset.csv` → `Depression` | Logistic regression | **97.1%** accuracy (1,340 students) |
| 05 | `dt_knn_nb.ipynb` | `Student_Depression_Dataset.csv` → `Depression` | Decision tree (entropy, depth 3) | **88.7%** accuracy (1,340 students) |
| 06 | `dt_knn_nb.ipynb` | `Student_Depression_Dataset.csv` → `Depression` | K-nearest neighbours (k = 5) | **94.6%** accuracy (1,340 students) |
| 07 | `dt_knn_nb.ipynb` | `Student_Depression_Dataset.csv` → `Depression` | Gaussian naive Bayes | **97.0%** accuracy (1,340 students) |
| 08 | `SVM_Classifiction.ipynb` | `Student_Depression_Dataset.csv` → `Depression` | Support vector machine (RBF) | **98.8%** accuracy (893 students) |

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

**Easiest (Windows):** double-click `start-demo.cmd`. On first run it creates `.venv`, installs `requirements.txt`, builds `web/dist` if missing, starts the server, and opens the app when the models are ready (about 20 seconds). Keep its window open; close it or press Ctrl+C to stop.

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

1. **Gallery**: eight experiments, each measured on held-out data. Open **01**: one straight line from carat to price.
2. **Diamonds, linear**: open **02**, pin a baseline, change **Clarity**. The price difference is that one coefficient.
3. **Diamonds, polynomial**: open **03** and raise **Carat**; x, y and z scale with it and the fitted curve bends upward. Type `9` to see validation.
4. **Depression, logistic**: open **04**. Each experiment starts on a random test-set row; click **New sample** to see it change.
5. **What If?**: **Pin baseline**, then switch **Health condition** from *Normal* to *Critical*; baseline and difference sit side by side.
6. **Compare models**: try the same student in **05–08**: the tree's curve moves in steps, KNN's in jumps of 20 points, the SVM's smoothly.
7. **How it works**: features, preprocessing, held-out metrics, and the SVM notebook's leakage test.

## 🔬 How the models were extracted

`api/pipelines.py` rebuilds each notebook as a scikit-learn `Pipeline` that accepts raw inputs (`Sex="female"`, `cut="Ideal"`, …):

- the same row cleaning as the notebook (diamonds: drop the 20 rows with a zero x, y or z; simple regression: also drop price outliers by the 1.5 × IQR rule)
- `NotebookDummies`, equivalent to `pd.get_dummies(drop_first=True)` with categories fixed at training time
- `ScaleColumns`, the notebooks' in-place `StandardScaler` on the integer columns only (CGPA stays unscaled, as in the notebooks); the SVM uses the notebook's own `ColumnTransformer`
- the same split (`test_size=0.30, random_state=101`, stratified where the notebook stratifies; 80/20 with `random_state=42` for the SVM) and the same estimators

Models train when the server starts (a few seconds), so there are no stale pickles.

### ✅ Verified against the notebooks

```powershell
.venv\Scripts\python -m api.verify_notebooks
```

This replays each notebook's code and requires identical predictions on every held-out row. It also parses the outputs saved in the `.ipynb` files (prediction tables, classification reports, confusion matrices, accuracy, MSE, R², MAE, RMSE, intercept, the chosen k). All 53 checks pass with the pinned versions.

## 📝 Good to know

- **Input ranges** match the data (e.g. carat 0.2–5.01, student age 17–28, CGPA 2.25–4.00); the API validates every field.
- **Polynomial notebook label**: the notebook prints `MSE: 401.64`, but it is computed with `mean_absolute_error`. The app labels it as MAE.
- **Linear prices can be negative** for very small stones, exactly as in the notebook's own predictions.
- **Fitted curves** sweep one input over the central 99% of training values; for carat, x, y and z scale by the cube root of the carat ratio so every point is a plausible stone.
- **Health condition dominates the depression data**: every *Critical* student is depressed and every *Good* one is not. The SVM notebook retrains without it and accuracy drops to 74.6% (recall 18%); the app shows this under **How it works**.
- **KNN's k** is picked by test accuracy, as in the notebook, so its test score is slightly optimistic.
- **SVM probabilities** come from `SVC(probability=True)` (Platt scaling). The fitted SVM, and so every predicted class, is identical to the notebook's `SVC()`; near the boundary the shown percentage can sit slightly on the other side of 50%.

## 📁 Project layout

```
api/pipelines.py         pipelines + experiment metadata
api/main.py              FastAPI: /api/experiments, /sample, /predict; serves web/dist
api/verify_notebooks.py  notebook-equivalence checks
web/src/                 React + TypeScript interface (Vite)
start-demo.cmd           Windows launcher
brand/                   the sign (animated SVG + PNG), icons, screenshots, GUIDELINES.md
media/                   team photos (git-ignored)
*.ipynb, *.csv           original notebooks and datasets (diamonds, student depression)
```
