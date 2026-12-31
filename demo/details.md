# Implementation Details — AdaptiveTask.ai (`demo/`)

**Date:** 2026-12-31

## 1. Task Record Schema (`TASK_SCHEMA`)
`user_id`, `task_id`, `category` (`coding|reading|writing|admin|lab`), `priority` (`1|2|3`), `estimated_min`, `actual_min`, `deadline`, `scheduled_start`, `actual_start`, `completed_at`, `interruption_count`, `interruption_minutes`, `hour_of_day`, `day_of_week`.

## 2. Cold-Start & Quantile Models
- `BehaviorModel` trains two `GradientBoostingRegressor(loss="quantile")` models (`alpha=0.50` and `alpha=0.80`).
- Cold-start weight: `w = n / (n + k)` (`k = 10.0`).
- Blended prediction: `estimate = w * personal + (1 - w) * population`.

## 3. FastAPI Endpoints
- `GET /health` — Service health check.
- `POST /tasks` & `POST /tasks/parse` — Create structured task or parse natural language via Ollama/fallback.
- `GET /schedule` — Solve pending tasks with CP-SAT and return ordered daily timeline.
- `POST /checkin` — Record `done`, `delay`, or `interrupted`; triggers `reschedule_remaining` on disruption.
- `POST /replan` — Manual re-solve from `now_min` with explanation.
- `GET /insights` — Return completion rate, cold-start weight `w`, and peak window.

## 4. Running Locally
```bash
# Run tests
demo/.venv/bin/pytest demo/tests -v

# Run evaluation & generate charts
demo/.venv/bin/python demo/experiments/run_evaluation.py

# Start FastAPI backend
demo/.venv/bin/uvicorn backend.main:app --app-dir demo --reload

# Start React frontend
cd demo/frontend && npm install && npm run dev
```
