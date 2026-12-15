# A History-Aware Adaptive Task Planning Agent for Personalized Scheduling and Distraction-Aware Rescheduling

> **Team:** Swift Lions | **Project ID:** `PRJ-fall-2026-12485` | **Stage:** Title Defense  
> **Project Site:** [https://swift-lions-adaptive-task-planner.vercel.app/](https://swift-lions-adaptive-task-planner.vercel.app/)  
> **Project Overview (Portfolio):** [https://www.armanhossen.is-a.dev/adaptive-task-planner](https://www.armanhossen.is-a.dev/adaptive-task-planner)

## Overview
![System Workflow](Resources_Docs/system-workflow.jpg)

Most productivity and scheduling tools plan around fixed deadlines, priorities, and user-estimated durations, assuming everyone works at the same pace and schedules stay valid once created. This research proposes a **history-aware adaptive task planning agent** that follows a **perceive → learn → plan → adapt** cycle:

1. **Models personal patterns:** actual-vs-estimated duration, productive time windows, and interruption probability.
2. **Generates personalized schedules:** respects deadlines, priorities, and learned work patterns.
3. **Dynamically reschedules:** recalculates remaining tasks when delays or interruptions occur.
4. **Handles cold-start:** begins with population-level priors and adapts to personal history over time.

## Research Roadmap
![Research Roadmap](Resources_Docs/research-roadmap.png)

## Tech Stack
- **Data & Simulation:** Python, Pandas, NumPy
- **Machine Learning:** scikit-learn, PyTorch
- **Scheduling & Optimization:** Google OR-Tools
- **LLM Layer:** Ollama (natural-language task input & schedule-change explanations)
- **Prototype:** FastAPI, SQLite, React
- **Evaluation & Visualization:** Matplotlib, Jupyter Notebook

## Evaluation & Baselines
- **Baselines:** Earliest-Deadline-First (EDF), priority-based, and fixed-duration rule-based planners.
- **Metrics:**
  - **Task completion rate:** `completed tasks on time ÷ total tasks`
  - **Schedule adherence:** share of scheduled time slots where the planned task was actually performed
  - **Rescheduling quality:** deadlines still met after an interruption and tasks moved/dropped vs. baselines

## Project Documentation
- [PMS Submission Record](project-details/PMS_form_inputs.md)
- [Project Details Summary](project-details/summary.md)
