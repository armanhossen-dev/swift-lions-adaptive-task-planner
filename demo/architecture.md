# System Architecture — AdaptiveTask.ai (`demo/`)

**Date:** 2026-12-31

```text
[User / Natural Language]
        │
        ▼
[Ollama LLM Parser] ──(Pydantic ParsedTask)──► [SQLite + FastAPI]
                                                      │
[History Simulator / User Logs]                       ▼
        │                                   [BehaviorModel (scikit-learn)]
        ▼                                   - P50 & P80 Gradient Boosting
[Feature Engineering] ────────────────────► - Interruption Prob by Hour
- duration_ratio, category_slowdown         - Productive Window Score
- completion & interruption by hour         - Cold-Start Blend: w = n/(n+k)
                                                      │
                                                      ▼
                                            [Google OR-Tools CP-SAT]
                                            - P80 duration buffers
                                            - Deadlines, priorities, peak hours
                                                      │
                                            ┌─────────┴─────────┐
                                            ▼                   ▼
                                    [Daily Timeline]    [Check-in: Delay/Interrupted]
                                                                │
                                                                ▼
                                                    [Distraction-Aware Rescheduler]
                                                    - Freezes completed tasks
                                                    - Re-solves remaining tasks
                                                    - Ollama explains diff
```

## Module Responsibilities
- `simulator/user_simulator.py` — Multi-seed synthetic user profiles, historical task logs (`TASK_SCHEMA`), and day execution simulator.
- `models/features.py` & `models/predictors.py` — Behavioral feature extraction, quantile duration predictors (`P50`/`P80`), and cold-start blending.
- `scheduler/baselines.py`, `cp_sat_planner.py`, `rescheduler.py` — EDF/Priority/Rule-Based baselines, OR-Tools CP-SAT optimizer, and remaining-task rescheduler.
- `llm/ollama_client.py` — Natural-language task parser and schedule-change explainer (deterministic fallback when Ollama daemon is offline).
- `backend/main.py` & `backend/db.py` — FastAPI REST endpoints backed by SQLite.
- `frontend/` — React + Vite 3-column workspace using the dark/indigo Figma design tokens.
- `experiments/run_evaluation.py` — Multi-seed evaluation, ablations, paired statistical tests, and Matplotlib charts.
