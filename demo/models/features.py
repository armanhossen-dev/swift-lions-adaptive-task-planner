"""Feature engineering for historical task completion, delays, and interruptions."""

from __future__ import annotations

from typing import Dict, Any
import numpy as np
import pandas as pd

from simulator.user_simulator import CATEGORIES


def compute_user_features(history_df: pd.DataFrame) -> Dict[str, Any]:
    """Compute personal behavioral summary statistics from a user's history DataFrame."""
    if history_df.empty:
        return {
            "n_tasks": 0,
            "mean_ratio": 1.15,
            "recent_ratio": 1.15,
            "category_slowdown": {c: 1.10 for c in CATEGORIES},
            "interruption_by_hour": {},
            "completion_by_hour": {},
        }

    df = history_df.copy()
    df["ratio"] = df["actual_min"] / df["estimated_min"].clip(lower=1)
    df["on_time"] = pd.to_datetime(df["completed_at"]) <= pd.to_datetime(df["deadline"])
    df["had_interruption"] = (df["interruption_count"] > 0).astype(float)

    # Recency-weighted ratio (last 10 tasks weighted higher)
    recent_df = df.tail(10)
    recent_ratio = float(recent_df["ratio"].mean())

    cat_slowdown = {
        cat: float(grp["ratio"].mean())
        for cat, grp in df.groupby("category")
    }
    for c in CATEGORIES:
        cat_slowdown.setdefault(c, float(df["ratio"].mean()))

    intr_by_hour = {
        int(h): float(grp["had_interruption"].mean())
        for h, grp in df.groupby("hour_of_day")
    }
    comp_by_hour = {
        int(h): float(grp["on_time"].mean())
        for h, grp in df.groupby("hour_of_day")
    }

    return {
        "n_tasks": len(df),
        "mean_ratio": float(df["ratio"].mean()),
        "recent_ratio": recent_ratio,
        "category_slowdown": cat_slowdown,
        "interruption_by_hour": intr_by_hour,
        "completion_by_hour": comp_by_hour,
    }


def prepare_training_matrix(history_df: pd.DataFrame) -> tuple[np.ndarray, np.ndarray]:
    """Convert task history DataFrame into feature matrix X and target vector y (actual_min)."""
    cat_index = {c: i for i, c in enumerate(CATEGORIES)}
    df = history_df.copy()
    df["cat_id"] = df["category"].map(lambda c: cat_index.get(c, 0))
    df["ratio"] = df["actual_min"] / df["estimated_min"].clip(lower=1)
    df["rolling_ratio"] = df["ratio"].rolling(window=5, min_periods=1).mean().shift(1).fillna(1.1)

    X = df[["estimated_min", "cat_id", "priority", "hour_of_day", "day_of_week", "rolling_ratio"]].to_numpy(dtype=float)
    y = df["actual_min"].to_numpy(dtype=float)
    return X, y
