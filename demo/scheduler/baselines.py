"""Baseline schedulers: EDF, Priority-Based, and Fixed-Duration Rule-Based."""

from __future__ import annotations

from typing import List, Dict, Any


def _pack_sequential(
    ordered_tasks: List[Dict[str, Any]],
    day_start_min: int,
    day_end_min: int,
    fixed_buffer_min: int = 0,
) -> Dict[str, Any]:
    cursor = day_start_min
    scheduled: List[Dict[str, Any]] = []
    dropped: List[Dict[str, Any]] = []

    for task in ordered_tasks:
        dur = int(task["estimated_min"]) + fixed_buffer_min
        if cursor + dur <= day_end_min:
            scheduled.append(
                {
                    **task,
                    "start_min": cursor,
                    "end_min": cursor + dur,
                    "planned_min": dur,
                    "status": "queued",
                }
            )
            cursor += dur
        else:
            dropped.append(task)

    return {"scheduled": scheduled, "dropped": dropped}


def schedule_edf(
    tasks: List[Dict[str, Any]],
    day_start_min: int = 8 * 60,
    day_end_min: int = 22 * 60,
) -> Dict[str, Any]:
    """Earliest-Deadline-First baseline using raw user estimates."""
    ordered = sorted(tasks, key=lambda t: (t["deadline_min"], t["priority"]))
    return _pack_sequential(ordered, day_start_min, day_end_min, fixed_buffer_min=0)


def schedule_priority(
    tasks: List[Dict[str, Any]],
    day_start_min: int = 8 * 60,
    day_end_min: int = 22 * 60,
) -> Dict[str, Any]:
    """Priority-first baseline (1=High, 2=Medium, 3=Low) using raw estimates."""
    ordered = sorted(tasks, key=lambda t: (t["priority"], t["deadline_min"]))
    return _pack_sequential(ordered, day_start_min, day_end_min, fixed_buffer_min=0)


def schedule_fixed_rule(
    tasks: List[Dict[str, Any]],
    day_start_min: int = 8 * 60,
    day_end_min: int = 22 * 60,
    buffer_min: int = 15,
) -> Dict[str, Any]:
    """Fixed-duration rule-based baseline (adds constant +15m buffer to every task)."""
    ordered = sorted(tasks, key=lambda t: (t["deadline_min"], t["priority"]))
    return _pack_sequential(ordered, day_start_min, day_end_min, fixed_buffer_min=buffer_min)
