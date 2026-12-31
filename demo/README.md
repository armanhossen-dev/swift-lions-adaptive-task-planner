# AdaptiveTask.ai — Research Prototype & Evaluation Suite (`demo/`)

**Team:** Swift Lions | **Project ID:** `PRJ-fall-2026-12485` | **Updated:** `2026-12-31`

This folder contains the working research prototype, multi-seed evaluation suite, automated tests, and design/planning documentation for **A History-Aware Adaptive Task Planning Agent for Personalized Scheduling and Distraction-Aware Rescheduling**.

---

## Documentation Index
- [Architecture](architecture.md) — Closed-loop pipeline (`Simulator → Features → ML → CP-SAT → Rescheduler → Ollama`) and module roles
- [Implementation Details](details.md) — `TASK_SCHEMA`, quantile/cold-start math, FastAPI endpoints, and run commands
- [Session Notes & Results](notes.md) — Verified test runs, multi-seed metrics, and honest ablation observations
- [Master Build Plan](planning.md) — Full execution prompt and module specification

---

## Directory Structure

| Folder / File | Purpose |
|---|---|
| `simulator/` | Synthetic user profiles (`fast/normal/slow`, `morning/afternoon/night`, `low/high` interruption) & task execution simulator |
| `models/` | Feature engineering (`duration_ratio`, category slowdown, hourly rates) + `scikit-learn` Quantile (`P50`/`P80`) & cold-start blend `w = n/(n+k)` |
| `scheduler/` | EDF, Priority-Based, and Rule-Based (`+15m`) baselines + `Google OR-Tools CP-SAT` planner & remaining-task rescheduler |
| `llm/` | `Ollama` natural-language task parser & schedule-change explainer (with deterministic fallback) |
| `backend/` | `FastAPI` + `SQLite` REST API (`/tasks`, `/tasks/parse`, `/schedule`, `/checkin`, `/replan`, `/insights`) |
| `frontend/` | `React` + `Vite` 3-column workspace using the dark/indigo Figma design tokens |
| `experiments/` | Multi-seed evaluation script (`run_evaluation.py`), `results.json`, and Matplotlib charts |
| `tests/` | `pytest` unit & FastAPI integration suite (`test_core.py`) |

---

## Verification & Test Results

- **Python Tests (`demo/.venv/bin/pytest demo/tests -v`):** **5 passed in 1.40s**
  - `test_simulator_schema_and_reproducibility`
  - `test_cold_start_weight_and_quantile_order`
  - `test_cp_sat_non_overlap_and_reschedule`
  - `test_llm_fallback_parser_and_explainer`
  - `test_fastapi_endpoints`
- **Frontend Production Build (`cd demo/frontend && npm run build`):** **26 modules transformed, built in 208ms** (`vite v5.4.21`).

---

## Evaluation Results (`n = 18` runs: 6 profiles × 3 seeds)

![Baseline Comparison](experiments/baseline_comparison.png)
![Ablation Study](experiments/ablation_study.png)

- **Adaptive Agent (Full):** `93.92%` completion (`±10.60%`) vs. **EDF** `69.44%`, **Priority-Based** `62.50%`, **Rule-Based (+15m)** `52.08%`.
- **Duration Prediction MAE:** `8.73 min` | **Rescheduling Recovery Rate** (`+25m` interruption): `86.18%`.
- **Paired Tests vs. EDF:** `t = 3.434` (`p = 0.003166`), Wilcoxon `p = 0.009522`.

---

## Quick Start

```bash
# 1. Run automated tests
demo/.venv/bin/pytest demo/tests -v

# 2. Re-run evaluation & regenerate charts
demo/.venv/bin/python demo/experiments/run_evaluation.py

# 3. Start FastAPI backend (http://localhost:8000)
demo/.venv/bin/uvicorn backend.main:app --app-dir demo --reload

# 4. Start React frontend (http://localhost:5173)
cd demo/frontend && npm run dev
```
