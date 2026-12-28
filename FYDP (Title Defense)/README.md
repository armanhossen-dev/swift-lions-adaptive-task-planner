# A History-Aware Adaptive Task Planning Agent for Personalized Scheduling and Distraction-Aware Rescheduling

![Status](https://img.shields.io/badge/status-title%20defense%20approved-brightgreen)
![Type](https://img.shields.io/badge/type-research%20based%20project-blue)
![Python](https://img.shields.io/badge/python-3.10%2B-3776AB)

**Team:** Swift Lions  
**Project ID:** `PRJ-fall-2026-12485`  
**Stage:** Title Defense — **Approved**  
**Research Fields:** Artificial Intelligence, Machine Learning, Agentic AI, Adaptive Task Planning, Personalized Scheduling, Human-Computer Interaction, Behavioral Modeling, Constraint-Based Optimization  
**Google Site URL:** [https://www.armanhossen.is-a.dev/adaptive-task-planner](https://www.armanhossen.is-a.dev/adaptive-task-planner)  
**Code Repository:** [https://github.com/armanhossen-dev/swift-lions-adaptive-task-planner](https://github.com/armanhossen-dev/swift-lions-adaptive-task-planner)  
**Live Demo / Demo Video:** Not given

### Approved Phase Files (`2 of 2 fulfilled`)
- **Title Approval:** `Proposal_Approval_Form`
- **Title Defense Evaluation Report:** Submitted (linked)
- **Title Defense Presentation Slide:** Submitted (linked)

---

## Overview

Most productivity and scheduling tools plan around fixed deadlines, priorities, and user-estimated durations. They assume every person works at the same pace and that schedules stay valid once created. In practice, individuals differ in how long tasks really take, when they work best, and how often they are interrupted, so static plans quickly become unrealistic.

This research proposes a **history-aware adaptive task planning agent** that learns from an individual's past task completion records, delays, user-reported interruptions, and rescheduling events. The agent follows a **perceive, learn, plan, adapt** cycle:

1. **Models personal patterns** such as actual-versus-estimated duration, productive time windows, and interruption likelihood.
2. **Generates a personalized schedule** that respects task constraints.
3. **Dynamically reschedules** the remaining tasks when delays or interruptions occur.

To handle the **cold-start problem**, the system begins with population-level priors and gradually shifts toward personal history as data accumulates. A lightweight open-source LLM (via Ollama) supports natural-language task input and plain-language explanations of schedule changes, while machine-learning models handle prediction and a constraint-based planner handles scheduling.

## Research Question

> How much can explicit, per-user behavioral history improve scheduling quality and recovery from interruptions, and what are the limits of this approach?

## Research Objectives

1. Develop a history-aware adaptive task planning framework that learns from individual task completion, delay, and interruption records.
2. Model personal work patterns, including duration estimation error, productive time windows, and interruption probability.
3. Design a personalized scheduling mechanism that uses learned patterns together with deadline and priority constraints.
4. Implement distraction-aware dynamic rescheduling that recalculates the remaining schedule when delays or interruptions occur.
5. Address the cold-start problem using population-level priors that adapt to personal history over time.
6. Evaluate the approach against static, priority-based, and rule-based baselines using task completion rate, schedule adherence, and rescheduling quality.
7. Analyze the effectiveness and limitations of behavior-based personalization.

## Motivation

Traditional productivity applications rely on manually configured schedules, fixed priorities, and predefined reminders. However, people differ in working pace, task estimation accuracy, peak productivity hours, and susceptibility to interruptions. A schedule that works well for one person may fail for another, and unexpected delays or distractions can make even a well-designed plan unrealistic within hours.

Commercial smart schedulers mainly optimize around deadlines and priorities, with limited transparent modeling of how an individual actually performs and recovers from disruption. This research targets that gap, especially for **students and independent workers** who manage multiple deadlines with little external structure, while keeping data collection **consent-based and non-invasive**.

## Methodology

| Stage | Description |
|---|---|
| 1. Task Input | Collect tasks, deadlines, priorities, and estimated durations |
| 2. History Collection | Record task completion, delays, interruptions, and rescheduling events |
| 3. Pattern Analysis | Analyze individual task performance and historical behavior |
| 4. Adaptive Planning | Generate personalized schedules from historical performance and task constraints |
| 5. Dynamic Rescheduling | Recalculate remaining schedules when delays or interruptions occur |
| 6. Performance Evaluation | Compare the framework with conventional scheduling approaches |

## Evaluation Plan

**Baselines**
- Static scheduling (earliest-deadline-first)
- Priority-based scheduling
- Rule-based fixed-duration scheduling

**Metrics**
- **Task completion rate:** tasks completed on time / total tasks
- **Schedule adherence:** share of scheduled time slots in which the planned task was actually performed
- **Rescheduling quality:** deadlines still met after an interruption, and the number of tasks moved or dropped

**Experiments**
- Simulated user profiles with controlled interruption scenarios
- If feasible, a small consent-based voluntary user study

## Tech Stack

| Area | Tools |
|---|---|
| Language | Python |
| ML and data | scikit-learn, PyTorch, Pandas, NumPy |
| Scheduling | Google OR-Tools |
| LLM | Ollama (lightweight open-source LLM) |
| Backend | FastAPI |
| Database | SQLite |
| Frontend | React |
| Experiments and plots | Jupyter Notebook, Matplotlib |

## Expected Outcomes

- A prototype history-aware adaptive AI planning agent
- A personalized task scheduling mechanism
- A distraction-aware rescheduling mechanism
- An experimental dataset of task histories and interruption scenarios
- Comparative evaluation against baseline scheduling approaches
- Research findings on the effectiveness and limitations of historical behavior-based personalization

## Scope and Ethics

- Focus on personal productivity and student-oriented task management
- Uses user-provided task information and consent-based interaction records
- No specialized hardware, continuous screen monitoring, or invasive behavioral tracking

## Roadmap

- [x] Project proposal and title defense preparation
- [ ] Literature review and research gap analysis
- [ ] User simulator and synthetic dataset generation
- [ ] Baseline schedulers (EDF, priority-based, rule-based)
- [ ] Duration and interruption prediction models
- [ ] OR-Tools personalized scheduler
- [ ] Distraction-aware rescheduling
- [ ] FastAPI backend and React prototype
- [ ] LLM layer for task input and explanations
- [ ] Evaluation, statistical analysis, and thesis writing

## Getting Started

> The prototype is under development. Setup instructions will be added as the implementation progresses.

```bash
git clone https://github.com/<your-username>/<your-repo-name>.git
cd <your-repo-name>
```

## Future Applications

- Personal productivity applications
- Student study planning systems
- Freelancer task management
- Professional workflow planning
- Team productivity platforms

## Team

**Swift Lions**

## License

To be decided (for example, MIT).
