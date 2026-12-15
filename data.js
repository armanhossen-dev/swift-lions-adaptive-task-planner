// Single source of truth for AdaptiveTask.ai Project Hub progress.
// Edit percentages here weekly; all rings, bars, badges, and averages auto-update.

window.PROJECT_DATA = {
  phases: [
    { name: "Proposal and title defense", weight: 5, done: 100 },
    { name: "Project website and docs", weight: 5, done: 60 },
    { name: "Literature review and research gap", weight: 10, done: 10 },
    { name: "User simulator and dataset", weight: 10, done: 0 },
    { name: "Baseline schedulers (EDF, priority, fixed-duration)", weight: 7, done: 0 },
    { name: "ML behavior models and cold start", weight: 14, done: 0 },
    { name: "OR-Tools scheduler and rescheduler", weight: 14, done: 0 },
    { name: "Ollama LLM layer", weight: 5, done: 0 },
    { name: "FastAPI and React prototype", weight: 8, done: 0 },
    { name: "Evaluation and statistics", weight: 10, done: 0 },
    { name: "Thesis, slides, final defense", weight: 12, done: 0 }
  ],
  docs: [
    { name: "Research proposal", done: 100 },
    { name: "GitHub README", done: 100 },
    { name: "Project website", done: 60 },
    { name: "Literature review and research gap", done: 10 },
    { name: "Requirements specification", done: 0 },
    { name: "System architecture document", done: 0 },
    { name: "Data dictionary and dataset card", done: 0 },
    { name: "Simulator specification", done: 0 },
    { name: "Model cards (duration, interruption)", done: 0 },
    { name: "Scheduler formulation (OR-Tools)", done: 0 },
    { name: "Experiment protocol", done: 0 },
    { name: "Ethics and consent form", done: 0 },
    { name: "API documentation", done: 0 },
    { name: "User study kit (SUS, NASA-TLX)", done: 0 },
    { name: "Evaluation report", done: 0 },
    { name: "Thesis", done: 0 },
    { name: "Slides and demo video", done: 0 }
  ],
  skills: [
    { name: "HTML, CSS, static deployment", current: 60, target: 80 },
    { name: "Git and GitHub", current: 40, target: 80 },
    { name: "Research writing", current: 50, target: 80 },
    { name: "Python and Pandas", current: 20, target: 80 },
    { name: "scikit-learn modeling", current: 10, target: 75 },
    { name: "Statistics and experiment design", current: 5, target: 70 },
    { name: "OR-Tools CP-SAT", current: 0, target: 70 },
    { name: "Simulation and synthetic data", current: 0, target: 70 },
    { name: "Ollama and structured LLM output", current: 0, target: 65 },
    { name: "FastAPI and SQLite", current: 0, target: 70 },
    { name: "React", current: 0, target: 65 },
    { name: "Literature review and Zotero", current: 10, target: 75 },
    { name: "Ethics and consent", current: 20, target: 70 },
    { name: "Technical writing and LaTeX", current: 10, target: 70 }
  ]
};
