"""ML behavior predictors (Gradient Boosting + Quantile Regression) and cold-start blending."""

from __future__ import annotations

from typing import Dict, Any
import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingRegressor

from simulator.user_simulator import CATEGORIES
from .features import compute_user_features, prepare_training_matrix


class BehaviorModel:
    """Predicts P50/P80 task durations, interruption risk, and productive windows."""

    def __init__(self, cold_start_k: float = 10.0) -> None:
        self.cold_start_k = cold_start_k
        self.p50_model = GradientBoostingRegressor(
            loss="quantile", alpha=0.50, n_estimators=60, max_depth=3, random_state=42
        )
        self.p80_model = GradientBoostingRegressor(
            loss="quantile", alpha=0.80, n_estimators=60, max_depth=3, random_state=42
        )
        self.is_trained = False
        self.population_ratio = 1.18
        self.population_intr_prob = 0.22
        self.user_features: Dict[str, Any] = compute_user_features(pd.DataFrame())
        self.cat_index = {c: i for i, c in enumerate(CATEGORIES)}

    def fit(self, personal_df: pd.DataFrame, population_df: pd.DataFrame | None = None) -> "BehaviorModel":
        """Fit population priors and personal quantile models when enough personal data exists."""
        if population_df is not None and not population_df.empty:
            pop_ratios = population_df["actual_min"] / population_df["estimated_min"].clip(lower=1)
            self.population_ratio = float(pop_ratios.mean())
            self.population_intr_prob = float((population_df["interruption_count"] > 0).mean())

        self.user_features = compute_user_features(personal_df)

        train_df = personal_df if len(personal_df) >= 12 else (
            pd.concat([population_df, personal_df], ignore_index=True)
            if population_df is not None and not population_df.empty
            else personal_df
        )

        if len(train_df) >= 8:
            X, y = prepare_training_matrix(train_df)
            self.p50_model.fit(X, y)
            self.p80_model.fit(X, y)
            self.is_trained = True
        return self

    def cold_start_weight(self) -> float:
        """Return w = n / (n + k) controlling personal vs population blend."""
        n = self.user_features["n_tasks"]
        return float(n / (n + self.cold_start_k))

    def predict_duration(
        self,
        estimated_min: int,
        category: str,
        priority: int,
        hour_of_day: int,
        day_of_week: int = 1,
    ) -> Dict[str, float]:
        """Predict P50 and P80 duration in minutes using cold-start blending."""
        w = self.cold_start_weight()
        pop_p50 = estimated_min * self.population_ratio
        pop_p80 = estimated_min * self.population_ratio * 1.18

        if self.is_trained:
            row = np.array(
                [[
                    float(estimated_min),
                    float(self.cat_index.get(category, 0)),
                    float(priority),
                    float(hour_of_day),
                    float(day_of_week),
                    float(self.user_features["recent_ratio"]),
                ]],
                dtype=float,
            )
            pers_p50 = float(self.p50_model.predict(row)[0])
            pers_p80 = float(max(pers_p50, self.p80_model.predict(row)[0]))
        else:
            cat_ratio = self.user_features["category_slowdown"].get(category, self.population_ratio)
            pers_p50 = estimated_min * cat_ratio
            pers_p80 = pers_p50 * 1.18

        p50 = max(10.0, w * pers_p50 + (1.0 - w) * pop_p50)
        p80 = max(p50, w * pers_p80 + (1.0 - w) * pop_p80)
        return {
            "p50_min": round(p50, 1),
            "p80_min": round(p80, 1),
            "cold_start_w": round(w, 3),
        }

    def interruption_probability(self, hour_of_day: int) -> float:
        """Predict interruption probability for a given hour using cold-start blend."""
        w = self.cold_start_weight()
        personal = self.user_features["interruption_by_hour"].get(hour_of_day, self.population_intr_prob)
        return round(w * personal + (1.0 - w) * self.population_intr_prob, 3)

    def productive_window_score(self, hour_of_day: int) -> float:
        """Score [0, 1] indicating how productive an hour is for this user."""
        w = self.cold_start_weight()
        comp = self.user_features["completion_by_hour"].get(hour_of_day, 0.70)
        intr = self.interruption_probability(hour_of_day)
        personal_score = max(0.0, min(1.0, comp * (1.0 - 0.5 * intr)))
        return round(w * personal_score + (1.0 - w) * 0.70, 3)
