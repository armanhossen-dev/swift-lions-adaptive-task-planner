# FYDP Analysis — AdaptiveTask.ai (`Swift Lions`)

> **Title:** *A History-Aware Adaptive Task Planning Agent for Personalized Scheduling and Distraction-Aware Rescheduling*  
> **Student:** Md. Arman Hossen Ripon (`241-15-883`, Batch `CSE 66`, Fall 2026)  
> **Institution:** Daffodil International University — Dept. of CSE (`CSE499`, FYDP Title Defense)  
> **Supervisor:** Ms. Shayla Sharmin (Asst. Professor) · **Co-Supervisor:** Mr. Md Assaduzzaman (Asst. Professor)

---

## 1. File Audit (What Is Inside This Folder)

![PMS Resources](pms-resources.jpg)

| File | Status | Notes |
|---|---|---|
| `AdaptiveTask.ai Title Defense (241-15-883).pptx` | Unique (13 slides) | Clean defense deck. Add concrete dates on Slide 11 (*Timeline*) once approved. |
| `Proposal_Approval_Form_Swift_Lions.pdf` / `.docx` | Unique (4 pages) | Official approval form (Date `14-12-2026`). Signature & Sec IV blank until signed. |
| `Title_Phase_Evaluation_Report_Swift_Lions.docx` | Unique (6 pages) | Full report (CO1–CO3, 10 references). Fill Submission Date before print. |
| `Proposal_Approval_Form_Swift_Lions copy.pdf` | Duplicate | Safe to delete after confirming same as `.pdf`. |
| `Title_Phase_Evaluation_Report_Swift_Lions copy.docx` | Duplicate | Near-identical copy (80 bytes diff). Keep only the final edited version. |

---

## 2. Project Summary (English)

**Problem:** Static planners assume user time estimates are accurate and plans stay valid all day. In reality, people underestimate tasks (*planning fallacy*) and interruptions break schedules within hours—forcing constant manual re-planning.

**Solution:** A **6-stage closed-loop agent** (`Perceive → Learn → Plan → Adapt`):
1. **Task Input** (deadline, priority, user estimate, or natural language via `Ollama`).
2. **History Collection** (actual vs. estimated duration, delays, user-reported interruptions).
3. **Pattern Modeling** (`scikit-learn` Gradient Boosting + Quantile Regression for safe duration ranges & peak hours).
4. **Cold-Start Blending:** `estimate = w × personal + (1 − w) × population` (`w` grows with task history).
5. **Adaptive Scheduling:** `Google OR-Tools (CP-SAT)` builds conflict-free schedules with safety buffers.
6. **Distraction-Aware Rescheduling:** Re-solves **only remaining tasks** after a disruption + plain-language explanation via `Ollama`.

**Stack:** `Python`, `Pandas`, `scikit-learn`, `Google OR-Tools`, `Ollama`, `FastAPI`, `SQLite`, `React`, `Jupyter`, `Matplotlib`.

---

## 3. বাংলা সারাংশ (Bangla Summary)

- **প্রজেক্টটি কী:** এটি একটি **হিস্ট্রি-অ্যাওয়ার অ্যাডাপটিভ টাস্ক প্ল্যানিং এজেন্ট**। সাধারণ টু-ডু বা ক্যালেন্ডার অ্যাপ ধরে নেয় ইউজারের দেওয়া সময় সঠিক এবং কোনো ঝামেলা হবে না। কিন্তু বাস্তবে মানুষ কাজের সময় কম ধরে (*planning fallacy*) এবং মাঝপথে বিরতি/ডিস্ট্রাকশন (*interruptions*) এলেই পুরো রুটিন ভেঙে যায়।
- **কীভাবে কাজ করবে:** ইউজারের আগের কাজের রেকর্ড (কত সময় ধরেছিল বনাম কত সময় লেগেছে, কখন সবচেয়ে ফোকাস থাকে, কখন বেশি ডিস্ট্রাকশন হয়) থেকে **ML মডেল** (`Gradient Boosting` + `Quantile Regression`) শিখবে। এরপর **OR-Tools (CP-SAT)** একটি বাস্তবসম্মত রুটিন বানাবে। কোনো কাজ দেরি হলে বা ডিস্ট্রাকশন হলে **শুধু বাকি কাজগুলো** নতুন করে সাজিয়ে দেবে এবং **Ollama** সহজ ভাষায় ব্যাখ্যা করবে কেন রুটিন বদলানো হলো।
- **নতুন ইউজার (Cold Start):** শুরুতে ব্যক্তিগত ডেটা না থাকায় পপুলেশন গড় (`population prior`) ব্যবহার করবে; ধীরে ধীরে ইউজারের ডেটা বাড়লে পার্সোনাল মডেলের ওজন (`w`) বাড়বে।
- **প্রাইভেসি:** কোনো স্ক্রিন মনিটরিং বা গোপন ট্র্যাকিং নেই—সম্পূর্ণ কনসেন্ট-ভিত্তিক ও নন-ইনভেসিভ।

---

## 4. How to Make It Real Research (Not Just an App)

| Element | What to Execute |
|---|---|
| **Dataset** | Synthetic user profiles (fast/slow pace × morning/evening peak × low/high interruption) for repeatable runs + optional small voluntary pilot (≤25 students, consent-based). |
| **Baselines** | (1) Earliest-Deadline-First (`EDF`), (2) Priority-based, (3) Rule-based fixed-duration. |
| **Ablation Studies** | Full Agent vs. *No History*, vs. *No Interruption Buffer*, vs. *No Cold-Start Blend*. |
| **Metrics** | **Task Completion Rate** (on-time ÷ total), **Schedule Adherence**, **Rescheduling Quality** (deadlines kept / tasks dropped), **MAE / RMSE** of duration error. |
| **Validation** | Paired statistical test (`Wilcoxon` / `t-test`) across multiple random seeds + honest section on **where personalization fails**. |

---

## 5. How Users Will Use It (Daily Flow)

1. **Add Tasks** (form or plain text: *"Finish OS assignment by Friday"*).
2. **Get Realistic Plan** (auto-slotted into peak hours with learned safety buffer).
3. **One-Tap Check-in** (`Done`, `+20m Delay`, or `Interrupted`).
4. **Instant Replan** (remaining day updates in `<1s` with 1-line explanation of what shifted).
5. **Weekly Insight** (*"You underestimate coding tasks by +35% after 8 PM."*).

---

## 6. How It Scales Later (Architecture)

1. **Phase 1 (FYDP Prototype):** Single-user `FastAPI + SQLite + React + Ollama`.
2. **Phase 2 (SaaS Beta):** Multi-tenant `PostgreSQL`, background retraining jobs per user, Google/Outlook Calendar two-way sync.
3. **Phase 3 (Growth):** Anonymous cohort priors (CS students, freelancers, devs), Redis caching for fast `CP-SAT` solves, Docker/Kubernetes autoscaling on AWS.

---

## 7. Why AI Alone Won't Easily Recreate This (Moat)

> **Honest truth:** Anyone can prompt an AI to copy the *UI* in 10 minutes. What AI **cannot** copy easily:

1. **Proprietary Behavioral Data:** Real longitudinal `estimated vs. actual` task logs and interruption recovery curves—impossible to scrape or synthesize accurately.
2. **Deterministic Math + ML Hybrid:** LLMs hallucinate schedules and violate hard deadlines. Combining `scikit-learn` quantile bounds + `Google OR-Tools CP-SAT` guarantees **zero-conflict, mathematically valid** plans.
3. **Compounding Personalization:** Switching cost rises every week—after 30–60 days, the planner knows *your* exact working pace better than any fresh AI prompt.
4. **Cold-Start Network Effect:** Every new anonymized user sharpens the population prior for incoming users in the same role.

---

## 8. Business Potential (Monetization)

| Tier | Target | Revenue Model |
|---|---|---|
| **Free** | Students / Solo users | Local/SQLite mode, core adaptive planner & manual check-ins. |
| **Pro ($5–9/mo)** | Freelancers / Devs | Cloud sync, Calendar/Notion/Linear integrations, deep analytics, unlimited replans. |
| **B2B2C / Campus** | Universities / EdTech | Bulk student licenses for exam/semester planning & burnout reduction. |
| **API / SDK** | Productivity apps | Rescheduling-as-a-Service endpoint (`POST /replan`). |
