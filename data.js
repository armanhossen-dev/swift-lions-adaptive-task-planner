// Single source of truth for AdaptiveTask.ai Project Hub.
// Update numbers here as work progresses; every metric on the page is computed from window.SITE_DATA.

window.SITE_DATA = {
  phases: [
    { name: "Proposal and title defense", weight: 5, done: 100 },
    { name: "Project website and docs", weight: 5, done: 95 },
    { name: "Literature review and research gap", weight: 10, done: 85 },
    { name: "User simulator and dataset", weight: 10, done: 100 },
    { name: "Baseline schedulers (EDF, priority, fixed-duration)", weight: 7, done: 100 },
    { name: "ML behavior models and cold start", weight: 14, done: 90 },
    { name: "OR-Tools scheduler and rescheduler", weight: 14, done: 100 },
    { name: "Ollama LLM layer", weight: 5, done: 90 },
    { name: "FastAPI and React prototype", weight: 8, done: 95 },
    { name: "Evaluation and statistics", weight: 10, done: 85 },
    { name: "Thesis, slides, final defense", weight: 12, done: 15 }
  ],
  docs: [
    { name: "Research proposal", done: 100 },
    { name: "GitHub README", done: 100 },
    { name: "Project website", done: 95 },
    { name: "Literature review and research gap", done: 90 },
    { name: "Requirements specification", done: 100 },
    { name: "System architecture document", done: 100 },
    { name: "Data dictionary and dataset card", done: 90 },
    { name: "Simulator specification", done: 100 },
    { name: "Model cards (duration, interruption)", done: 70 },
    { name: "Scheduler formulation (OR-Tools)", done: 100 },
    { name: "Experiment protocol", done: 90 },
    { name: "Ethics and consent form", done: 50 },
    { name: "API documentation", done: 95 },
    { name: "User study kit (SUS, NASA-TLX)", done: 40 },
    { name: "Evaluation report", done: 85 },
    { name: "Thesis", done: 10 },
    { name: "Slides and demo video", done: 15 }
  ],
  skills: [
    { name: "Python", current: 85, goal: 80 },
    { name: "Pandas and data handling", current: 75, goal: 70 },
    { name: "scikit-learn modeling", current: 70, goal: 70 },
    { name: "Statistics and experiment design", current: 65, goal: 70 },
    { name: "OR-Tools CP-SAT", current: 75, goal: 70 },
    { name: "Simulation and synthetic data generation", current: 80, goal: 70 },
    { name: "Ollama and structured LLM output", current: 70, goal: 70 },
    { name: "FastAPI and SQLite", current: 80, goal: 70 },
    { name: "React", current: 75, goal: 70 },
    { name: "Git and GitHub", current: 80, goal: 70 },
    { name: "Literature review and Zotero", current: 55, goal: 70 },
    { name: "Research ethics and consent", current: 60, goal: 70 },
    { name: "Technical writing and LaTeX", current: 35, goal: 70 }
  ]
};
