import React, { useEffect, useRef, useState } from "react";
import { I18N } from "./i18n";

const API_URL = `http://${window.location.hostname || "127.0.0.1"}:8000`;

function fmtTime(min) {
  if (min == null) return "--:--";
  const h = Math.floor(min / 60);
  const m = min % 60;
  const ampm = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${ampm}`;
}

function nowMinutes() {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}

function nowSeconds() {
  const d = new Date();
  return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
}

function fmtHMS(totalSec) {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}

function getTaskCountdown(startMin, endMin, curSec) {
  if (endMin == null) return null;
  const startSec = (startMin ?? 0) * 60;
  const endSec = endMin * 60;
  if (curSec < startSec) {
    return { label: `Starts in ${fmtHMS(startSec - curSec)}`, color: "#a5b4fc" };
  }
  if (curSec <= endSec) {
    const left = endSec - curSec;
    return { label: `${fmtHMS(left)} left`, color: left <= 300 ? "var(--warning)" : "var(--success)" };
  }
  return { label: `Overdue ${fmtHMS(curSec - endSec)}`, color: "var(--danger)" };
}

function parseTimeToMin(hhmm) {
  const [h, m] = (hhmm || "23:59").split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

function nowHHMM() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function minToHHMM(min) {
  if (min == null) return "23:59";
  const h = Math.floor(min / 60);
  const m = min % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function minToDurationHHMM(min) {
  const safe = Math.max(1, Math.min(360, Number(min) || 45));
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function parseDurationHHMM(str) {
  const s = String(str || "").trim();
  if (s.includes(":")) {
    const [hStr, mStr] = s.split(":");
    const total = (parseInt(hStr, 10) || 0) * 60 + (parseInt(mStr, 10) || 0);
    return Math.max(1, Math.min(360, total));
  }
  const mins = parseInt(s, 10);
  return Number.isFinite(mins) ? Math.max(1, Math.min(360, mins)) : 45;
}

const PRIORITY_LABELS = { 1: "High", 2: "Medium", 3: "Low" };
const STATUS_LABELS = { done: "Done", moved: "Moved", interrupted: "Interrupted", queued: "In progress" };

const TOP_MODELS = [
  { id: "nemotron-mini", label: "NVIDIA Nemotron Mini 4B", tag: "1st Pick · Agentic", desc: "Tuned for tool-calling, JSON & agentic decisions (~2.7 GB RAM)" },
  { id: "qwen2.5:3b", label: "Qwen 2.5 3B", tag: "Lowest RAM", desc: "Smallest fast model for JSON parsing & notes (~2.0 GB RAM)" },
  { id: "llama3.2:3b", label: "Llama 3.2 3B", tag: "Fast", desc: "Lightweight local parsing & schedule explanations (~2.2 GB RAM)" },
  { id: "phi3.5:3.8b", label: "Phi-3.5 Mini 3.8B", tag: "Compact", desc: "Strong reasoning on standard laptops (~2.5 GB RAM)" },
  { id: "qwen2.5:7b", label: "Qwen 2.5 7B", tag: "High Accuracy", desc: "For 16 GB+ RAM machines needing deeper reasoning (~4.7 GB RAM)" },
];

const EMPTY_PROMPTS = [
  "No tasks added yet — describe one below.",
  "Your schedule is clear. What's first today?",
  "Ready when you are — type a task to begin.",
  "Nothing queued yet. Shape your day below.",
];

function ClockPicker({ label, value, onConfirm, onClose }) {
  const [h24, mInit] = (value || "22:00").split(":").map(Number);
  const [mode, setMode] = useState("hour"); // hour | minute
  const [ampm, setAmpm] = useState((h24 || 0) >= 12 ? "PM" : "AM");
  const [hour12, setHour12] = useState(() => {
    const h = (h24 || 0) % 12;
    return h === 0 ? 12 : h;
  });
  const [minute, setMinute] = useState(() => Math.round((mInit || 0) / 5) * 5 % 60);

  const items = mode === "hour"
    ? [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
    : [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

  const activeVal = mode === "hour" ? hour12 : minute;
  const activeIdx = items.indexOf(activeVal);
  const angleDeg = (activeIdx >= 0 ? activeIdx : 0) * 30;

  function confirmTime() {
    let h = hour12 % 12;
    if (ampm === "PM") h += 12;
    onConfirm(`${String(h).padStart(2, "0")}:${String(minute).padStart(2, "0")}`);
  }

  return (
    <div className="clock-overlay" onClick={onClose}>
      <div className="clock-modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={`Select ${label}`}>
        <div className="mono" style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginBottom: 10 }}>
          SELECT {label.toUpperCase()} TIME
        </div>
        <div className="clock-header">
          <div className="clock-digits">
            <button type="button" className={`clock-seg ${mode === "hour" ? "active" : ""}`} onClick={() => setMode("hour")}>
              {String(hour12).padStart(2, "0")}
            </button>
            <span>:</span>
            <button type="button" className={`clock-seg ${mode === "minute" ? "active" : ""}`} onClick={() => setMode("minute")}>
              {String(minute).padStart(2, "0")}
            </button>
          </div>
          <div className="ampm-col">
            <button type="button" className={`ampm-btn ${ampm === "AM" ? "active" : ""}`} onClick={() => setAmpm("AM")}>AM</button>
            <button type="button" className={`ampm-btn ${ampm === "PM" ? "active" : ""}`} onClick={() => setAmpm("PM")}>PM</button>
          </div>
        </div>

        <div className="clock-dial">
          <div className="clock-hand" style={{ transform: `translate(-50%, -100%) rotate(${angleDeg}deg)` }} />
          <div className="clock-center" />
          {items.map((val, idx) => {
            const rad = ((idx * 30 - 90) * Math.PI) / 180;
            const r = 88;
            const x = 115 + r * Math.cos(rad);
            const y = 115 + r * Math.sin(rad);
            return (
              <button
                key={val}
                type="button"
                className={`clock-num ${val === activeVal ? "active" : ""}`}
                style={{ left: `${x}px`, top: `${y}px` }}
                onClick={() => {
                  if (mode === "hour") {
                    setHour12(val);
                    setMode("minute");
                  } else {
                    setMinute(val);
                  }
                }}
              >
                {mode === "minute" ? String(val).padStart(2, "0") : val}
              </button>
            );
          })}
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button type="button" className="btn btn-primary" onClick={confirmTime}>OK</button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState("plan");
  const [lang, setLang] = useState("en");
  const tr = (k) => I18N[lang]?.[k] ?? I18N.en[k] ?? k;
  const [lightMode, setLightMode] = useState(false);
  const [showLeft, setShowLeft] = useState(true);
  const [showRight, setShowRight] = useState(true);
  const [rightMinimized, setRightMinimized] = useState(false);
  const [tasks, setTasks] = useState([]);
  const [insights, setInsights] = useState({ cold_start_w: 0, completion_rate: null, peak_window: "9:00 AM - 12:00 PM" });
  const [evalData, setEvalData] = useState(null);
  const [nowSec, setNowSec] = useState(nowSeconds);
  const [historyFilter, setHistoryFilter] = useState("all");
  const [interruptReason, setInterruptReason] = useState("social");
  const [replanSummary, setReplanSummary] = useState(null);
  const [pullState, setPullState] = useState({});

  // Bottom AI chat state
  const [nlText, setNlText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [startTime, setStartTime] = useState(nowHHMM);
  const [endTime, setEndTime] = useState(() => minToHHMM(Math.min(23 * 60 + 59, nowMinutes() + 45)));
  const [customStartTime, setCustomStartTime] = useState(false);
  const [customEndTime, setCustomEndTime] = useState(false);
  const [estimatedMin, setEstimatedMin] = useState(45);
  const [durationText, setDurationText] = useState("00:45");
  const [priority, setPriority] = useState(1);
  const [category, setCategory] = useState("coding");
  const [chatReply, setChatReply] = useState("");

  // Settings & Customization state
  const [delayIncrement, setDelayIncrement] = useState(20);
  const [peakWindowLabel, setPeakWindowLabel] = useState("9:00 AM - 12:00 PM");
  const [useP80Buffer, setUseP80Buffer] = useState(false);
  const [coldStartK, setColdStartK] = useState(10);
  const [compactCards, setCompactCards] = useState(false);
  const [ollamaModel, setOllamaModel] = useState("nemotron-mini");
  const [ollamaStatus, setOllamaStatus] = useState({ connected: false, installed_models: [], auto_selected: "nemotron-mini" });
  const [effortMode, setEffortMode] = useState("Balanced");
  const [composerMode, setComposerMode] = useState("plan");
  const [showModelMenu, setShowModelMenu] = useState(false);
  const composerRef = useRef(null);
  const [emptyPrompt] = useState(() => EMPTY_PROMPTS[Math.floor(Math.random() * EMPTY_PROMPTS.length)]);

  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState(null);
  const [banner, setBanner] = useState("");

  // Calendar state
  const [calMonth, setCalMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const [selectedDay, setSelectedDay] = useState(() => new Date().getDate());

  // Google Clock radial picker target: { label, value, onChange }
  const [clockTarget, setClockTarget] = useState(null);
  const [calAddDay, setCalAddDay] = useState(null);

  async function refresh(overrideStartMin = null, overrideEndMin = null, overrideBuffer = null) {
    try {
      const startMin = overrideStartMin ?? Math.max(nowMinutes(), parseTimeToMin(startTime));
      const endMin = overrideEndMin ?? 23 * 60 + 59;
      const buf = overrideBuffer ?? useP80Buffer;
      const [schedRes, insRes, evalRes, modRes] = await Promise.all([
        fetch(`${API_URL}/schedule?day_start_min=${startMin}&day_end_min=${endMin}&use_p80_buffer=${buf}`),
        fetch(`${API_URL}/insights`),
        fetch(`${API_URL}/evaluation`),
        fetch(`${API_URL}/models/status`),
      ]);
      const sched = await schedRes.json();
      const ins = await insRes.json();
      const ev = await evalRes.json();
      const mod = await modRes.json();
      setTasks(sched.scheduled || []);
      setInsights(ins);
      setOllamaStatus(mod);
      if (mod.connected && mod.auto_selected) {
        setOllamaModel(mod.auto_selected);
      }
      if (ev.available) setEvalData(ev);
      if (sched.dropped && sched.dropped.length > 0) {
        setBanner(`${sched.dropped.length} task(s) could not fit before ${fmtTime(endMin)}. Extend end time or edit durations.`);
      }
    } catch {
      setBanner("Backend offline — start FastAPI on port 8000 to run live scheduling.");
    }
  }

  useEffect(() => {
    document.body.classList.toggle("theme-light", lightMode);
  }, [lightMode]);

  useEffect(() => {
    const id = setInterval(() => setNowSec(nowSeconds()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === "s") {
        e.preventDefault();
        setShowLeft((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!showModelMenu) return;
    const onOutside = (e) => {
      if (composerRef.current && !composerRef.current.contains(e.target)) {
        setShowModelMenu(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [showModelMenu]);

  useEffect(() => {
    refresh();
  }, [startTime, endTime]);

  async function handleChatSubmit(e) {
    if (e) e.preventDefault();
    const textToSubmit = nlText.trim();
    if (isSubmitting || !textToSubmit) return;
    setIsSubmitting(true);
    setNlText("");
    setChatReply(`Analyzing "${textToSubmit}" with ${ollamaModel}...`);
    try {
      const durMin = parseDurationHHMM(durationText);
      const liveStartMin = customStartTime ? parseTimeToMin(startTime) : nowMinutes();
      const rawEndMin = parseTimeToMin(endTime);
      const liveEndMin = customEndTime && rawEndMin > liveStartMin
        ? rawEndMin
        : Math.min(23 * 60 + 59, liveStartMin + durMin);

      const payload = {
        text: textToSubmit,
        model: ollamaModel,
        start_time_min: liveStartMin,
        ...(showOptions
          ? {
              category,
              priority: Number(priority),
              estimated_min: durMin,
              end_time_min: liveEndMin,
            }
          : customEndTime
          ? { end_time_min: liveEndMin }
          : {}),
      };

      const res = await fetch(`${API_URL}/tasks/parse`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      setCustomStartTime(false);
      setCustomEndTime(false);
      const nextNow = nowMinutes();
      setStartTime(minToHHMM(nextNow));
      setEndTime(minToHHMM(Math.min(23 * 60 + 59, nextNow + durMin)));
      setChatReply("");
      setActiveTab("plan");
      await refresh(liveStartMin, 23 * 60 + 59);
    } catch {
      setNlText(textToSubmit);
      setChatReply("Failed to reach backend — check FastAPI on port 8000.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleCheckin(taskId, action) {
    const res = await fetch(`${API_URL}/checkin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        task_id: taskId,
        action,
        delay_min: Number(delayIncrement),
        interruption_category: action === "interrupted" ? interruptReason : undefined,
        now_min: nowMinutes(),
        day_end_min: parseTimeToMin(endTime),
      }),
    });
    const data = await res.json();
    if (data.rescheduled) {
      setReplanSummary({
        moved: (data.moved_tasks || []).length,
        dropped: (data.dropped_tasks || []).length,
        text: data.explanation || "Remaining tasks dynamically rescheduled.",
      });
    } else if (data.explanation) {
      setBanner(data.explanation);
    }
    await refresh();
  }

  function startEdit(t) {
    setEditingId(t.task_id);
    setEditDraft({
      title: t.title,
      fromTime: minToHHMM(t.earliest_start_min ?? t.start_min),
      toTime: minToHHMM(t.deadline_min),
      estimatedMin: t.estimated_min,
      priority: t.priority,
      category: t.category,
    });
  }

  async function saveEdit(taskId) {
    if (!editDraft || !editDraft.title.trim()) return;
    await fetch(`${API_URL}/tasks/${taskId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: editDraft.title.trim(),
        earliest_start_min: parseTimeToMin(editDraft.fromTime),
        deadline_min: parseTimeToMin(editDraft.toTime),
        estimated_min: Number(editDraft.estimatedMin),
        priority: Number(editDraft.priority),
        category: editDraft.category,
      }),
    });
    setEditingId(null);
    setEditDraft(null);
    setBanner("Task updated and remaining schedule re-solved.");
    await refresh();
  }

  async function handleRemove(taskId) {
    await fetch(`${API_URL}/tasks/${taskId}`, { method: "DELETE" });
    if (editingId === taskId) {
      setEditingId(null);
      setEditDraft(null);
    }
    await refresh();
  }

  async function clearCompletedTasks() {
    const doneTasks = tasks.filter((t) => t.status === "done");
    await Promise.all(doneTasks.map((t) => fetch(`${API_URL}/tasks/${t.task_id}`, { method: "DELETE" })));
    setBanner(`Cleared ${doneTasks.length} completed task(s).`);
    await refresh();
  }

  function exportTasksJson() {
    const blob = new Blob([JSON.stringify(tasks, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "adaptivetask_export.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportAnonymizedCsv() {
    const header = "task_id,category,priority,estimated_min,planned_min,actual_min,interruption_count,interruption_minutes,status\n";
    const rows = tasks.map((t, idx) =>
      [
        `T-${idx + 1}`,
        t.category || "general",
        t.priority ?? 2,
        t.estimated_min ?? 0,
        t.planned_min ?? t.estimated_min ?? 0,
        t.actual_min ?? "",
        t.interruption_count ?? 0,
        t.interruption_minutes ?? 0,
        t.status || "queued",
      ].join(",")
    );
    const blob = new Blob([header + rows.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "adaptivetask_anonymized_study.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  function isModelInstalled(modelId) {
    const base = modelId.split(":")[0];
    return (ollamaStatus.installed_models || []).some(
      (inst) => inst === modelId || inst.startsWith(base)
    );
  }

  async function handleDownloadModel(modelId) {
    setPullState((prev) => ({ ...prev, [modelId]: { state: "pulling", percent: 0, detail: "Connecting to Ollama..." } }));
    try {
      const res = await fetch(`${API_URL}/models/pull`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: modelId }),
      });
      const data = await res.json();
      if (!data.started) {
        if (navigator.clipboard) navigator.clipboard.writeText(`ollama pull ${modelId}`).catch(() => {});
        const msg = data.message || `Ollama offline — copied: ollama pull ${modelId}`;
        setPullState((prev) => ({ ...prev, [modelId]: { state: "offline", percent: 0, detail: msg } }));
        setBanner(msg);
        return;
      }
      const timer = setInterval(async () => {
        try {
          const sRes = await fetch(`${API_URL}/models/pull/status?model=${encodeURIComponent(modelId)}`);
          const sData = await sRes.json();
          setPullState((prev) => ({ ...prev, [modelId]: sData }));
          if (sData.state === "done") {
            clearInterval(timer);
            const mRes = await fetch(`${API_URL}/models/status`).then((r) => r.json());
            setOllamaStatus(mRes);
            setOllamaModel(modelId);
          } else if (sData.state === "error" || sData.state === "offline") {
            clearInterval(timer);
          }
        } catch {
          clearInterval(timer);
        }
      }, 800);
    } catch {
      const msg = `Backend unreachable. Run in terminal: ollama pull ${modelId}`;
      setPullState((prev) => ({ ...prev, [modelId]: { state: "error", percent: 0, detail: msg } }));
    }
  }

  const doneCount = tasks.filter((t) => t.status === "done").length;
  const remainingCount = tasks.length - doneCount;
  const coldPct = Math.round((insights.cold_start_w ?? 0) * 100);
  const installedExtraModels = (ollamaStatus.installed_models || [])
    .filter((id) => !TOP_MODELS.some((m) => m.id === id || id.startsWith(m.id.split(":")[0])))
    .map((id) => ({ id, label: id, tag: "Installed", desc: "Detected in your local Ollama" }));
  const allModels = [...installedExtraModels, ...TOP_MODELS];
  const nowDate = new Date();
  const todayStr = nowDate.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  const upperDateTime = `${todayStr} · ${fmtTime(nowMinutes())}`.toUpperCase();

  const shellClass = `shell${showLeft ? "" : " no-left"}${showRight ? "" : " no-right"}${activeTab === "settings" ? " wide-pad" : ""}`;

  return (
    <div className={shellClass}>
      {/* Left Dashboard Sidebar (Gemini-style clean rail + expanded) */}
      <aside className={`sidebar ${!showLeft ? "collapsed" : ""}`}>
        <div style={{ width: "100%" }}>
          <div className="brand">
            <div className="brand-left">
              <button
                type="button"
                className="brand-monogram"
                onClick={() => setShowLeft((v) => !v)}
                title={showLeft ? "Collapse sidebar" : "Expand sidebar"}
              >
                Â
              </button>
              {showLeft && <span>AdaptiveTask.ai</span>}
            </div>
            {showLeft && (
              <button
                type="button"
                className="sidebar-toggle-icon"
                onClick={() => setShowLeft(false)}
                title="Toggle sidebar (⇧⌘S)"
                aria-label="Toggle sidebar"
              >
                <i className="bx bx-dock-left" />
              </button>
            )}
          </div>

          <button type="button" title={tr("nav_plan")} className={`nav-item ${activeTab === "plan" ? "active" : ""}`} onClick={() => setActiveTab("plan")}>
            <i className="bx bx-calendar-check" />{showLeft && <span>{tr("nav_plan")}</span>}
          </button>
          <button type="button" title={tr("nav_calendar")} className={`nav-item ${activeTab === "calendar" ? "active" : ""}`} onClick={() => setActiveTab("calendar")}>
            <i className="bx bx-calendar" />{showLeft && <span>{tr("nav_calendar")}</span>}
          </button>
          <button type="button" title={tr("nav_history")} className={`nav-item ${activeTab === "history" ? "active" : ""}`} onClick={() => setActiveTab("history")}>
            <i className="bx bx-history" />{showLeft && <span>{tr("nav_history")}</span>}
          </button>
          <button type="button" title={tr("nav_insights")} className={`nav-item ${activeTab === "insights" ? "active" : ""}`} onClick={() => setActiveTab("insights")}>
            <i className="bx bx-line-chart" />{showLeft && <span>{tr("nav_insights")}</span>}
          </button>
          <button type="button" title={tr("nav_evaluation")} className={`nav-item ${activeTab === "evaluation" ? "active" : ""}`} onClick={() => setActiveTab("evaluation")}>
            <i className="bx bx-bar-chart-alt-2" />{showLeft && <span>{tr("nav_evaluation")}</span>}
          </button>
          <button type="button" title={tr("nav_about")} className={`nav-item ${activeTab === "about" ? "active" : ""}`} onClick={() => setActiveTab("about")}>
            <i className="bx bx-info-circle" />{showLeft && <span>{tr("nav_about")}</span>}
          </button>

          {showLeft && (
            <div style={{ marginTop: 18 }}>
              <div className="sidebar-label">{tr("recents_done")}</div>
              {doneCount === 0 ? (
                <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", padding: "4px 12px" }}>{tr("no_done_yet")}</div>
              ) : (
                tasks
                  .filter((t) => t.status === "done")
                  .slice(0, 5)
                  .map((t) => {
                    const diff = (t.end_min ?? 0) - (t.deadline_min ?? t.end_min ?? 0);
                    const diffLabel = diff < 0 ? `${Math.abs(diff)}m early` : diff > 0 ? `${diff}m late` : "on time";
                    const diffColor = diff <= 0 ? "var(--success)" : "var(--danger)";
                    return (
                      <div key={t.task_id} style={{ display: "flex", alignItems: "center", gap: 2 }}>
                        <button
                          type="button"
                          className="nav-item"
                          style={{ fontSize: "0.8rem", padding: "7px 8px", justifyContent: "space-between", gap: 6, flex: 1, minWidth: 0, marginBottom: 2 }}
                          onClick={() => setActiveTab("history")}
                          title={`${t.title} · Took ${t.actual_min ?? t.estimated_min}m (${diffLabel})`}
                        >
                          <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{t.title}</span>
                          <span className="mono" style={{ fontSize: "0.66rem", color: diffColor, flexShrink: 0 }}>
                            {t.actual_min ?? t.estimated_min}m · {diffLabel}
                          </span>
                        </button>
                        <button
                          type="button"
                          className="sidebar-toggle-icon"
                          style={{ padding: "4px 6px", fontSize: "0.85rem", color: "var(--danger)", flexShrink: 0 }}
                          onClick={() => handleRemove(t.task_id)}
                          title={tr("btn_remove")}
                          aria-label={`Remove ${t.title}`}
                        >
                          <i className="bx bx-x" />
                        </button>
                      </div>
                    );
                  })
              )}
            </div>
          )}
        </div>

        <div style={{ width: "100%" }}>
          <a
            href="https://swift-lions-adaptive-task-planner.vercel.app/"
            target="_blank"
            rel="noreferrer"
            title={tr("project_website")}
            className="nav-item"
          >
            <i className="bx bx-globe" />
            {showLeft && <span>{tr("project_website")}</span>}
          </a>
          <a
            href="https://github.com/armanhossen-dev/swift-lions-adaptive-task-planner"
            target="_blank"
            rel="noreferrer"
            title={tr("github_repo")}
            className="nav-item"
          >
            <i className="bx bxl-github" />
            {showLeft && <span>{tr("github_repo")}</span>}
          </a>
          <button type="button" title={tr("settings")} className={`nav-item ${activeTab === "settings" ? "active" : ""}`} onClick={() => setActiveTab("settings")}>
            <i className="bx bx-cog" />{showLeft && <span>{tr("settings")}</span>}
          </button>
          <button
            type="button"
            className="nav-item"
            onClick={() => setLang((v) => (v === "en" ? "bn" : "en"))}
            title={lang === "en" ? "বাংলায় পরিবর্তন করুন" : "Switch to English"}
          >
            <i className="bx bx-font" />
            {showLeft && <span>{tr("lang_switch")}</span>}
          </button>
          <button
            type="button"
            className="nav-item"
            onClick={() => setLightMode((v) => !v)}
            title={lightMode ? tr("dark_mode") : tr("light_mode")}
          >
            <i className={`bx ${lightMode ? "bx-moon" : "bx-sun"}`} />
            {showLeft && <span>{lightMode ? tr("dark_mode") : tr("light_mode")}</span>}
          </button>
        </div>
      </aside>

      {/* Center Workspace + Bottom AI Chat */}
      <div className="main-wrap">
        <main className={`main ${activeTab === "settings" ? "wide" : ""}`}>
          <div key={activeTab} className="tab-pane">
          {activeTab === "plan" && (
            <>
              <div className="main-header">
                <div>
                  <h1 style={{ fontSize: "1.65rem", fontWeight: 700, letterSpacing: "-0.02em" }}>{tr("daily_schedule")}</h1>
                  <p style={{ color: "#a5b4fc", fontSize: "0.82rem", marginTop: 4, display: "flex", alignItems: "center", gap: 6 }}>
                    <i className="bx bx-sparkles" />
                    <span>{tr("ai_ready")}</span>
                  </p>
                </div>
                <button type="button" className="date-pill" style={{ cursor: "pointer" }} onClick={() => setActiveTab("calendar")}>
                  <i className="bx bx-calendar" style={{ marginRight: 6 }} />
                  {todayStr}
                </button>
              </div>

              {replanSummary && (
                <div className="alert" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, borderColor: "var(--accent-default)" }}>
                  <div>
                    <div className="mono" style={{ fontSize: "0.7rem", color: "var(--accent-hover)", marginBottom: 4 }}>
                      LIVE REPLAN · {replanSummary.moved} MOVED · {replanSummary.dropped} DROPPED
                    </div>
                    <div style={{ fontSize: "0.84rem" }}>{replanSummary.text}</div>
                  </div>
                  <button type="button" className="btn" style={{ padding: "2px 8px" }} onClick={() => setReplanSummary(null)} aria-label="Dismiss replan notice">×</button>
                </div>
              )}

              {banner && <div className="alert">{banner}</div>}

              {tasks.length === 0 ? (
                <div style={{ minHeight: "48vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", gap: 10 }}>
                  <div className="mono" style={{ fontSize: "0.78rem", letterSpacing: "0.1em", color: "var(--text-muted)" }}>
                    {upperDateTime}
                  </div>
                  <div style={{ fontSize: "1.6rem", fontWeight: 600, letterSpacing: "-0.02em", color: "var(--text-primary)" }}>
                    {lang === "bn" ? tr("empty_1") : emptyPrompt}
                  </div>
                </div>
              ) : (
                <>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                    <span style={{ fontWeight: 600, fontSize: "0.9rem" }}>{tr("timeline")}</span>
                    <span className="mono" style={{ fontSize: "0.78rem", color: "var(--success)" }}>
                      {doneCount}/{tasks.length} {tr("done_word")}
                    </span>
                  </div>

                  <div className="peak-box">
                    <div className="peak-label" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <i className="bx bx-bolt-circle" />
                      <span>Peak ({peakWindowLabel})</span>
                    </div>
                    <div className="now-divider">
                      <span className="mono">{fmtTime(nowMinutes())}</span>
                      <span className="now-line" />
                      <span>NOW</span>
                    </div>

                    <div className="timeline">
                      {tasks.map((t, idx) => (
                        <div key={t.task_id} className={`task-card ${t.status === "done" ? "done" : ""}`} style={compactCards ? { padding: "10px 12px" } : undefined}>
                          {editingId === t.task_id && editDraft ? (
                            <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 8 }}>
                              <input className="task-input" value={editDraft.title} onChange={(e) => setEditDraft({ ...editDraft, title: e.target.value })} />
                              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                                <button type="button" className="btn" style={{ padding: "5px 9px" }} onClick={() => setClockTarget({ label: "From", value: editDraft.fromTime, onChange: (v) => setEditDraft({ ...editDraft, fromTime: v }) })}>
                                  <i className="bx bx-time-five" style={{ marginRight: 4 }} />{fmtTime(parseTimeToMin(editDraft.fromTime))}
                                </button>
                                <button type="button" className="btn" style={{ padding: "5px 9px" }} onClick={() => setClockTarget({ label: "To", value: editDraft.toTime, onChange: (v) => setEditDraft({ ...editDraft, toTime: v }) })}>
                                  <i className="bx bx-time-five" style={{ marginRight: 4 }} />{fmtTime(parseTimeToMin(editDraft.toTime))}
                                </button>
                                <input type="number" min="10" max="360" step="5" className="task-input" style={{ width: 68, flex: "none", padding: "5px 8px" }} value={editDraft.estimatedMin} onChange={(e) => setEditDraft({ ...editDraft, estimatedMin: e.target.value })} />
                                <select className="task-input" style={{ width: 108, flex: "none", padding: "5px 8px" }} value={editDraft.priority} onChange={(e) => setEditDraft({ ...editDraft, priority: e.target.value })}>
                                  <option value={1}>High (1)</option>
                                  <option value={2}>Medium (2)</option>
                                  <option value={3}>Low (3)</option>
                                </select>
                                <select className="task-input" style={{ width: 100, flex: "none", padding: "5px 8px" }} value={editDraft.category} onChange={(e) => setEditDraft({ ...editDraft, category: e.target.value })}>
                                  <option value="coding">coding</option>
                                  <option value="reading">reading</option>
                                  <option value="writing">writing</option>
                                  <option value="lab">lab</option>
                                  <option value="admin">admin</option>
                                </select>
                                <button className="btn btn-primary" type="button" onClick={() => saveEdit(t.task_id)}>Save</button>
                                <button className="btn" type="button" onClick={() => setEditingId(null)}>Cancel</button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <div>
                                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                                  <span className="mono" style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>#{idx + 1}</span>
                                  <span style={{ fontWeight: 600, display: "inline-flex", alignItems: "center", gap: 4 }}>
                                    {t.status === "done" && <i className="bx bx-check" style={{ color: "var(--success)" }} />}
                                    {t.title}
                                  </span>
                                  <span className="pill-tag">{tr(`priority_${t.priority || 2}`)}</span>
                                  <span className="pill-tag" style={{ color: t.status === "done" ? "var(--success)" : "#a5b4fc" }}>
                                    {tr(`status_${t.status || "queued"}`)}
                                  </span>
                                  {t.status !== "done" && (() => {
                                    const cd = getTaskCountdown(t.start_min, t.end_min, nowSec);
                                    return cd ? (
                                      <span className="pill-tag mono" style={{ color: cd.color, borderColor: cd.color }}>
                                        <i className="bx bx-timer" style={{ marginRight: 3 }} />
                                        {cd.label}
                                      </span>
                                    ) : null;
                                  })()}
                                </div>
                                <div className="mono" style={{ fontSize: "0.77rem", color: "var(--text-secondary)", marginTop: 4 }}>
                                  {fmtTime(t.start_min)} – {fmtTime(t.end_min)} · {t.estimated_min}m
                                  {t.planned_min && Math.round(t.planned_min) > t.estimated_min ? ` (${Math.round(t.planned_min)}m with AI buffer)` : ""} · {t.category}
                                </div>
                              </div>
                              <div className="actions">
                                {t.status !== "done" && (
                                  <>
                                    <button className="btn" type="button" onClick={() => handleCheckin(t.task_id, "done")}>{tr("btn_done")}</button>
                                    <button className="btn" type="button" onClick={() => handleCheckin(t.task_id, "delay")}>+{delayIncrement}m</button>
                                    <select
                                      className="task-input"
                                      aria-label="Interruption reason"
                                      title="Why did this task get interrupted?"
                                      value={interruptReason}
                                      onChange={(e) => setInterruptReason(e.target.value)}
                                      style={{ width: 158, flex: "none", padding: "3px 6px", fontSize: "0.75rem" }}
                                    >
                                      <option value="social">{tr("int_social")}</option>
                                      <option value="fatigue">{tr("int_fatigue")}</option>
                                      <option value="errand">{tr("int_errand")}</option>
                                      <option value="overrun">{tr("int_overrun")}</option>
                                      <option value="meeting">{tr("int_meeting")}</option>
                                      <option value="tech">{tr("int_tech")}</option>
                                      <option value="environment">{tr("int_environment")}</option>
                                      <option value="other">{tr("int_other")}</option>
                                    </select>
                                    <button className="btn" type="button" onClick={() => handleCheckin(t.task_id, "interrupted")}>{tr("btn_interrupted")}</button>
                                  </>
                                )}
                                <button className="btn" type="button" onClick={() => startEdit(t)}>{tr("btn_edit")}</button>
                                <button className="btn" type="button" style={{ color: "var(--danger)" }} onClick={() => handleRemove(t.task_id)}>{tr("btn_remove")}</button>
                              </div>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </>
          )}

          {activeTab === "calendar" && (() => {
            const year = calMonth.getFullYear();
            const month = calMonth.getMonth();
            const firstWeekday = new Date(year, month, 1).getDay();
            const daysInMonth = new Date(year, month + 1, 0).getDate();
            const today = new Date();
            const isCurrentMonth = today.getFullYear() === year && today.getMonth() === month;
            const cells = [];
            for (let i = 0; i < firstWeekday; i++) cells.push(null);
            for (let d = 1; d <= daysInMonth; d++) cells.push(d);
            const monthLabel = calMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" });

            return (
              <>
                <div className="main-header">
                  <div>
                    <h1 style={{ fontSize: "1.6rem", fontWeight: 700 }}>{tr("calendar_title")}</h1>
                    <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem" }}>{tr("calendar_sub")}</p>
                  </div>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <button type="button" className="btn" onClick={() => setCalMonth(new Date(year, month - 1, 1))}>
                      <i className="bx bx-chevron-left" />
                    </button>
                    <span className="date-pill">{monthLabel}</span>
                    <button type="button" className="btn" onClick={() => setCalMonth(new Date(year, month + 1, 1))}>
                      <i className="bx bx-chevron-right" />
                    </button>
                  </div>
                </div>

                <div className="card" style={{ marginBottom: 16 }}>
                  <div className="cal-grid">
                    {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                      <div key={d} className="cal-head">{d}</div>
                    ))}
                    {cells.map((day, i) => {
                      if (!day) return <div key={`e-${i}`} className="cal-day muted" />;
                      const isToday = isCurrentMonth && day === today.getDate();
                      const isSel = day === selectedDay;
                      return (
                        <button
                          key={day}
                          type="button"
                          className={`cal-day ${isSel ? "selected" : ""}`}
                          onClick={() => setSelectedDay(day)}
                          onDoubleClick={() => {
                            setSelectedDay(day);
                            setCalAddDay(day);
                          }}
                          title="Double-click to add task"
                        >
                          <span className="mono" style={{ fontSize: "0.8rem", fontWeight: isToday ? 700 : 500, color: isToday ? "var(--accent-default)" : undefined }}>
                            {day}
                          </span>
                          {isToday && tasks.length > 0 && (
                            <div className="cal-dot-row">
                              <span className="cal-badge">{tasks.length} tasks</span>
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {calAddDay && (
                  <form
                    className="card"
                    style={{ marginBottom: 16, display: "flex", flexDirection: "column", gap: 10 }}
                    onSubmit={async (e) => {
                      e.preventDefault();
                      await handleChatSubmit(e);
                      setCalAddDay(null);
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <strong>New Task — {calMonth.toLocaleDateString("en-US", { month: "short" })} {calAddDay}</strong>
                      <button type="button" className="btn" onClick={() => setCalAddDay(null)}>Close</button>
                    </div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <input
                        className="task-input"
                        value={nlText}
                        onChange={(e) => setNlText(e.target.value)}
                        placeholder="Task title..."
                        autoFocus
                      />
                      <button type="button" className="btn" onClick={() => setClockTarget({ label: "From", value: startTime, onChange: setStartTime })}>
                        {fmtTime(parseTimeToMin(startTime))}
                      </button>
                      <button type="button" className="btn" onClick={() => setClockTarget({ label: "To", value: endTime, onChange: setEndTime })}>
                        {fmtTime(parseTimeToMin(endTime))}
                      </button>
                      <button type="submit" className="btn btn-primary">Add</button>
                    </div>
                  </form>
                )}

                <div className="card">
                  <div style={{ fontWeight: 600, fontSize: "0.92rem", marginBottom: 10 }}>
                    Schedule for {calMonth.toLocaleDateString("en-US", { month: "short" })} {selectedDay}, {year}
                  </div>
                  {isCurrentMonth && selectedDay === today.getDate() && tasks.length > 0 ? (
                    <div className="timeline">
                      {tasks.map((t) => (
                        <div key={t.task_id} className="stat-row" style={{ padding: "8px 10px", borderRadius: 8, background: "var(--bg-elevated)" }}>
                          <span>{t.status === "done" ? "✓ " : ""}{t.title}</span>
                          <span className="mono">{fmtTime(t.start_min)} – {fmtTime(t.end_min)}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p style={{ color: "var(--text-muted)", fontSize: "0.86rem" }}>No tasks scheduled on this date yet.</p>
                  )}
                </div>
              </>
            );
          })()}

          {activeTab === "history" && (
            <>
              <h1 style={{ fontSize: "1.6rem", fontWeight: 700 }}>{tr("history_title")}</h1>
              <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", marginBottom: 14 }}>{tr("history_sub")}</p>
              <div className="actions" style={{ marginBottom: 16 }}>
                {["all", "done", "pending"].map((f) => (
                  <button key={f} type="button" className={`btn ${historyFilter === f ? "btn-primary" : ""}`} onClick={() => setHistoryFilter(f)}>
                    {f.toUpperCase()}
                  </button>
                ))}
              </div>
              <div className="timeline">
                {tasks
                  .filter((t) => (historyFilter === "done" ? t.status === "done" : historyFilter === "pending" ? t.status !== "done" : true))
                  .map((t) => (
                    <div key={t.task_id} className="card">
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <strong>{t.status === "done" ? "✓ " : ""}{t.title}</strong>
                        <span className="pill-tag">{STATUS_LABELS[t.status] || "Scheduled"}</span>
                      </div>
                      <div className="mono" style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: 6 }}>
                        Est {t.estimated_min}m · Actual {t.actual_min ?? "—"}m · Interruptions {t.interruption_count ?? 0} ({t.interruption_minutes ?? 0}m) · {t.category}
                      </div>
                    </div>
                  ))}
              </div>
            </>
          )}

          {activeTab === "insights" && (
            <>
              <h1 style={{ fontSize: "1.6rem", fontWeight: 700 }}>{tr("insights_title")}</h1>
              <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", marginBottom: 16 }}>{tr("insights_sub")}</p>
              <div style={{ display: "grid", gap: 14 }}>
                <div className="card">
                  <div className="mono" style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Cold-Start Blend Formula</div>
                  <p className="mono" style={{ marginTop: 6 }}>estimate = w × personal + (1 − w) × population</p>
                  <p style={{ marginTop: 6, color: "var(--text-secondary)", fontSize: "0.88rem" }}>
                    Current weight <strong>w = {insights.cold_start_w ?? 0}</strong> · Population pace ratio: <strong>{insights.population_ratio ?? "—"}x</strong>
                  </p>
                </div>
                <div className="card">
                  <div className="mono" style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Session Summary</div>
                  <p style={{ marginTop: 6, fontSize: "0.9rem" }}>Total tasks: <strong>{insights.total_tasks ?? 0}</strong> · Completed: <strong>{insights.completed_tasks ?? 0}</strong></p>
                  <p style={{ marginTop: 4, fontSize: "0.9rem" }}>Peak Window: <strong>{insights.peak_window}</strong></p>
                </div>
              </div>
            </>
          )}

          {activeTab === "evaluation" && (
            <>
              <h1 style={{ fontSize: "1.6rem", fontWeight: 700 }}>{tr("eval_title")}</h1>
              <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", marginBottom: 16 }}>
                {tr("eval_sub")}
              </p>
              {!evalData ? (
                <div className="card" style={{ color: "var(--text-muted)" }}>No evaluation results found.</div>
              ) : (
                <div style={{ display: "grid", gap: 12 }}>
                  {Object.entries(evalData.summary).map(([name, m]) => (
                    <div key={name} className="card">
                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.9rem" }}>
                        <strong>{name}</strong>
                        <span className="mono">{(m.mean_completion_rate * 100).toFixed(1)}%</span>
                      </div>
                      <div className="stat-bar" style={{ marginTop: 8 }}>
                        <div className="stat-bar-fill" style={{ width: `${m.mean_completion_rate * 100}%`, background: name.includes("Adaptive") ? "var(--accent-default)" : "#52525b" }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}

          {activeTab === "settings" && (
            <>
              <h1 style={{ fontSize: "1.6rem", fontWeight: 700 }}>{tr("settings_title")}</h1>
              <p style={{ color: "var(--text-secondary)", fontSize: "0.9rem", marginBottom: 16 }}>
                {tr("settings_sub")}
              </p>

              <div className="settings-grid landscape">
                <div className="card">
                  <div className="mono" style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginBottom: 8 }}>APPEARANCE</div>
                  <div className="setting-row">
                    <div>
                      <strong>Theme Mode</strong>
                      <div className="setting-desc">Switch between Dark and Light surfaces</div>
                    </div>
                    <button type="button" className="btn" onClick={() => setLightMode((v) => !v)}>
                      <i className={`bx ${lightMode ? "bx-moon" : "bx-sun"}`} style={{ marginRight: 6 }} />
                      {lightMode ? "Switch to Dark" : "Switch to Light"}
                    </button>
                  </div>
                  <div className="setting-row">
                    <div>
                      <strong>Compact Task Cards</strong>
                      <div className="setting-desc">Tighter vertical padding on timeline cards</div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={compactCards}
                      className={`toggle-btn ${compactCards ? "on" : ""}`}
                      onClick={() => setCompactCards((v) => !v)}
                    >
                      <span className="toggle-knob" />
                      <span>{compactCards ? "On" : "Off"}</span>
                    </button>
                  </div>
                </div>

                <div className="card">
                  <div className="mono" style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginBottom: 8 }}>SCHEDULE &amp; TIME WINDOW</div>
                  <div className="setting-row">
                    <div>
                      <strong>Active Window (From / To)</strong>
                      <div className="setting-desc">Default daily bounds used by OR-Tools CP-SAT</div>
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button type="button" className="btn" onClick={() => setClockTarget({ label: "Day Start", value: startTime, onChange: setStartTime })}>
                        <i className="bx bx-time-five" style={{ marginRight: 5 }} />{fmtTime(parseTimeToMin(startTime))}
                      </button>
                      <button type="button" className="btn" onClick={() => setClockTarget({ label: "Day End", value: endTime, onChange: setEndTime })}>
                        <i className="bx bx-time-five" style={{ marginRight: 5 }} />{fmtTime(parseTimeToMin(endTime))}
                      </button>
                    </div>
                  </div>
                  <div className="setting-row">
                    <div>
                      <strong>Peak Focus Window</strong>
                      <div className="setting-desc">Highlighted high-productivity hours</div>
                    </div>
                    <select className="task-input" style={{ width: 175, flex: "none", padding: "5px 8px" }} value={peakWindowLabel} onChange={(e) => setPeakWindowLabel(e.target.value)}>
                      <option value="9:00 AM - 12:00 PM">9:00 AM - 12:00 PM</option>
                      <option value="1:00 PM - 5:00 PM">1:00 PM - 5:00 PM</option>
                      <option value="6:00 PM - 10:00 PM">6:00 PM - 10:00 PM</option>
                    </select>
                  </div>
                  <div className="setting-row">
                    <div>
                      <strong>Default Delay Step</strong>
                      <div className="setting-desc">Minutes added on one-tap Delay check-in</div>
                    </div>
                    <select className="task-input" style={{ width: 110, flex: "none", padding: "5px 8px" }} value={delayIncrement} onChange={(e) => setDelayIncrement(Number(e.target.value))}>
                      <option value={10}>+10 min</option>
                      <option value={15}>+15 min</option>
                      <option value={20}>+20 min</option>
                      <option value={30}>+30 min</option>
                    </select>
                  </div>
                </div>

                <div className="card">
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                    <span className="mono" style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>1. FIRST DOWNLOAD &amp; AUTO-CONNECT (LOWEST-RAM AGENTIC LLM)</span>
                    <span className="pill-tag" style={{ color: ollamaStatus.connected ? "var(--success)" : "var(--warning)" }}>
                      {ollamaStatus.connected ? `Connected (${ollamaStatus.auto_selected})` : "Offline (Fallback Active)"}
                    </span>
                  </div>
                  <div className="setting-desc" style={{ marginBottom: 10 }}>
                    Install the 1st pick first: <code>ollama pull nemotron-mini</code> (or lowest RAM: <code>ollama pull qwen2.5:3b</code>). The app auto-connects to Ollama and selects the lowest-RAM installed model. As you log tasks, <code>w = n/(n+k)</code> grows your personal agentic planner automatically.
                  </div>
                  {allModels.map((m) => {
                    const installed = isModelInstalled(m.id);
                    const pull = pullState[m.id];
                    return (
                      <div key={m.id} className="setting-row" style={{ alignItems: "flex-start" }}>
                        <div style={{ flex: 1, paddingRight: 12 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                            <strong>{m.label}</strong>
                            <span className="pill-tag">{m.tag}</span>
                            <span className="pill-tag" style={{ color: installed ? "var(--success)" : pull?.state === "pulling" ? "var(--accent-hover)" : "var(--warning)" }}>
                              {installed ? "Downloaded" : pull?.state === "pulling" ? `Downloading ${pull.percent ?? 0}%` : "Not downloaded"}
                            </span>
                          </div>
                          <div className="setting-desc">{m.desc} · <code>ollama pull {m.id}</code></div>
                          {pull?.state === "pulling" && (
                            <div style={{ marginTop: 6 }}>
                              <div className="bar-track" style={{ height: 5 }}>
                                <div className="bar-fill" style={{ width: `${Math.max(6, pull.percent ?? 0)}%`, background: "var(--accent-default)" }} />
                              </div>
                              <div className="mono" style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginTop: 3 }}>{pull.detail || "pulling..."}</div>
                            </div>
                          )}
                          {(pull?.state === "offline" || pull?.state === "error") && (
                            <div style={{ fontSize: "0.74rem", color: "var(--warning)", marginTop: 4 }}>{pull.detail}</div>
                          )}
                        </div>
                        {installed ? (
                          <button
                            type="button"
                            className={`btn ${ollamaModel === m.id ? "btn-primary" : ""}`}
                            onClick={() => setOllamaModel(m.id)}
                          >
                            {ollamaModel === m.id ? "Active" : "Use"}
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn"
                            disabled={pull?.state === "pulling"}
                            onClick={() => handleDownloadModel(m.id)}
                          >
                            {pull?.state === "pulling" ? `${pull.percent ?? 0}%` : "Download"}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="card">
                  <div className="mono" style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginBottom: 8 }}>ML &amp; OLLAMA AGENT</div>
                  <div className="setting-row">
                    <div>
                      <strong>Extra Time Buffer (AI Safety Padding)</strong>
                      <div className="setting-desc">Off = exact time you give (5m stays 5m). On = AI adds extra buffer (e.g. 5m → 9m) from delay history.</div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={useP80Buffer}
                      className={`toggle-btn ${useP80Buffer ? "on" : ""}`}
                      onClick={() => {
                        const next = !useP80Buffer;
                        setUseP80Buffer(next);
                        refresh(null, null, next);
                      }}
                    >
                      <span className="toggle-knob" />
                      <span>{useP80Buffer ? "On" : "Off"}</span>
                    </button>
                  </div>
                  <div className="setting-row">
                    <div>
                      <strong>Cold-Start Smoothing (k)</strong>
                      <div className="setting-desc">Controls w = n / (n + k) personal shift speed</div>
                    </div>
                    <input type="number" min="2" max="50" className="task-input" style={{ width: 72, flex: "none", padding: "4px 6px" }} value={coldStartK} onChange={(e) => setColdStartK(Number(e.target.value))} />
                  </div>
                  <div className="setting-row">
                    <div>
                      <strong>Local Ollama Model</strong>
                      <div className="setting-desc">Used strictly for NL parsing &amp; explanations (never scheduling)</div>
                    </div>
                    <input className="task-input" style={{ width: 145, flex: "none", padding: "4px 8px" }} value={ollamaModel} onChange={(e) => setOllamaModel(e.target.value)} />
                  </div>
                </div>

                <div className="card">
                  <div className="mono" style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginBottom: 8 }}>DATA &amp; PRIVACY</div>
                  <div className="setting-row">
                    <div>
                      <strong>Consent-Based Tracking</strong>
                      <div className="setting-desc">No screen monitoring, no keystroke logging, local SQLite storage only</div>
                    </div>
                    <span className="pill-tag" style={{ color: "var(--success)" }}>Verified</span>
                  </div>
                  <div className="setting-row">
                    <div>
                      <strong>User Study Kit (SUS &amp; NASA-TLX)</strong>
                      <div className="setting-desc">Pilot protocol: 10–20 participants, consent-based logging, post-study usability &amp; workload forms</div>
                    </div>
                    <span className="pill-tag">Pilot Ready</span>
                  </div>
                  <div className="setting-row">
                    <div>
                      <strong>Export or Clean Up</strong>
                      <div className="setting-desc">Download tasks as JSON, anonymized study CSV, or remove completed tasks</div>
                    </div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button type="button" className="btn" onClick={exportTasksJson}>Export JSON</button>
                      <button type="button" className="btn" onClick={exportAnonymizedCsv}>Anonymized CSV</button>
                      <button type="button" className="btn" style={{ color: "var(--danger)" }} onClick={clearCompletedTasks}>Clear Done</button>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === "about" && (
            <>
              <h1 style={{ fontSize: "1.6rem", fontWeight: 700, marginBottom: 4 }}>{tr("about_title")}</h1>
              <p style={{ color: "var(--text-secondary)", fontSize: "0.86rem", marginBottom: 16 }}>
                DIU CSE · Final Year Research Project · Team Swift Lions · PRJ-fall-2026-12485 · Title Defense (Published)
              </p>
              <div className="settings-grid landscape">
                <div className="card">
                  <div className="mono" style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginBottom: 6 }}>PROJECT &amp; TEAM</div>
                  <strong>A History-Aware Adaptive Task Planning Agent for Personalized Scheduling and Distraction-Aware Rescheduling</strong>
                  <p style={{ color: "var(--text-secondary)", fontSize: "0.84rem", marginTop: 8 }}>
                    Perceive → Learn → Plan → Adapt loop modeling personal work patterns, handling cold-start via population priors, and dynamically rescheduling around distractions.
                  </p>
                  <p style={{ color: "var(--text-muted)", fontSize: "0.8rem", marginTop: 8 }}>
                    Student: Md. Arman Hossen Ripon (241-15-883) · Supervisors: Ms. Shayla Sharmin &amp; Mr. Md Assaduzzaman · Daffodil International University (Dept. of CSE)
                  </p>
                </div>

                <div className="card">
                  <div className="mono" style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginBottom: 6 }}>RESEARCH HYPOTHESES</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8, fontSize: "0.84rem" }}>
                    <div>
                      <strong>H1 — History-Aware Scheduling:</strong>{" "}
                      <span style={{ color: "var(--text-secondary)" }}>
                        Achieves a higher task completion rate than static scheduling (EDF, priority-based, and fixed-duration baselines).
                      </span>
                    </div>
                    <div>
                      <strong>H2 — Distraction-Aware Rescheduling:</strong>{" "}
                      <span style={{ color: "var(--text-secondary)" }}>
                        Recovers from interruptions with less schedule deviation and better deadline retention than rule-based rescheduling.
                      </span>
                    </div>
                  </div>
                </div>

                <div className="card">
                  <div className="mono" style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginBottom: 6 }}>DEFENSE NOTES &amp; NOVELTY</div>
                  <ul style={{ margin: 0, paddingLeft: 18, color: "var(--text-secondary)", fontSize: "0.84rem", display: "flex", flexDirection: "column", gap: 6 }}>
                    <li><strong>vs. Commercial Tools:</strong> Unlike Motion, Reclaim.ai, or Google Calendar, explicitly models per-user delay &amp; interruption history.</li>
                    <li><strong>Cold-Start Blend:</strong> Starts with population priors and shifts to personal history via <code className="mono">w = n / (n + k)</code>.</li>
                    <li><strong>Non-Invasive Ethics:</strong> Consent-based logging with zero screen monitoring or invasive tracking.</li>
                  </ul>
                </div>

                <div className="card">
                  <div className="mono" style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginBottom: 6 }}>OFFICIAL STACK &amp; FIELDS</div>
                  <p style={{ color: "var(--text-secondary)", fontSize: "0.82rem", marginBottom: 8 }}>
                    <strong>Technologies:</strong> Python, FastAPI, SQLite, React, scikit-learn, Google OR-Tools, Ollama, Pandas, Matplotlib, PyTorch, NumPy, Jupyter Notebook
                  </p>
                  <p style={{ color: "var(--text-muted)", fontSize: "0.8rem", marginBottom: 10 }}>
                    <strong>Fields:</strong> AI, Machine Learning, Agentic AI, Adaptive Task Planning, Personalized Scheduling, HCI, Behavioral Modeling, Constraint-Based Optimization
                  </p>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <a className="btn" href="https://github.com/armanhossen-dev/swift-lions-adaptive-task-planner" target="_blank" rel="noreferrer">GitHub Repo</a>
                    <a className="btn" href="https://www.armanhossen.is-a.dev/adaptive-task-planner" target="_blank" rel="noreferrer">Portfolio Case Study</a>
                    <a className="btn" href="https://swift-lions-adaptive-task-planner.vercel.app/" target="_blank" rel="noreferrer">Live Site</a>
                  </div>
                </div>
              </div>
            </>
          )}
          </div>
        </main>

        {/* Bottom Bar: Centered AI Composer (shown on Today's Plan) */}
        {activeTab === "plan" && (
        <div className="bottom-bar" style={{ justifyContent: "center" }}>
          <form ref={composerRef} className="composer-wrap" onSubmit={handleChatSubmit}>
            {showModelMenu && (
              <div className="model-menu" role="menu">
                {allModels.map((m) => {
                  const installed = isModelInstalled(m.id);
                  return (
                    <div
                      key={m.id}
                      className="model-opt"
                      style={{ cursor: installed ? "pointer" : "default" }}
                      onClick={() => {
                        if (installed) {
                          setOllamaModel(m.id);
                          setShowModelMenu(false);
                        }
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: "0.86rem", display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                          <span>{m.label}</span>
                          {installed && (
                            <span className="pill-tag" style={{ color: "var(--success)" }}>
                              Installed
                            </span>
                          )}
                        </div>
                        <div className="model-opt-sub">{m.desc}</div>
                        {pullState[m.id]?.state === "pulling" && (
                          <div className="bar-track" style={{ height: 4, marginTop: 4 }}>
                            <div className="bar-fill" style={{ width: `${Math.max(6, pullState[m.id].percent ?? 0)}%`, background: "var(--accent-default)" }} />
                          </div>
                        )}
                        {(pullState[m.id]?.state === "offline" || pullState[m.id]?.state === "error") && (
                          <div style={{ fontSize: "0.7rem", color: "var(--warning)", marginTop: 3 }}>{pullState[m.id].detail}</div>
                        )}
                      </div>
                      {installed ? (
                        ollamaModel === m.id && <i className="bx bx-check" style={{ color: "#60a5fa", fontSize: "1.1rem" }} />
                      ) : (
                        <button
                          type="button"
                          className="btn"
                          disabled={pullState[m.id]?.state === "pulling"}
                          style={{ padding: "3px 8px", fontSize: "0.72rem" }}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDownloadModel(m.id);
                          }}
                        >
                          {pullState[m.id]?.state === "pulling" ? `${pullState[m.id].percent ?? 0}%` : "Download"}
                        </button>
                      )}
                    </div>
                  );
                })}
                <div style={{ borderTop: "1px solid var(--border-default)", marginTop: 6, paddingTop: 8, display: "flex", justifyContent: "space-between", alignItems: "center", paddingInline: 8 }}>
                  <span style={{ fontSize: "0.8rem", color: "var(--text-secondary)" }}>Effort</span>
                  <div className="seg-pill">
                    {["Quick", "Balanced", "Deep"].map((eff) => (
                      <button key={eff} type="button" className={`seg-btn ${effortMode === eff ? "active" : ""}`} onClick={() => setEffortMode(eff)}>
                        {eff}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="composer-box">
              {chatReply && (
                <div className="chat-reply" style={{ marginBottom: 6 }}>
                  <span><i className="bx bx-sparkles" style={{ marginRight: 5 }} />{chatReply}</span>
                </div>
              )}
              {showOptions && (
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
                  <button
                    type="button"
                    className="btn"
                    style={{ padding: "4px 8px" }}
                    onClick={() =>
                      setClockTarget({
                        label: "Start",
                        value: startTime,
                        onChange: (val) => {
                          setStartTime(val);
                          setCustomStartTime(true);
                          const sMin = parseTimeToMin(val);
                          if (!customEndTime || parseTimeToMin(endTime) <= sMin) {
                            setEndTime(minToHHMM(Math.min(23 * 60 + 59, sMin + Number(estimatedMin))));
                          }
                        },
                      })
                    }
                  >
                    From: {fmtTime(parseTimeToMin(startTime))}
                  </button>
                  <button
                    type="button"
                    className="btn"
                    style={{ padding: "4px 8px" }}
                    onClick={() =>
                      setClockTarget({
                        label: "End",
                        value: endTime,
                        onChange: (val) => {
                          setEndTime(val);
                          setCustomEndTime(true);
                          const diff = parseTimeToMin(val) - parseTimeToMin(startTime);
                          if (diff >= 10 && diff <= 360) {
                            setEstimatedMin(diff);
                            setDurationText(minToDurationHHMM(diff));
                          }
                        },
                      })
                    }
                  >
                    To: {fmtTime(parseTimeToMin(endTime))}
                  </button>
                  <input
                    type="text"
                    className="task-input mono"
                    style={{ width: 68, flex: "none", padding: "4px 6px", textAlign: "center" }}
                    value={durationText}
                    onChange={(e) => setDurationText(e.target.value)}
                    onBlur={() => {
                      const mins = parseDurationHHMM(durationText);
                      setEstimatedMin(mins);
                      setDurationText(minToDurationHHMM(mins));
                      if (!customEndTime) {
                        setEndTime(minToHHMM(Math.min(23 * 60 + 59, parseTimeToMin(startTime) + mins)));
                      }
                    }}
                    title="Duration (HH:MM)"
                    placeholder="HH:MM"
                  />
                  <select className="task-input" style={{ width: 100, flex: "none", padding: "4px 6px" }} value={priority} onChange={(e) => setPriority(e.target.value)}>
                    <option value={1}>High (1)</option>
                    <option value={2}>Medium (2)</option>
                    <option value={3}>Low (3)</option>
                  </select>
                  <select className="task-input" style={{ width: 92, flex: "none", padding: "4px 6px" }} value={category} onChange={(e) => setCategory(e.target.value)}>
                    <option value="coding">coding</option>
                    <option value="reading">reading</option>
                    <option value="writing">writing</option>
                    <option value="lab">lab</option>
                    <option value="admin">admin</option>
                  </select>
                </div>
              )}
              <textarea
                rows={1}
                className="composer-input"
                style={{ resize: "none", overflowY: "auto", maxHeight: 110, fontFamily: "inherit" }}
                value={nlText}
                onChange={(e) => setNlText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleChatSubmit(e);
                  }
                }}
                placeholder={tr("composer_placeholder")}
              />
              <div className="composer-toolbar">
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <button
                    type="button"
                    className="btn"
                    style={{ padding: "5px 8px" }}
                    onClick={() => {
                      setShowOptions((v) => {
                        const next = !v;
                        if (next && !customStartTime) {
                          const nowM = nowMinutes();
                          setStartTime(minToHHMM(nowM));
                          if (!customEndTime) {
                            setEndTime(minToHHMM(Math.min(23 * 60 + 59, nowM + Number(estimatedMin))));
                          }
                        }
                        return next;
                      });
                    }}
                    title="Time & Rating options"
                  >
                    <i className={`bx ${showOptions ? "bx-minus" : "bx-plus"}`} />
                  </button>
                  <div className="seg-pill">
                    <button type="button" className={`seg-btn ${composerMode === "plan" ? "active" : ""}`} onClick={() => setComposerMode("plan")}>{tr("mode_plan")}</button>
                    <button type="button" className={`seg-btn ${composerMode === "replan" ? "active" : ""}`} onClick={() => setComposerMode("replan")}>{tr("mode_replan")}</button>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <button type="button" className="model-trigger" onClick={() => setShowModelMenu((v) => !v)}>
                    <span>{(allModels.find((m) => m.id === ollamaModel) || allModels[0]).label}</span>
                    <span style={{ color: "var(--text-muted)" }}>{effortMode}</span>
                    <i className="bx bx-chevron-down" />
                  </button>
                  <button className="btn btn-primary" type="submit" disabled={isSubmitting} style={{ padding: "6px 12px" }}>
                    <i className={`bx ${isSubmitting ? "bx-loader-alt bx-spin" : "bx-up-arrow-alt"}`} style={{ fontSize: "1.05rem" }} />
                  </button>
                </div>
              </div>
            </div>
          </form>
        </div>
        )}
      </div>

      {/* Right Panel: Simple, Colorful Behavioral Summary + Upcoming Stack (minimizable to bottom) */}
      {showRight && activeTab !== "settings" && (
        rightMinimized ? (
          <button
            type="button"
            className="right-minimized"
            onClick={() => setRightMinimized(false)}
            title="Expand Pace & Upcoming Stack"
          >
            <i className="bx bx-pulse" style={{ color: "#10b981", fontSize: "1.05rem" }} />
            <span>{tr("up_next")}: {remainingCount}</span>
            <span className="mono" style={{ color: "var(--text-muted)" }}>· {coldPct}% {tr("learned").toLowerCase()}</span>
            <i className="bx bx-chevron-up" />
          </button>
        ) : (
          <aside className="right-panel">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <div>
                <div className="mono" style={{ fontSize: "0.68rem", color: "#10b981", letterSpacing: "0.08em" }}>
                  {tr("live_assistant")}
                </div>
                <h2 style={{ fontSize: "1.08rem", fontWeight: 700, marginTop: 2 }}>{tr("pace_up_next")}</h2>
              </div>
              <button
                type="button"
                className="sidebar-toggle-icon"
                onClick={() => setRightMinimized(true)}
                title="Minimize to bottom"
                aria-label="Minimize panel"
              >
                <i className="bx bx-chevron-down" />
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div className="intel-metric amber">
                <div className="intel-head"><span>{tr("your_speed")}</span><i className="bx bx-tachometer" style={{ color: "#f59e0b" }} /></div>
                <div className="intel-val mono">{insights.personal_pace ?? insights.population_ratio ?? 1.18}x</div>
              </div>
              <div className="intel-metric emerald">
                <div className="intel-head"><span>{tr("learned")}</span><i className="bx bx-brain" style={{ color: "#10b981" }} /></div>
                <div className="intel-val mono">{coldPct}%</div>
              </div>
            </div>

            <div className="intel-metric teal">
              <div className="intel-head"><span>{tr("total_results")}</span><i className="bx bx-bar-chart-alt-2" style={{ color: "#14b8a6" }} /></div>
              <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>
                {doneCount} of {tasks.length} {tr("done_word")} · {insights.completion_rate != null ? `${Math.round(insights.completion_rate * 100)}%` : "—"}
              </div>
              <div className="mono" style={{ fontSize: "0.73rem", color: "var(--text-secondary)" }}>
                Early: {insights.early_count ?? 0} · Late: {insights.late_count ?? 0} · Avg: {insights.avg_actual_min != null ? `${insights.avg_actual_min}m` : "—"}
              </div>
            </div>

            <div className="card">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <span className="mono" style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{tr("upcoming_stack")}</span>
                <span className="pill-tag" style={{ color: "#10b981" }}>{remainingCount} {tr("left_word")}</span>
              </div>
              {remainingCount === 0 ? (
                <p style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>{tr("no_upcoming")}</p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {tasks
                    .filter((t) => t.status !== "done")
                    .map((t) => (
                      <div key={t.task_id} className={`stack-item p${t.priority || 2}`}>
                        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: 500 }}>
                          {t.title}
                        </span>
                        <span className="mono" style={{ fontSize: "0.72rem", color: "var(--text-secondary)", flexShrink: 0 }}>
                          {fmtTime(t.start_min)}
                        </span>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </aside>
        )
      )}

      {clockTarget && (
        <ClockPicker
          label={clockTarget.label}
          value={clockTarget.value}
          onConfirm={(val) => {
            clockTarget.onChange(val);
            setClockTarget(null);
          }}
          onClose={() => setClockTarget(null)}
        />
      )}
    </div>
  );
}
