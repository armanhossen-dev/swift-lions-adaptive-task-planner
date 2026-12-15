# Project Details Summary

- **Title:** A History-Aware Adaptive Task Planning Agent for Personalized Scheduling and Distraction-Aware Rescheduling
- **Team:** Swift Lions (`PRJ-fall-2026-12485`)
- **Stage:** Title Defense (Published in DIU PMS Portal)
- **Type:** Research Based Project
- **Project Site:** [https://www.armanhossen.is-a.dev/adaptive-task-planner](https://www.armanhossen.is-a.dev/adaptive-task-planner)
- **Code Repository:** [https://github.com/armanhossen-dev/swift-lions-adaptive-task-planner](https://github.com/armanhossen-dev/swift-lions-adaptive-task-planner)

## Research Fields
Artificial Intelligence, Machine Learning, Agentic AI, Adaptive Task Planning, Personalized Scheduling, Human-Computer Interaction, Behavioral Modeling, Constraint-Based Optimization

## Tech Stack
Python, FastAPI, SQLite, React, scikit-learn, Google OR-Tools, Ollama, Pandas, Matplotlib, PyTorch, NumPy, Jupyter Notebook

- **Data & Simulation:** Python, Pandas, NumPy
- **ML Prediction:** scikit-learn, PyTorch
- **Scheduling & Rescheduling:** Google OR-Tools
- **LLM Layer:** Ollama (NL task input & schedule-change explanations)
- **Prototype:** FastAPI, SQLite, React
- **Results & Analysis:** Matplotlib, Jupyter Notebook

## Core Idea
- **Problem:** Static schedulers assume fixed pace and uninterrupted plans; real users vary in task duration, peak hours, and distraction rates.
- **Solution:** A **perceive → learn → plan → adapt** agent that models personal history (duration error, productive windows, interruption probability), generates constraint-aware schedules, and dynamically reschedules after disruptions.
- **Cold-Start:** Uses population-level priors initially, shifting to personal history as data accumulates.
- **Evaluation:** Compares against Earliest-Deadline-First (EDF), priority-based, and fixed-duration rule-based baselines on **task completion rate**, **schedule adherence**, and **rescheduling quality**.
