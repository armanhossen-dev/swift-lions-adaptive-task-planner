import React, { useEffect, useState } from "react";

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

const PRIORITY_LABELS = { 1: "High (1)", 2: "Medium (2)", 3: "Low (3)" };
const STATUS_LABELS = {
  done: "Done",
  moved: "Moved",
  interrupted: "Interrupted",
  queued: "Scheduled",
};

export default function App() {
  const [activeTab, setActiveTab] = useState("plan");
  const [tasks, setTasks] = useState([]);
  const [insights, setInsights] = useState({ cold_start_w: 0, completion_rate: null, peak_window: "9:00 AM - 12:00 PM" });
  const [evalData, setEvalData] = useState(null);
  const [historyFilter, setHistoryFilter] = useState("all");
  const [nlText, setNlText] = useState("");
  const [startTime, setStartTime] = useState(nowHHMM);
  const [endTime, setEndTime] = useState("23:59");
  const [estimatedMin, setEstimatedMin] = useState(45);
  const [priority, setPriority] = useState(1);
  const [category, setCategory] = useState("coding");
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState(null);
  const [banner, setBanner] = useState("");

  async function refresh() {
    try {
      const startMin = Math.max(nowMinutes(), parseTimeToMin(startTime));
      const endMin = parseTimeToMin(endTime);
      const [schedRes, insRes, evalRes] = await Promise.all([
        fetch(`${API_URL}/schedule?day_start_min=${startMin}&day_end_min=${endMin}`),
        fetch(`${API_URL}/insights`),
        fetch(`${API_URL}/evaluation`),
      ]);
      const sched = await schedRes.json();
      const ins = await insRes.json();
      const ev = await evalRes.json();
      setTasks(sched.scheduled || []);
      setInsights(ins);
      if (ev.available) setEvalData(ev);
      if (sched.dropped && sched.dropped.length > 0) {
        setBanner(`${sched.dropped.length} task(s) could not fit before ${fmtTime(endMin)}. Extend your end time or reduce scope.`);
      }
    } catch {
      setBanner("Backend offline — start FastAPI on port 8000 to run live scheduling.");
    }
  }

  useEffect(() => {
    refresh();
  }, [startTime, endTime]);

  async function handleAdd(e) {
    e.preventDefault();
    if (!nlText.trim()) return;
    await fetch(`${API_URL}/tasks/parse`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: nlText,
        category,
        priority: Number(priority),
        estimated_min: Number(estimatedMin),
        start_time_min: parseTimeToMin(startTime),
        end_time_min: parseTimeToMin(endTime),
      }),
    });
    setNlText("");
    await refresh();
  }

  async function handleCheckin(taskId, action) {
    const res = await fetch(`${API_URL}/checkin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        task_id: taskId,
        action,
        delay_min: 20,
        now_min: nowMinutes(),
        day_end_min: parseTimeToMin(endTime),
      }),
    });
    const data = await res.json();
    if (data.explanation) setBanner(data.explanation);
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
    setBanner("Task updated and schedule recalculated.");
    await refresh();
  }

  const doneCount = tasks.filter((t) => t.status === "done").length;
  const remainingCount = tasks.length - doneCount;
  const coldPct = Math.round((insights.cold_start_w ?? 0) * 100);

  return (
    <div className="shell">
      <aside className="sidebar">
        <div>
          <div className="brand">
            <span className="brand-dot" />
            <span>AdaptiveTask.ai</span>
          </div>
          <div className="sidebar-label">DASHBOARD</div>
          <button type="button" className={`nav-item ${activeTab === "plan" ? "active" : ""}`} onClick={() => setActiveTab("plan")}>
            <span>📅</span><span>Today&apos;s Plan</span>
          </button>
          <button type="button" className={`nav-item ${activeTab === "history" ? "active" : ""}`} onClick={() => setActiveTab("history")}>
            <span>🕘</span><span>Task History</span>
          </button>
          <button type="button" className={`nav-item ${activeTab === "insights" ? "active" : ""}`} onClick={() => setActiveTab("insights")}>
            <span>📈</span><span>Behavioral Insights</span>
          </button>
          <button type="button" className={`nav-item ${activeTab === "evaluation" ? "active" : ""}`} onClick={() => setActiveTab("evaluation")}>
            <span>📊</span><span>Evaluation &amp; Baselines</span>
          </button>
        </div>

        <div className="sidebar-stats">
          <div className="stat-row"><span>Done</span><strong className="mono">{doneCount}</strong></div>
          <div className="stat-row"><span>Remaining</span><strong className="mono">{remainingCount}</strong></div>
          <div className="stat-row"><span>Personal Weight (w)</span><strong className="mono">{insights.cold_start_w ?? 0}</strong></div>
          <div className="stat-bar"><div className="stat-bar-fill" style={{ width: `${coldPct}%` }} /></div>
        </div>
      </aside>

      <main className="main">
        {activeTab === "plan" && (
          <>
            <h1 style={{ fontSize: "1.6rem", fontWeight: 700 }}>Daily Adaptive Schedule</h1>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.92rem" }}>
              Personalized via ML duration bounds &amp; Google OR-Tools CP-SAT.
            </p>

            <form onSubmit={handleAdd} className="card" style={{ margin: "16px 0 20px", display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{ display: "flex", gap: 10 }}>
                <input
                  className="task-input"
                  value={nlText}
                  onChange={(e) => setNlText(e.target.value)}
                  placeholder="What do you need to finish?"
                />
                <button className="btn btn-primary" type="submit">Add Task</button>
              </div>
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
                <label className="mono" style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                  From <input type="time" className="task-input" style={{ width: 106, flex: "none", padding: "5px 8px" }} value={startTime} onChange={(e) => setStartTime(e.target.value)} />
                </label>
                <label className="mono" style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                  To <input type="time" className="task-input" style={{ width: 106, flex: "none", padding: "5px 8px" }} value={endTime} onChange={(e) => setEndTime(e.target.value)} />
                </label>
                <label className="mono" style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                  Min <input type="number" min="10" max="360" step="5" className="task-input" style={{ width: 64, flex: "none", padding: "5px 8px" }} value={estimatedMin} onChange={(e) => setEstimatedMin(e.target.value)} />
                </label>
                <select className="task-input" style={{ width: 115, flex: "none", padding: "5px 8px" }} value={priority} onChange={(e) => setPriority(e.target.value)} aria-label="Importance">
                  <option value={1}>High (1)</option>
                  <option value={2}>Medium (2)</option>
                  <option value={3}>Low (3)</option>
                </select>
                <select className="task-input" style={{ width: 100, flex: "none", padding: "5px 8px" }} value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Category">
                  <option value="coding">coding</option>
                  <option value="reading">reading</option>
                  <option value="writing">writing</option>
                  <option value="lab">lab</option>
                  <option value="admin">admin</option>
                </select>
              </div>
            </form>

            {banner && <div className="alert">{banner}</div>}

            <div className="timeline">
              {tasks.length === 0 && (
                <div className="card" style={{ color: "var(--text-muted)" }}>
                  No tasks scheduled yet. Add one above to generate your adaptive timeline.
                </div>
              )}
              {tasks.map((t) => (
                <div key={t.task_id} className={`task-card ${t.status === "done" ? "done" : ""}`}>
                  {editingId === t.task_id && editDraft ? (
                    <div style={{ width: "100%", display: "flex", flexDirection: "column", gap: 8 }}>
                      <input
                        className="task-input"
                        value={editDraft.title}
                        onChange={(e) => setEditDraft({ ...editDraft, title: e.target.value })}
                      />
                      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                        <input type="time" className="task-input" style={{ width: 112, flex: "none", padding: "6px 8px" }} value={editDraft.fromTime} onChange={(e) => setEditDraft({ ...editDraft, fromTime: e.target.value })} />
                        <input type="time" className="task-input" style={{ width: 112, flex: "none", padding: "6px 8px" }} value={editDraft.toTime} onChange={(e) => setEditDraft({ ...editDraft, toTime: e.target.value })} />
                        <input type="number" min="10" max="360" step="5" className="task-input" style={{ width: 72, flex: "none", padding: "6px 8px" }} value={editDraft.estimatedMin} onChange={(e) => setEditDraft({ ...editDraft, estimatedMin: e.target.value })} />
                        <select className="task-input" style={{ width: 118, flex: "none", padding: "6px 8px" }} value={editDraft.priority} onChange={(e) => setEditDraft({ ...editDraft, priority: e.target.value })}>
                          <option value={1}>High (1)</option>
                          <option value={2}>Medium (2)</option>
                          <option value={3}>Low (3)</option>
                        </select>
                        <select className="task-input" style={{ width: 105, flex: "none", padding: "6px 8px" }} value={editDraft.category} onChange={(e) => setEditDraft({ ...editDraft, category: e.target.value })}>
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
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span style={{ fontWeight: 600 }}>{t.status === "done" ? "✓ " : ""}{t.title}</span>
                          <span className="mono" style={{ fontSize: "0.7rem", padding: "2px 8px", borderRadius: 999, background: "var(--bg-elevated)", border: "1px solid var(--border-default)", color: t.status === "done" ? "var(--success)" : "var(--text-secondary)" }}>
                            {STATUS_LABELS[t.status] || "Scheduled"}
                          </span>
                        </div>
                        <div className="mono" style={{ fontSize: "0.78rem", color: "var(--text-secondary)", marginTop: 4 }}>
                          {fmtTime(t.start_min)} – {fmtTime(t.end_min)} · Est {t.estimated_min}m → P80 {t.p80_min ?? t.planned_min}m · {PRIORITY_LABELS[t.priority] || "Medium"} · {t.category}
                        </div>
                      </div>
                      <div className="actions">
                        <button className="btn" type="button" onClick={() => startEdit(t)}>Edit</button>
                        {t.status !== "done" && (
                          <>
                            <button className="btn" type="button" onClick={() => handleCheckin(t.task_id, "done")}>Done</button>
                            <button className="btn" type="button" onClick={() => handleCheckin(t.task_id, "delay")}>+20m Delay</button>
                            <button className="btn" type="button" onClick={() => handleCheckin(t.task_id, "interrupted")}>Interrupted</button>
                          </>
                        )}
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </>
        )}

        {activeTab === "history" && (
          <>
            <h1 style={{ fontSize: "1.6rem", fontWeight: 700 }}>Task History</h1>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.92rem", marginBottom: 16 }}>
              Logged tasks, completion status, and interruption records.
            </p>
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
                      <span className="mono" style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>{STATUS_LABELS[t.status] || "Scheduled"}</span>
                    </div>
                    <div className="mono" style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: 6 }}>
                      Est {t.estimated_min}m · Actual {t.actual_min ?? "—"}m · Interruptions {t.interruption_count ?? 0} ({t.interruption_minutes ?? 0}m) · {t.category}
                    </div>
                  </div>
                ))}
              {tasks.length === 0 && <div className="card" style={{ color: "var(--text-muted)" }}>No history records yet.</div>}
            </div>
          </>
        )}

        {activeTab === "insights" && (
          <>
            <h1 style={{ fontSize: "1.6rem", fontWeight: 700 }}>Behavioral Insights</h1>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.92rem", marginBottom: 16 }}>
              Personal pace, cold-start blend, and peak productivity window.
            </p>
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
            <h1 style={{ fontSize: "1.6rem", fontWeight: 700 }}>Evaluation &amp; Baselines</h1>
            <p style={{ color: "var(--text-secondary)", fontSize: "0.92rem", marginBottom: 16 }}>
              Multi-seed benchmark results loaded from <code>demo/experiments/results.json</code>.
            </p>
            {!evalData ? (
              <div className="card" style={{ color: "var(--text-muted)" }}>No evaluation results found. Run <code>run_evaluation.py</code>.</div>
            ) : (
              <div style={{ display: "grid", gap: 12 }}>
                {Object.entries(evalData.summary).map(([name, m]) => (
                  <div key={name} className="card">
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.9rem" }}>
                      <strong>{name}</strong>
                      <span className="mono">{(m.mean_completion_rate * 100).toFixed(1)}%</span>
                    </div>
                    <div style={{ height: 8, background: "var(--bg-elevated)", borderRadius: 999, marginTop: 8, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${m.mean_completion_rate * 100}%`, background: name.includes("Adaptive") ? "var(--accent-default)" : "#52525b" }} />
                    </div>
                  </div>
                ))}
                <div className="card mono" style={{ fontSize: "0.82rem", color: "var(--text-secondary)" }}>
                  Duration MAE: {evalData.duration_mae_min}m · Recovery: {(evalData.rescheduling_recovery_rate * 100).toFixed(1)}% · p-value vs EDF: {evalData.stats_vs_edf.t_pvalue}
                </div>
              </div>
            )}
          </>
        )}
      </main>

      <aside className="right-panel">
        <div className="card">
          <div className="mono" style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Personal Pace &amp; Peak</div>
          <p style={{ marginTop: 8, fontSize: "0.88rem" }}>Peak Window: <strong>{insights.peak_window}</strong></p>
          <p style={{ marginTop: 4, fontSize: "0.88rem" }}>
            Completion Rate: <strong>{insights.completion_rate != null ? `${Math.round(insights.completion_rate * 100)}%` : "—"}</strong>
          </p>
        </div>
      </aside>
    </div>
  );
}
