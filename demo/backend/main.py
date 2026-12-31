"""FastAPI application for AdaptiveTask.ai prototype."""

from __future__ import annotations

from datetime import datetime, timedelta
import json
from pathlib import Path
import uuid
from typing import Optional
import pandas as pd
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from simulator.user_simulator import UserProfile, generate_user_history
from models.predictors import BehaviorModel
from scheduler.cp_sat_planner import AdaptivePlanner
from scheduler.rescheduler import reschedule_remaining
from llm.ollama_client import parse_natural_task, explain_reschedule, get_ollama_status, pull_ollama_model, get_pull_progress
from backend.db import init_db, list_tasks, upsert_task, delete_task, log_event

app = FastAPI(title="AdaptiveTask.ai API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Bootstrap population + sample user model at startup
_pop_df = generate_user_history(UserProfile("pop_prior", pace="normal"), n_tasks=60, seed=1)
_model = BehaviorModel(cold_start_k=10.0).fit(pd.DataFrame(), _pop_df)
_planner = AdaptivePlanner(_model)


def _refit_from_db() -> None:
    """Closed-loop feedback: re-fit BehaviorModel from completed SQLite tasks."""
    done_rows = [t for t in list_tasks() if t.get("status") == "done" and t.get("actual_min")]
    if not done_rows:
        _model.fit(pd.DataFrame(), _pop_df)
        return

    now = datetime.now()
    records = []
    for t in done_rows:
        start_min = int(t.get("start_min") or 9 * 60)
        sched_dt = now.replace(hour=min(23, start_min // 60), minute=start_min % 60, second=0, microsecond=0)
        actual_min = int(t["actual_min"])
        dl_min = int(t.get("deadline_min") or 23 * 60 + 59)
        dl_dt = now.replace(hour=min(23, dl_min // 60), minute=dl_min % 60, second=0, microsecond=0)
        records.append({
            "user_id": "live_user",
            "task_id": t["task_id"],
            "category": t.get("category", "coding"),
            "priority": int(t.get("priority", 2)),
            "estimated_min": int(t["estimated_min"]),
            "actual_min": actual_min,
            "deadline": dl_dt.isoformat(),
            "scheduled_start": sched_dt.isoformat(),
            "actual_start": sched_dt.isoformat(),
            "completed_at": (sched_dt + timedelta(minutes=actual_min)).isoformat(),
            "interruption_count": int(t.get("interruption_count", 0)),
            "interruption_minutes": int(t.get("interruption_minutes", 0)),
            "hour_of_day": sched_dt.hour,
            "day_of_week": sched_dt.weekday(),
        })
    _model.fit(pd.DataFrame(records), _pop_df)


@app.on_event("startup")
def startup() -> None:
    init_db()
    _refit_from_db()


class TaskCreate(BaseModel):
    title: str = Field(..., min_length=1)
    category: str = "coding"
    priority: int = Field(default=2, ge=1, le=3)
    estimated_min: int = Field(default=45, ge=1, le=360)
    earliest_start_min: Optional[int] = Field(default=None, ge=0, le=23 * 60 + 59)
    deadline_min: int = Field(default=23 * 60 + 59, ge=8 * 60, le=23 * 60 + 59)


class TaskUpdate(BaseModel):
    title: Optional[str] = Field(default=None, min_length=1)
    category: Optional[str] = None
    priority: Optional[int] = Field(default=None, ge=1, le=3)
    estimated_min: Optional[int] = Field(default=None, ge=1, le=360)
    earliest_start_min: Optional[int] = Field(default=None, ge=0, le=23 * 60 + 59)
    deadline_min: Optional[int] = Field(default=None, ge=0, le=23 * 60 + 59)
    status: Optional[str] = None


class NaturalTaskInput(BaseModel):
    text: str = Field(..., min_length=1)
    model: str = "nemotron-mini"
    category: Optional[str] = None
    priority: Optional[int] = Field(default=None, ge=1, le=3)
    estimated_min: Optional[int] = Field(default=None, ge=1, le=360)
    start_time_min: Optional[int] = Field(default=None, ge=0, le=23 * 60 + 59)
    end_time_min: Optional[int] = Field(default=None, ge=0, le=23 * 60 + 59)


class CheckinInput(BaseModel):
    task_id: str
    action: str  # done | delay | interrupted
    delay_min: int = 20
    interruption_category: Optional[str] = None
    now_min: Optional[int] = None
    day_end_min: int = 23 * 60 + 59


class ReplanInput(BaseModel):
    now_min: Optional[int] = None
    day_end_min: int = 23 * 60 + 59
    reason: str = "manual replan"
    delay_extra_min: int = 0


def _current_minutes() -> int:
    now = datetime.now()
    return now.hour * 60 + now.minute


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/tasks")
def create_task(payload: TaskCreate):
    task = {
        "task_id": f"t_{uuid.uuid4().hex[:8]}",
        "title": payload.title,
        "category": payload.category,
        "priority": payload.priority,
        "estimated_min": payload.estimated_min,
        "earliest_start_min": payload.earliest_start_min,
        "deadline_min": payload.deadline_min,
        "status": "queued",
    }
    upsert_task(task)
    return {"task": task}


@app.put("/tasks/{task_id}")
def update_task(task_id: str, payload: TaskUpdate):
    tasks = list_tasks()
    target = next((t for t in tasks if t["task_id"] == task_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Task not found")

    updates = payload.model_dump(exclude_none=True)
    target.update(updates)
    upsert_task(target)
    log_event("edit", f"Updated '{target['title']}'")
    return {"task": target}


@app.delete("/tasks/{task_id}")
def remove_task(task_id: str):
    if not delete_task(task_id):
        raise HTTPException(status_code=404, detail="Task not found")
    log_event("delete", f"Removed task {task_id}")
    return {"deleted": task_id}


@app.post("/tasks/parse")
def parse_task_endpoint(payload: NaturalTaskInput):
    parsed = parse_natural_task(payload.text, model=payload.model)
    deadline_min = payload.end_time_min if payload.end_time_min is not None else min(23 * 60 + 59, parsed.deadline_hour * 60)
    task = {
        "task_id": f"t_{uuid.uuid4().hex[:8]}",
        "title": parsed.title,
        "category": payload.category or parsed.category,
        "priority": payload.priority or parsed.priority,
        "estimated_min": payload.estimated_min or parsed.estimated_min,
        "earliest_start_min": payload.start_time_min,
        "deadline_min": deadline_min,
        "status": "queued",
    }
    upsert_task(task)
    return {"parsed": parsed.model_dump(), "task": task}


@app.get("/schedule")
def get_schedule(day_start_min: Optional[int] = None, day_end_min: int = 23 * 60 + 59, use_p80_buffer: bool = False):
    tasks = list_tasks()
    done_tasks = [t for t in tasks if t["status"] == "done"]
    pending = [t for t in tasks if t["status"] != "done"]

    if not pending:
        return {"scheduled": done_tasks, "dropped": [], "cold_start_w": _model.cold_start_weight()}

    base_start = day_start_min if day_start_min is not None else _current_minutes()
    max_done_end = max((t.get("end_min") or 0 for t in done_tasks), default=0)
    effective_start = max(base_start, max_done_end)

    plan = _planner.plan(pending, day_start_min=effective_start, day_end_min=day_end_min, use_p80_buffer=use_p80_buffer)
    for item in plan["scheduled"]:
        upsert_task(item)

    combined = sorted(done_tasks + plan["scheduled"], key=lambda t: t["start_min"] or 0)
    return {
        "scheduled": combined,
        "dropped": plan["dropped"],
        "cold_start_w": _model.cold_start_weight(),
        "effective_start_min": effective_start,
    }


@app.post("/checkin")
def checkin_task(payload: CheckinInput):
    tasks = list_tasks()
    target = next((t for t in tasks if t["task_id"] == payload.task_id), None)
    if not target:
        raise HTTPException(status_code=404, detail="Task not found")

    if payload.action == "done":
        now_val = payload.now_min if payload.now_min is not None else _current_minutes()
        start_val = int(target.get("start_min") or now_val)
        actual_min = max(1, now_val - start_val)
        deadline_val = int(target.get("deadline_min") or target.get("end_min") or now_val)
        time_diff_min = now_val - deadline_val
        abs_diff = abs(time_diff_min)
        diff_str = f"{abs_diff // 60}h {abs_diff % 60}m" if abs_diff >= 60 else f"{abs_diff}m"
        if time_diff_min < 0:
            timing_label = f"{diff_str} early"
        elif time_diff_min > 0:
            timing_label = f"{diff_str} late"
        else:
            timing_label = "on time"

        target["status"] = "done"
        target["actual_min"] = actual_min
        target["end_min"] = now_val
        upsert_task(target)
        _refit_from_db()
        w_pct = int(round(_model.cold_start_weight() * 100))
        log_event("checkin", f"Completed {target['title']} in {actual_min}m ({timing_label})")
        return {
            "task": target,
            "rescheduled": False,
            "actual_min": actual_min,
            "time_diff_min": time_diff_min,
            "timing_label": timing_label,
            "cold_start_w": round(_model.cold_start_weight(), 2),
            "explanation": f"Completed \"{target['title']}\" in {actual_min}m ({timing_label}) · Personal learning: {w_pct}%",
        }

    if payload.action in ("delay", "interrupted"):
        cat = (payload.interruption_category or "general").strip().lower()
        if payload.action == "interrupted":
            target["interruption_count"] = int(target.get("interruption_count", 0)) + 1
            target["interruption_minutes"] = int(target.get("interruption_minutes", 0)) + payload.delay_min
            log_event("interruption", f"{cat}|{payload.delay_min}|{target['title']}")
        target["status"] = "interrupted" if payload.action == "interrupted" else "queued"
        upsert_task(target)

        now_val = payload.now_min if payload.now_min is not None else _current_minutes()
        res = reschedule_remaining(
            current_schedule=list_tasks(),
            now_min=now_val,
            planner=_planner,
            day_end_min=payload.day_end_min,
            delay_extra_min=payload.delay_min,
        )
        for item in res["schedule"]:
            upsert_task(item)

        reason_label = f"{payload.action} ({cat}, +{payload.delay_min}m)" if payload.action == "interrupted" else f"{payload.action} (+{payload.delay_min}m)"
        explanation = explain_reschedule(
            reason=reason_label,
            moved_tasks=res["moved_tasks"],
            dropped_tasks=res["dropped_tasks"],
        )
        log_event("replan", explanation)
        return {
            "rescheduled": True,
            "schedule": res["schedule"],
            "moved_tasks": res["moved_tasks"],
            "dropped_tasks": res["dropped_tasks"],
            "explanation": explanation,
        }

    raise HTTPException(status_code=400, detail="Invalid action; expected done, delay, or interrupted")


@app.post("/replan")
def replan_endpoint(payload: ReplanInput):
    now_val = payload.now_min if payload.now_min is not None else _current_minutes()
    res = reschedule_remaining(
        current_schedule=list_tasks(),
        now_min=now_val,
        planner=_planner,
        day_end_min=payload.day_end_min,
        delay_extra_min=payload.delay_extra_min,
    )
    for item in res["schedule"]:
        upsert_task(item)
    explanation = explain_reschedule(payload.reason, res["moved_tasks"], res["dropped_tasks"])
    return {
        "schedule": res["schedule"],
        "moved_tasks": res["moved_tasks"],
        "dropped_tasks": res["dropped_tasks"],
        "explanation": explanation,
    }


@app.get("/insights")
def get_insights():
    tasks = list_tasks()
    done = [t for t in tasks if t["status"] == "done"]
    total = len(tasks)
    on_time = sum(1 for t in done if (t.get("end_min") or 0) <= t["deadline_min"])
    early_count = sum(1 for t in done if (t.get("end_min") or 0) < t["deadline_min"])
    late_count = sum(1 for t in done if (t.get("end_min") or 0) > t["deadline_min"])
    avg_actual = round(sum(int(t.get("actual_min") or 0) for t in done) / len(done), 1) if done else None
    n_learned = _model.user_features.get("n_tasks", 0)
    personal_pace = (
        round(float(_model.user_features.get("avg_duration_ratio", _model.population_ratio)), 2)
        if n_learned > 0
        else round(_model.population_ratio, 2)
    )
    return {
        "total_tasks": total,
        "completed_tasks": len(done),
        "on_time_count": on_time,
        "early_count": early_count,
        "late_count": late_count,
        "avg_actual_min": avg_actual,
        "completion_rate": round(on_time / len(done), 3) if done else None,
        "cold_start_w": _model.cold_start_weight(),
        "population_ratio": round(_model.population_ratio, 2),
        "personal_pace": personal_pace,
        "peak_window": "9:00 AM - 12:00 PM",
    }


class ModelPullInput(BaseModel):
    model: str = Field(..., min_length=1)


@app.get("/models/status")
def models_status():
    return get_ollama_status()


@app.post("/models/pull")
def models_pull(payload: ModelPullInput):
    return pull_ollama_model(payload.model)


@app.get("/models/pull/status")
def models_pull_status(model: Optional[str] = None):
    return get_pull_progress(model)


@app.get("/evaluation")
def get_evaluation():
    results_path = Path(__file__).resolve().parent.parent / "experiments" / "results.json"
    if not results_path.exists():
        return {"available": False}
    return {"available": True, **json.loads(results_path.read_text())}
