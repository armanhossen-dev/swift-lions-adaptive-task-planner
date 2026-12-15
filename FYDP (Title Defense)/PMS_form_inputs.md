# Project Info

**Title:** A History-Aware Adaptive Task Planning Agent for Personalized Scheduling and Distraction-Aware Rescheduling

**Team:** Swift Lions
**Project ID:** PRJ-fall-2026-12485
**Stage:** Title Defense
**Status:** Published

---

# Project Overview

**TYPE**
Research Based Project

**RESEARCH FIELDS**
Artificial Intelligence, Machine Learning, Agentic AI, Adaptive Task Planning, Personalized Scheduling, Human-Computer Interaction, Behavioral Modeling, Constraint-Based Optimization

**TECHNOLOGIES**
Python, FastAPI, SQLite, React, scikit-learn, Google OR-Tools, Ollama, Pandas, Matplotlib, PyTorch, NumPy, Jupyter Notebook
*(Awaiting supervisor confirmation)*

**GOOGLE SITE**
https://www.armanhossen.is-a.dev/adaptive-task-planner

---

# Description & Goals

**DESCRIPTION**

Most productivity and scheduling tools plan around fixed deadlines, priorities, and user-estimated durations. They assume every person works at the same pace and that schedules stay valid once created. In practice, individuals differ in how long tasks really take, when they work best, and how often they are interrupted, so static plans quickly become unrealistic.

This research proposes a history-aware adaptive task planning agent that learns from an individual's past task completion records, delays, user-reported interruptions, and rescheduling events. The agent follows a perceive, learn, plan, and adapt cycle. It (1) models personal patterns such as actual-versus-estimated duration, productive time windows, and interruption likelihood, (2) generates a personalized schedule that respects task constraints, and (3) dynamically reschedules the remaining tasks when delays or interruptions occur.

To handle the cold-start problem for new users, the system begins with population-level priors and gradually shifts toward personal history as data accumulates. A lightweight open-source LLM (via Ollama) supports natural-language task input and plain-language explanations of schedule changes, while machine-learning models handle prediction and a constraint-based planner handles scheduling.

The system will be evaluated against static (earliest-deadline-first), priority-based, and rule-based fixed-duration baselines. Experiments will use simulated user profiles with controlled interruption scenarios and, if feasible, a small consent-based voluntary user study. The system requires no specialized hardware, screen monitoring, or invasive tracking.

**OBJECTIVE**

1. Develop a history-aware adaptive task planning framework that learns from individual task completion, delay, and interruption records.
2. Model personal work patterns, including duration estimation error, productive time windows, and interruption probability.
3. Design a personalized scheduling mechanism that uses these learned patterns together with deadline and priority constraints.
4. Implement distraction-aware dynamic rescheduling that recalculates the remaining schedule when delays or interruptions occur.
5. Address the cold-start problem using population-level priors that adapt to personal history over time.
6. Evaluate the approach against static, priority-based, and rule-based baselines using task completion rate, schedule adherence, and rescheduling quality.
7. Analyze the effectiveness and limitations of behavior-based personalization.

**MOTIVATION**

Traditional productivity applications rely on manually configured schedules, fixed priorities, and predefined reminders. However, people differ in working pace, task estimation accuracy, peak productivity hours, and susceptibility to interruptions. A schedule that works well for one person may fail for another, and unexpected delays or distractions can make even a well-designed plan unrealistic within hours.

Commercial smart schedulers mainly optimize around deadlines and priorities, with limited transparent modeling of how an individual actually performs and recovers from disruption. This leaves a research gap: how much can explicit, per-user behavioral history improve scheduling quality and recovery from interruptions, and what are the limits of this approach?

This is especially relevant for students and independent workers, who manage multiple deadlines with little external structure. By learning from past behavior and adapting in real time, the proposed agent aims to produce more realistic schedules, reduce missed deadlines, and support recovery from disruptions, while keeping data collection consent-based and non-invasive.
