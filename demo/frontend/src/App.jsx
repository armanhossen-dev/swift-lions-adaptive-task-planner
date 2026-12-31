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

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [insights, setInsights] = useState({ cold_start_w: 0, completion_rate: null, peak_window: "9:00 AM - 12:00 PM" });
  const [nlText, setNlText] = useState("");
  const [endTime, setEndTime] = useState("23:59");
  const [banner, setBanner] = useState("");

  async function refresh() {
    try {
      const startMin = nowMinutes();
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
  }, [endTime]);

  async function handleAdd(e) {
    e.preventDefault();
    if (!nlText.trim()) return;
    await fetch(`${API_URL}/tasks/parse`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: nlText, end_time_min: parseTimeToMin(endTime) }),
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

        <form className="task-form" onSubmit={handleAdd}>
          <input
            className="task-input"
            value={nlText}
            onChange={(e) => setNlText(e.target.value)}
            placeholder="Add a task naturally... e.g., Finish OS assignment 60m by 6pm"
          />
          <label className="mono" style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.78rem", color: "var(--text-secondary)" }}>
            End
            <input
              type="time"
              className="task-input"
              style={{ width: 120, flex: "none" }}
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              aria-label="Available until end time"
            />
          </label>
          <button className="btn btn-primary" type="submit">Schedule with AI</button>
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
              <div>
                <div style={{ fontWeight: 600 }}>{t.title}</div>
                <div className="mono" style={{ fontSize: "0.78rem", color: "var(--text-secondary)" }}>
                  {fmtTime(t.start_min)} – {fmtTime(t.end_min)} · Est {t.estimated_min}m → P80 {t.p80_min ?? t.planned_min}m
                </div>
              </div>
              {t.status !== "done" && (
                <div className="actions">
                  <button className="btn" onClick={() => handleCheckin(t.task_id, "done")}>Done</button>
                  <button className="btn" onClick={() => handleCheckin(t.task_id, "delay")}>+20m Delay</button>
                  <button className="btn" onClick={() => handleCheckin(t.task_id, "interrupted")}>Interrupted</button>
                </div>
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
