## A History-Aware Adaptive Task Planning Agent for Personalized Scheduling and Distraction-Aware Rescheduling

![System Architecture & Research Framework](Resources_Docs/architecture-framework.jpg)

> **Team:** Swift Lions | **Project ID:** `PRJ-fall-2026-12485` | **Stage:** Title Defense (`CSE499`, Fall 2026)  
> **Student:** Md. Arman Hossen Ripon (`241-15-883`, Batch `CSE 66`, Daffodil International University)  
> **Supervisors:** Ms. Shayla Sharmin (Asst. Professor) · Mr. Md Assaduzzaman (Asst. Professor)  
> **Project Site:** [https://swift-lions-adaptive-task-planner.vercel.app/](https://swift-lions-adaptive-task-planner.vercel.app/)  
> **Project Overview (Portfolio):** [https://www.armanhossen.is-a.dev/adaptive-task-planner](https://www.armanhossen.is-a.dev/adaptive-task-planner)

## Overview
![System Workflow](Resources_Docs/system-workflow.jpg)

Most productivity and scheduling tools plan around fixed deadlines, priorities, and user-estimated durations, assuming everyone works at the same pace and schedules stay valid once created. This research proposes a **history-aware adaptive task planning agent** that follows a **perceive → learn → plan → adapt** cycle:

1. **Models personal patterns:** actual-vs-estimated duration (`Gradient Boosting` + `Quantile Regression`), productive time windows, and interruption probability.
2. **Generates personalized schedules:** `Google OR-Tools (CP-SAT)` respects deadlines, priorities, and learned safety buffers.
3. **Dynamically reschedules:** recalculates only remaining tasks when delays or interruptions occur, with plain-language explanations via `Ollama`.
4. **Handles cold-start:** blends population priors with personal history via `estimate = w × personal + (1 − w) × population` (`w = n / (n + k)`).

## Tech Stack
- **Data & Simulation:** Python, Pandas, NumPy
- **Machine Learning:** scikit-learn, PyTorch
- **Scheduling & Optimization:** Google OR-Tools (CP-SAT)
- **LLM Layer:** Ollama (natural-language task input & schedule-change explanations)
- **Prototype:** FastAPI, SQLite, React
- **Evaluation & Visualization:** Matplotlib, Jupyter Notebook

## Evaluation & Baselines
- **Dataset:** Synthetic user profiles (fast/slow pace × morning/evening peak × low/high interruption) + optional consent-based voluntary pilot (no screen monitoring or invasive tracking).
- **Baselines:** Earliest-Deadline-First (`EDF`), priority-based, and fixed-duration rule-based planners.
- **Ablations:** Full Agent vs. *No History*, *No Interruption Buffer*, and *No Cold-Start Blend*.
- **Metrics:**
  - **Task completion rate:** `completed tasks on time ÷ total tasks`
  - **Schedule adherence:** share of scheduled time slots where the planned task was actually performed
  - **Rescheduling quality:** deadlines still met after an interruption and tasks moved/dropped vs. baselines
  - **Duration error & stats:** `MAE / RMSE` and paired statistical tests (`Wilcoxon` / `t-test`)

## Project Documentation
- [PMS Submission Record](FYDP%20(Title%20Defense)/PMS_form_inputs.md)
- [Project Details Summary](FYDP%20(Title%20Defense)/summary.md)
- [Website Info](webinfo.md)
- [Demo Prototype & Evaluation (`demo/`)](demo/README.md)
- [গবেষণার তুলনা ও ইউনিকনেস (Bangla)](RESEARCH_COMPARISON_BN.md)

## Related Research & Our Uniqueness

AdaptiveTask.ai sits at the intersection of four closely related areas—and bridges the exact gap where each falls short on its own:

1. **Learning-Augmented / Predictive-Reactive Scheduling (Operations Research):** Uses ML duration estimates with MIP/CP-SAT in factories and hospitals, but does not model an individual's *planning fallacy*, personal peak hours, or student study workflows.
2. **Commercial Smart Calendars (`Motion`, `Reclaim.ai`, `Skedpal`):** Auto-schedule around deadlines and calendar gaps, but treat user duration estimates as accurate and offer limited transparent modeling of per-user delay and interruption patterns.
3. **Interruption & Fragmented Work Studies (HCI — Mark et al., Iqbal & Horvitz):** Quantify disruption cost and resumption lag, but do not feed those patterns into an automated constraint-based rescheduler.
4. **LLM-Only Planners:** Prompting an LLM to build schedules directly leads to time overlaps and missed hard deadlines (*schedule hallucinations*).

### What Makes AdaptiveTask.ai Unique
- **Hybrid `ML + CP-SAT + Local LLM` Separation of Concerns:** `scikit-learn` predicts `P50/P80` duration bounds and interruption risk, `Google OR-Tools CP-SAT` guarantees conflict-free math-valid schedules, and `Ollama` handles *only* natural-language parsing and plain-language explanations.
- **Day-One Cold-Start Transition:** Blends population priors with personal history (`estimate = w × personal + (1 − w) × population`, `w = n / (n + k)`), avoiding intrusive onboarding.
- **Remaining-Only Distraction Recovery:** Freezes completed tasks on interruption and re-solves only remaining work, with transparent explanations so users keep control.
- **Verified Prototype Gains (`demo/`):** Achieved **93.92%** task completion vs. **69.44%** (`EDF`), **62.50%** (`Priority`), and **52.08%** (`Rule-Based`), with **86.18%** post-interruption recovery (`p < 0.01`). See [RESEARCH_COMPARISON_BN.md](RESEARCH_COMPARISON_BN.md) for the full Bangla explanation.

## Target Prototype UI Concept
![Initial UI Concept](Resources_Docs/initial-ui-concept.png)
*Illustrative initial UI concept of the planned AdaptiveTask.ai workspace (numbers shown are design placeholders).*

## Daily User Flow
1. **Add Tasks:** Form or plain text (*"Finish OS assignment by Friday"*).
2. **Get Realistic Plan:** Auto-slotted into peak hours with learned safety buffers.
3. **One-Tap Check-in:** `Done`, `+20m Delay`, or `Interrupted`.
4. **Instant Replan:** Remaining day updates with a 1-line explanation of what shifted.
5. **Weekly Insight:** Highlights personal trends (e.g., underestimation by category or time of day).

## Scalability Roadmap
1. **Phase 1 (FYDP Prototype):** Single-user `FastAPI + SQLite + React + Ollama`.
2. **Phase 2 (SaaS Beta):** Multi-tenant `PostgreSQL`, per-user retraining jobs, Google/Outlook Calendar sync.
3. **Phase 3 (Growth):** Anonymous cohort priors, `CP-SAT` caching, and containerized cloud scaling.

## বাংলা সারাংশ (Bangla Summary)
- **প্রজেক্টটি কী:** এটি একটি হিস্ট্রি-অ্যাওয়ার অ্যাডাপটিভ টাস্ক প্ল্যানিং এজেন্ট, যা ব্যক্তির কাজের গতি ও ইন্টারাপশন বুঝে বাস্তবসম্মত রুটিন তৈরি করে।
- **কীভাবে কাজ করবে:** পুরনো কাজের রেকর্ড থেকে `scikit-learn` (`Gradient Boosting` + `Quantile Regression`) সময় ও ফোকাস উইন্ডো শিখবে, `OR-Tools (CP-SAT)` রুটিন বানাবে এবং ডিস্ট্রাকশন হলে শুধু বাকি কাজগুলো নতুন করে সাজিয়ে `Ollama` দিয়ে কারণ ব্যাখ্যা করবে।
- **নতুন ইউজার (Cold Start):** শুরুতে পপুলেশন গড় ব্যবহার করে, ধীরে ধীরে ইউজারের নিজের ডেটার ওজন (`w`) বাড়বে।
- **প্রাইভেসি:** কোনো স্ক্রিন মনিটরিং বা গোপন ট্র্যাকিং নেই—সম্পূর্ণ কনসেন্ট-ভিত্তিক ও নন-ইনভেসিভ।

## Research Gaps & How We Solve Them

| Research Gap (from Title Phase Evaluation) | How This Project Solves It |
|---|---|
| **1. Deterministic Duration Assumption vs. Planning Fallacy:** Classical schedulers assume user-entered durations are accurate, ignoring systematic human underestimation. | Predicts **P50 & P80 duration bounds** using `Gradient Boosting` + `Quantile Regression` so `CP-SAT` plans with personalized safety buffers. |
| **2. Static Planning vs. Interruption Fragmentation:** Knowledge work breaks within hours due to interruptions and resumption lag, yet commercial planners rarely model per-user distraction risk. | Learns **per-window interruption probability** and runs **distraction-aware rescheduling** that freezes finished tasks, re-solves only remaining work, and explains changes via `Ollama`. |
| **3. Cold-Start Problem for New Users:** History-aware models fail on day one when a user has zero task records. | Uses **cold-start blending** (`estimate = w × personal + (1 − w) × population`, `w = n / (n + k)`) to transition smoothly from population priors to personal history. |
| **4. Siloed Literature vs. Integrated Validation:** Scheduling, estimation bias, interruptions, and cold-start priors are studied separately without measuring their combined effect. | Integrates all four into one non-invasive agent and isolates each component's impact via **ablation studies** and **paired statistical tests** (`Wilcoxon` / `t-test`). |

### Making the Research Stronger (Next Steps)
- **Citation-Backed Commercial Audit:** Compare public capabilities of Motion and Reclaim.ai against our explicit behavioral modeling in the full literature review.
- **Concept Drift Handling:** Apply recency weighting (rolling window / exponential decay) so the model adapts when a student's pace shifts during exam weeks vs. normal weeks.
- **Reproducible Open Artifacts:** Release the user simulator, fixed random seeds, dataset schema, and `CP-SAT` formulation for full reproducibility.
- **Honest Failure Analysis:** Report where behavioral personalization fails (e.g., high-variance erratic schedules or `n < 5` sparse logs) alongside positive gains.
