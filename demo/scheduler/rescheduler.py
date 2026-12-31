"""Distraction-aware rescheduler: freezes completed tasks and re-solves remaining work."""

from __future__ import annotations

from typing import List, Dict, Any
from .cp_sat_planner import AdaptivePlanner


def reschedule_remaining(
    current_schedule: List[Dict[str, Any]],
    now_min: int,
    planner: AdaptivePlanner,
    day_end_min: int = 22 * 60,
    delay_extra_min: int = 0,
) -> Dict[str, Any]:
    """Freeze completed tasks, advance clock, and re-solve remaining tasks via CP-SAT."""
    frozen = [t for t in current_schedule if t.get("status") == "done"]
    remaining = [t for t in current_schedule if t.get("status") != "done"]

    old_starts = {t["task_id"]: t["start_min"] for t in remaining}
    effective_start = min(day_end_min - 15, now_min + delay_extra_min)

    re_solved = planner.plan(
        tasks=remaining,
        day_start_min=effective_start,
        day_end_min=day_end_min,
        use_p80_buffer=True,
    )

    moved_tasks: List[Dict[str, Any]] = []
    updated_remaining: List[Dict[str, Any]] = []

    for item in re_solved["scheduled"]:
        prev_start = old_starts.get(item["task_id"])
        if prev_start is not None and item["start_min"] != prev_start:
            item["status"] = "moved"
            moved_tasks.append(
                {
                    "task_id": item["task_id"],
                    "title": item.get("title", item["task_id"]),
                    "from_min": prev_start,
                    "to_min": item["start_min"],
                }
            )
        updated_remaining.append(item)

    combined = sorted(frozen + updated_remaining, key=lambda t: t["start_min"])
    return {
        "schedule": combined,
        "moved_tasks": moved_tasks,
        "dropped_tasks": re_solved["dropped"],
        "effective_start_min": effective_start,
    }
