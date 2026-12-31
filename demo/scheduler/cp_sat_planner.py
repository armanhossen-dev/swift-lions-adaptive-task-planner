"""Google OR-Tools CP-SAT adaptive task scheduler."""

from __future__ import annotations

from typing import List, Dict, Any
from ortools.sat.python import cp_model

from models.predictors import BehaviorModel


class AdaptivePlanner:
    """Schedules tasks using ML P80 duration bounds, deadlines, priorities, and peak windows."""

    def __init__(self, behavior_model: BehaviorModel | None = None) -> None:
        self.model = behavior_model or BehaviorModel()

    def plan(
        self,
        tasks: List[Dict[str, Any]],
        day_start_min: int = 8 * 60,
        day_end_min: int = 23 * 60 + 59,
        use_p80_buffer: bool = True,
        use_peak_windows: bool = True,
    ) -> Dict[str, Any]:
        if not tasks or day_end_min - day_start_min < 10:
            return {"scheduled": [], "dropped": list(tasks)}

        cp = cp_model.CpModel()
        intervals = []
        task_vars = []
        objective_terms = []

        for idx, task in enumerate(tasks):
            est = int(task["estimated_min"])
            pred = self.model.predict_duration(
                estimated_min=est,
                category=task.get("category", "coding"),
                priority=int(task.get("priority", 2)),
                hour_of_day=max(8, day_start_min // 60),
            )
            planned_dur = int(round(pred["p80_min"] if use_p80_buffer else pred["p50_min"]))
            planned_dur = max(1, min(planned_dur, day_end_min - day_start_min))

            task_start_lb = max(day_start_min, int(task.get("earliest_start_min") or day_start_min))
            deadline = int(task["deadline_min"])
            if deadline > task_start_lb and est <= (deadline - task_start_lb) < planned_dur:
                planned_dur = max(1, deadline - task_start_lb)
            task_start_lb = min(task_start_lb, day_end_min - planned_dur)

            is_present = cp.NewBoolVar(f"present_{idx}")
            start = cp.NewIntVar(task_start_lb, day_end_min - planned_dur, f"start_{idx}")
            end = cp.NewIntVar(task_start_lb + planned_dur, day_end_min, f"end_{idx}")
            interval = cp.NewOptionalIntervalVar(start, planned_dur, end, is_present, f"iv_{idx}")

            intervals.append(interval)

            # Deadline lateness penalty (soft constraint so urgent tasks still schedule if tight)
            lateness = cp.NewIntVar(0, day_end_min, f"late_{idx}")
            cp.Add(lateness >= end - deadline).OnlyEnforceIf(is_present)
            cp.Add(lateness == 0).OnlyEnforceIf(is_present.Not())

            priority_weight = {1: 300, 2: 180, 3: 90}.get(int(task.get("priority", 2)), 150)

            # Reward scheduling high-priority tasks, penalize lateness
            objective_terms.append(is_present * priority_weight * 100)
            objective_terms.append(-lateness * 15)

            if use_peak_windows:
                # Encourage starting in productive hours by penalizing high interruption hours
                mid_hour = min(22, max(8, (day_start_min + day_end_min) // 120))
                prod_bonus = int(round(self.model.productive_window_score(mid_hour) * 40))
                objective_terms.append(is_present * prod_bonus)

            # Slight preference for earlier completion (tight packing)
            objective_terms.append(-start)

            task_vars.append((task, is_present, start, end, planned_dur, pred))

        cp.AddNoOverlap(intervals)
        cp.Maximize(sum(objective_terms))

        solver = cp_model.CpSolver()
        solver.parameters.max_time_in_seconds = 1.5
        status = solver.Solve(cp)

        scheduled: List[Dict[str, Any]] = []
        dropped: List[Dict[str, Any]] = []

        if status in (cp_model.OPTIMAL, cp_model.FEASIBLE):
            for task, is_present, start, end, planned_dur, pred in task_vars:
                if solver.Value(is_present):
                    s_val = int(solver.Value(start))
                    e_val = int(solver.Value(end))
                    scheduled.append(
                        {
                            **task,
                            "start_min": s_val,
                            "end_min": e_val,
                            "planned_min": planned_dur,
                            "p50_min": pred["p50_min"],
                            "p80_min": pred["p80_min"],
                            "status": task.get("status", "queued"),
                        }
                    )
                else:
                    dropped.append(task)
        else:
            dropped = list(tasks)

        scheduled.sort(key=lambda item: item["start_min"])
        return {"scheduled": scheduled, "dropped": dropped}
