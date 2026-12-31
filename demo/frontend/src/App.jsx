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
  const [tasks, setTasks] = useState([]);
  const [insights, setInsights] = useState({ cold_start_w: 0, completion_rate: null, peak_window: "9:00 AM - 12:00 PM" });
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
      const [schedRes, insRes] = await Promise.all([
        fetch(`${API_URL}/schedule?day_start_min=${startMin}&day_end_min=${endMin}`),
        fetch(`${API_URL}/insights`),
      ]);
      const sched = await schedRes.json();
      const ins = await insRes.json();
      setTasks(sched.scheduled || []);
      setInsights(ins);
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

  return (
    <div className="shell">
      <aside className="sidebar">
        <div>
          <div className="brand">
            <span className="brand-dot" />
            <span>AdaptiveTask.ai</span>
          </div>
          <div className="nav-item active">Today&apos;s Plan</div>
          <div className="nav-item">Task History</div>
          <div className="nav-item">Behavioral Insights</div>
          <div className="nav-item">Evaluation &amp; Baselines</div>
        </div>
        <div className="card">
          <div className="mono" style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>Cold-Start Blend</div>
          <div className="mono" style={{ fontSize: "1.05rem", marginTop: 4 }}>w = {insights.cold_start_w ?? 0}</div>
        </div>
      </aside>

      <main className="main">
        <h1 style={{ fontSize: "1.6rem", fontWeight: 700 }}>Daily Adaptive Schedule</h1>
        <p style={{ color: "var(--text-secondary)", fontSize: "0.92rem" }}>
          Personalized via ML duration bounds &amp; Google OR-Tools CP-SAT.
        </p>

        <form onSubmit={handleAdd} style={{ margin: "16px 0 20px", display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", gap: 10 }}>
            <input
              className="task-input"
              value={nlText}
              onChange={(e) => setNlText(e.target.value)}
              placeholder="Add a task... e.g., Study OS video"
            />
            <button className="btn btn-primary" type="submit">Schedule with AI</button>
          </div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <label className="mono" style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.75rem", color: "var(--text-secondary)" }}>
              From
              <input type="time" className="task-input" style={{ width: 112, flex: "none", padding: "6px 8px" }} value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            </label>
            <label className="mono" style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.75rem", color: "var(--text-secondary)" }}>
              To
              <input type="time" className="task-input" style={{ width: 112, flex: "none", padding: "6px 8px" }} value={endTime} onChange={(e) => setEndTime(e.target.value)} />
            </label>
            <label className="mono" style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.75rem", color: "var(--text-secondary)" }}>
              Est(m)
              <input type="number" min="10" max="360" step="5" className="task-input" style={{ width: 72, flex: "none", padding: "6px 8px" }} value={estimatedMin} onChange={(e) => setEstimatedMin(e.target.value)} />
            </label>
            <label className="mono" style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.75rem", color: "var(--text-secondary)" }}>
              Importance
              <select className="task-input" style={{ width: 118, flex: "none", padding: "6px 8px" }} value={priority} onChange={(e) => setPriority(e.target.value)}>
                <option value={1}>High (1)</option>
                <option value={2}>Medium (2)</option>
                <option value={3}>Low (3)</option>
              </select>
            </label>
            <label className="mono" style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.75rem", color: "var(--text-secondary)" }}>
              Type
              <select className="task-input" style={{ width: 105, flex: "none", padding: "6px 8px" }} value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="coding">coding</option>
                <option value="reading">reading</option>
                <option value="writing">writing</option>
                <option value="lab">lab</option>
                <option value="admin">admin</option>
              </select>
            </label>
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
