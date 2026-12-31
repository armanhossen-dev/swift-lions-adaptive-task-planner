"""Synthetic user and task history simulator for AdaptiveTask.ai."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import List, Dict, Any
import numpy as np
import pandas as pd

CATEGORIES = ["coding", "reading", "writing", "admin", "lab"]

TASK_SCHEMA = [
    "user_id",
    "task_id",
    "category",
    "priority",
    "estimated_min",
    "actual_min",
    "deadline",
    "scheduled_start",
    "actual_start",
    "completed_at",
    "interruption_count",
    "interruption_minutes",
    "hour_of_day",
    "day_of_week",
]

PACE_MULTIPLIERS = {"fast": 0.90, "normal": 1.15, "slow": 1.40}
PEAK_HOURS = {
    "morning": (8, 12),
    "afternoon": (13, 17),
    "night": (18, 22),
}
INTERRUPTION_RATES = {"low": 0.10, "medium": 0.25, "high": 0.45}


@dataclass(frozen=True)
class UserProfile:
    user_id: str
    pace: str = "normal"  # fast | normal | slow
    peak_window: str = "morning"  # morning | afternoon | night
    interruption_level: str = "medium"  # low | medium | high

    @property
    def pace_multiplier(self) -> float:
        return PACE_MULTIPLIERS[self.pace]

    @property
    def peak_range(self) -> tuple[int, int]:
        return PEAK_HOURS[self.peak_window]

    @property
    def base_interruption_prob(self) -> float:
        return INTERRUPTION_RATES[self.interruption_level]


def generate_default_profiles() -> List[UserProfile]:
    """Return representative profiles across pace, peak window, and interruption rate."""
    profiles = []
    idx = 1
    for pace in ("fast", "normal", "slow"):
        for peak in ("morning", "afternoon", "night"):
            for intr in ("low", "high"):
                profiles.append(
                    UserProfile(
                        user_id=f"sim_user_{idx:02d}",
                        pace=pace,
                        peak_window=peak,
                        interruption_level=intr,
                    )
                )
                idx += 1
    return profiles


def _category_factor(category: str) -> float:
    return {
        "coding": 1.25,
        "lab": 1.20,
        "writing": 1.12,
        "reading": 1.05,
        "admin": 0.95,
    }.get(category, 1.0)


def _is_in_peak(hour: int, profile: UserProfile) -> bool:
    start_h, end_h = profile.peak_range
    return start_h <= hour < end_h


def generate_user_history(
    profile: UserProfile,
    n_tasks: int = 80,
    seed: int = 42,
    start_date: str = "2026-10-01",
) -> pd.DataFrame:
    """Generate reproducible historical task records matching TASK_SCHEMA."""
    rng = np.random.default_rng(seed)
    base_dt = datetime.fromisoformat(f"{start_date}T08:00:00")
    records: List[Dict[str, Any]] = []

    for i in range(n_tasks):
        day_offset = i // 4
        hour_of_day = int(rng.integers(8, 21))
        scheduled_dt = base_dt + timedelta(days=day_offset, hours=hour_of_day - 8)
        category = str(rng.choice(CATEGORIES))
        priority = int(rng.choice([1, 2, 3], p=[0.35, 0.45, 0.20]))
        estimated_min = int(rng.choice([25, 30, 45, 60, 75, 90]))

        in_peak = _is_in_peak(hour_of_day, profile)
        peak_factor = 0.90 if in_peak else 1.15
        noise = float(rng.normal(1.0, 0.12))
        raw_duration = estimated_min * profile.pace_multiplier * _category_factor(category) * peak_factor * noise

        intr_prob = profile.base_interruption_prob * (0.55 if in_peak else 1.35)
        intr_count = int(rng.binomial(2, min(0.95, intr_prob)))
        intr_minutes = int(sum(rng.integers(8, 22, size=intr_count))) if intr_count > 0 else 0

        actual_min = max(10, int(round(raw_duration + intr_minutes)))
        start_delay = int(rng.integers(0, 15)) if not in_peak else int(rng.integers(0, 5))
        actual_start_dt = scheduled_dt + timedelta(minutes=start_delay)
        completed_dt = actual_start_dt + timedelta(minutes=actual_min)
        deadline_dt = scheduled_dt + timedelta(minutes=int(estimated_min * rng.uniform(1.1, 1.8)))

        records.append(
            {
                "user_id": profile.user_id,
                "task_id": f"{profile.user_id}_h_{i+1:04d}",
                "category": category,
                "priority": priority,
                "estimated_min": estimated_min,
                "actual_min": actual_min,
                "deadline": deadline_dt.isoformat(),
                "scheduled_start": scheduled_dt.isoformat(),
                "actual_start": actual_start_dt.isoformat(),
                "completed_at": completed_dt.isoformat(),
                "interruption_count": intr_count,
                "interruption_minutes": intr_minutes,
                "hour_of_day": hour_of_day,
                "day_of_week": scheduled_dt.weekday(),
            }
        )

    return pd.DataFrame(records, columns=TASK_SCHEMA)


def generate_daily_tasks(
    profile: UserProfile,
    n_tasks: int = 8,
    seed: int = 100,
    day_start_min: int = 8 * 60,
) -> List[Dict[str, Any]]:
    """Generate a day's pending task queue with realistic deadline pressure."""
    rng = np.random.default_rng(seed)
    tasks = []
    for i in range(n_tasks):
        est = int(rng.choice([30, 45, 60, 75]))
        # Realistic tight deadlines (1.5h to 7.5h from day start)
        deadline_offset = int(rng.integers(90, 450))
        tasks.append(
            {
                "task_id": f"task_{i+1:02d}",
                "title": f"Task {i+1}",
                "category": str(rng.choice(CATEGORIES)),
                "priority": int(rng.choice([1, 2, 3], p=[0.35, 0.45, 0.20])),
                "estimated_min": est,
                "deadline_min": day_start_min + deadline_offset,
            }
        )
    return tasks


def simulate_day_execution(
    scheduled_items: List[Dict[str, Any]],
    profile: UserProfile,
    seed: int = 200,
) -> Dict[str, Any]:
    """Simulate real execution of a planned schedule and return outcome metrics."""
    rng = np.random.default_rng(seed)
    completed_on_time = 0
    total_tasks = len(scheduled_items)
    adherent_slots = 0
    logs: List[Dict[str, Any]] = []

    current_time = scheduled_items[0]["start_min"] if scheduled_items else 8 * 60
    for item in scheduled_items:
        start_min = max(current_time, item["start_min"])
        hour = min(23, start_min // 60)
        in_peak = _is_in_peak(hour, profile)
        peak_factor = 0.90 if in_peak else 1.15
        noise = float(rng.normal(1.0, 0.10))

        intr_prob = profile.base_interruption_prob * (0.55 if in_peak else 1.35)
        intr_count = int(rng.binomial(1, min(0.95, intr_prob)))
        intr_min = int(rng.integers(10, 26)) if intr_count > 0 else 0

        actual_min = max(
            10,
            int(round(item["estimated_min"] * profile.pace_multiplier * _category_factor(item["category"]) * peak_factor * noise + intr_min)),
        )
        finish_min = start_min + actual_min
        on_time = finish_min <= item["deadline_min"]
        if on_time:
            completed_on_time += 1
        if abs(start_min - item["start_min"]) <= 15 and finish_min <= item["end_min"] + 10:
            adherent_slots += 1

        logs.append(
            {
                "task_id": item["task_id"],
                "planned_start": item["start_min"],
                "actual_start": start_min,
                "actual_min": actual_min,
                "finish_min": finish_min,
                "deadline_min": item["deadline_min"],
                "on_time": on_time,
                "interrupted": intr_count > 0,
                "interruption_minutes": intr_min,
            }
        )
        current_time = finish_min

    return {
        "completion_rate": completed_on_time / total_tasks if total_tasks else 0.0,
        "schedule_adherence": adherent_slots / total_tasks if total_tasks else 0.0,
        "completed_on_time": completed_on_time,
        "total_tasks": total_tasks,
        "logs": logs,
    }
