# Website Info — AdaptiveTask.ai

- **Live Project Site:** [https://swift-lions-adaptive-task-planner.vercel.app/](https://swift-lions-adaptive-task-planner.vercel.app/)
- **Project Overview (Portfolio):** [https://www.armanhossen.is-a.dev/adaptive-task-planner](https://www.armanhossen.is-a.dev/adaptive-task-planner)
- **Repository:** [https://github.com/armanhossen-dev/swift-lions-adaptive-task-planner](https://github.com/armanhossen-dev/swift-lions-adaptive-task-planner)
- **Team / Project ID:** Swift Lions (`PRJ-fall-2026-12485`)

## Design & Architecture
- **Stack:** Zero-dependency static HTML/CSS/JS (`index.html`, `styles.css`, `script.js`, `data.js`), system font stack only, no `localStorage`, no build step.
- **Theme:** 21st.dev / shadcn-inspired neutral zinc palette (`#09090b`, `#0f0f12`, `#27272a`, `#a1a1aa`, `#ffffff` contrast sections) with `#4f46e5` indigo accent, in-memory Light/Dark toggle, mobile hamburger menu, and `IntersectionObserver` scroll reveal.
- **Single Source of Truth:** `data.js` drives the hero progress ring, weighted 11-phase roadmap, 17-doc filterable tracker, and 14-skill readiness grid.

## Sections (Nav Order)
1. **Hero:** Title, one-line value proposition, computed overall progress ring, `View Plan` & `Track Progress` buttons.
2. **How It Works (`#overview`):** 4-card bento grid (Perceive, Learn, Plan, Adapt).
3. **System Architecture (`#architecture`):** Inline SVG pipeline + cold-start blend formula (`w = n / (n + k)`).
4. **Roadmap (`#roadmap`):** Weighted 11-phase timeline + overall progress bar.
5. **Documentation Tracker (`#docs`):** Filterable (`All` / `Done` / `Pending`) checklist table.
6. **Skills Tracker (`#skills`):** Skill cards with current/target bars, learned checkbox, and average score.
7. **Research (`#research`):** Hypotheses (H1, H2), baselines (EDF, priority, fixed-duration), metrics, and consent-based ethics.
8. **Report Preview (`#preview`):** Illustrative placeholder dashboard mockup (explicitly labeled pre-experiment).
9. **Tech Stack & Footer:** Tech chips + GitHub & Portfolio links.
