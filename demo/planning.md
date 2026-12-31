# Master Build Prompt & Execution Plan — AdaptiveTask.ai

**Date:** 2026-12-31  
**Project:** A History-Aware Adaptive Task Planning Agent for Personalized Scheduling and Distraction-Aware Rescheduling (`PRJ-fall-2026-12485` · Team Swift Lions)

---

## Master Prompt (Ready to Execute)

```text
You are a senior ML systems engineer and full-stack developer. Build the complete research prototype and evaluation suite for "AdaptiveTask.ai" (Team Swift Lions, PRJ-fall-2026-12485) in this repository.

GOAL
Implement, test, evaluate, and document a History-Aware Adaptive Task Planning Agent for Personalized Scheduling and Distraction-Aware Rescheduling.

TECH STACK (strictly stick to approved stack)
- Backend / ML / Optimization: Python 3.10+, Pandas, NumPy, scikit-learn, Google OR-Tools (CP-SAT), Ollama (local LLM), FastAPI, SQLite, Uvicorn, pytest
- Frontend: React (Vite), using the dark/indigo design tokens in Resources_Docs/figma-assets/FIGMA_DESIGN_NOTES.md
- Experiments & Plots: Jupyter Notebook, Matplotlib, SciPy (paired t-test / Wilcoxon)

ARCHITECTURE & MODULES TO BUILD
1. simulator/ — Synthetic User & Task History Generator
   - Generate reproducible multi-seed user profiles (fast/slow pace × morning/night peak × low/high interruption rate).
   - Task record schema: user_id, task_id, category, priority, estimated_min, actual_min, deadline, scheduled_start, actual_start, completed_at, interruption_count, interruption_minutes, hour_of_day, day_of_week.

2. models/ — Feature Engineering, ML Predictors & Cold-Start Blend
   - Features: duration ratio (actual / estimated), per-category slowdown, completion rate by hour, interruption rate by hour, recency-weighted trends.
   - Models (scikit-learn): Gradient Boosting + Quantile Regression for P50 and P80 duration predictions, interruption probability per time window, and productive window scoring.
   - Cold-start blend: estimate = w * personal + (1 - w) * population, where w = n / (n + k).

3. scheduler/ — Baselines & OR-Tools CP-SAT Planner + Rescheduler
   - Baselines: Earliest-Deadline-First (EDF), Priority-Based, and Fixed-Duration Rule-Based planners.
   - Adaptive Planner (OR-Tools CP-SAT): schedules tasks using predicted P80 durations, respecting hard deadlines, priorities, and productive windows.
   - Distraction-Aware Rescheduler: on delay or interruption, freezes completed tasks, updates remaining durations, re-solves only remaining tasks, and returns moved/dropped task diffs.

4. llm/ — Ollama Natural-Language & Explanation Layer
   - Parse natural-language task strings into validated JSON task objects (Pydantic).
   - Generate plain-language 1–2 sentence explanations for schedule changes.
   - Rule: Ollama NEVER makes scheduling decisions; OR-Tools owns all scheduling math.

5. backend/ & frontend/ — Working Prototype
   - FastAPI + SQLite API: POST /tasks, POST /tasks/parse, GET /schedule, POST /checkin (done / delay / interrupted), POST /replan, GET /insights.
   - React UI: 3-column workspace (Sidebar with Cold-Start Blend w, Center Daily Timeline with peak window & one-tap check-in, Right Panel with Personal Pace & Risk + Weekly Insights).

6. experiments/ — Evaluation, Ablations & Charts
   - Compare Adaptive Agent vs. EDF, Priority-Based, and Fixed-Duration baselines across multiple seeds.
   - Run ablations: Full Agent vs. No History, No Interruption Buffer, No Cold-Start Blend.
   - Metrics: Task Completion Rate, Schedule Adherence, Rescheduling Quality (deadlines met, tasks moved/dropped), Duration MAE/RMSE.
   - Run paired statistical tests (Wilcoxon / t-test), generate publication-ready Matplotlib charts, and document honest failure cases.

QUALITY & HONESTY RULES
- Write clean, modular, tested code (pytest for simulator, models, CP-SAT constraints, and API).
- Never fabricate results; all reported metrics and charts must come from real script runs.
- Update data.js in the root Project Hub only after each phase is genuinely implemented and verified.
```
