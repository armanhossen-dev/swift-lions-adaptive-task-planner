"""Reproducible multi-seed evaluation, ablations, statistical tests, and Matplotlib charts."""

from __future__ import annotations

import json
import sys
from pathlib import Path
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from scipy import stats

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from simulator.user_simulator import (
    UserProfile,
    generate_default_profiles,
    generate_user_history,
    generate_daily_tasks,
    simulate_day_execution,
)
from models.predictors import BehaviorModel
from scheduler.baselines import schedule_edf, schedule_priority, schedule_fixed_rule
from scheduler.cp_sat_planner import AdaptivePlanner
from scheduler.rescheduler import reschedule_remaining


def run_experiments(seeds: tuple[int, ...] = (10, 20, 30)) -> dict:
    profiles = generate_default_profiles()[:6]  # 6 diverse profiles x 3 seeds = 18 runs
    pop_df = generate_user_history(UserProfile("pop", pace="normal"), n_tasks=100, seed=1)

    methods = {
        "Adaptive Agent (Full)": [],
        "Priority-Based": [],
        "EDF": [],
        "Rule-Based (+15m)": [],
        "Ablation: No History": [],
        "Ablation: No P80 Buffer": [],
    }
    recovery_rates = []
    mae_errors = []

    for profile in profiles:
        hist_df = generate_user_history(profile, n_tasks=60, seed=7)
        full_model = BehaviorModel(cold_start_k=10.0).fit(hist_df, pop_df)
        no_hist_model = BehaviorModel(cold_start_k=10.0).fit(pd.DataFrame(), pop_df)

        full_planner = AdaptivePlanner(full_model)
        no_hist_planner = AdaptivePlanner(no_hist_model)

        # Measure duration prediction MAE on last 10 historical tasks
        for _, row in hist_df.tail(10).iterrows():
            pred = full_model.predict_duration(
                int(row["estimated_min"]), row["category"], int(row["priority"]), int(row["hour_of_day"])
            )
            mae_errors.append(abs(pred["p50_min"] - float(row["actual_min"])))

        for seed in seeds:
            tasks = generate_daily_tasks(profile, n_tasks=8, seed=seed)

            plans = {
                "Adaptive Agent (Full)": full_planner.plan(tasks, use_p80_buffer=True, use_peak_windows=True)["scheduled"],
                "Priority-Based": schedule_priority(tasks)["scheduled"],
                "EDF": schedule_edf(tasks)["scheduled"],
                "Rule-Based (+15m)": schedule_fixed_rule(tasks)["scheduled"],
                "Ablation: No History": no_hist_planner.plan(tasks, use_p80_buffer=True)["scheduled"],
                "Ablation: No P80 Buffer": full_planner.plan(tasks, use_p80_buffer=False)["scheduled"],
            }

            for name, sched in plans.items():
                outcome = simulate_day_execution(sched, profile, seed=seed + 500)
                methods[name].append(outcome["completion_rate"])

            # Mid-day interruption recovery test on Adaptive Agent
            full_sched = plans["Adaptive Agent (Full)"]
            if len(full_sched) >= 3:
                full_sched[0]["status"] = "done"
                res = reschedule_remaining(
                    full_sched,
                    now_min=full_sched[0]["end_min"],
                    planner=full_planner,
                    delay_extra_min=25,
                )
                rec_outcome = simulate_day_execution(res["schedule"], profile, seed=seed + 900)
                recovery_rates.append(rec_outcome["completion_rate"])

    summary = {
        name: {
            "mean_completion_rate": round(float(np.mean(vals)), 4),
            "std": round(float(np.std(vals)), 4),
        }
        for name, vals in methods.items()
    }

    # Paired t-test & Wilcoxon: Adaptive Agent vs EDF
    a_vals = np.array(methods["Adaptive Agent (Full)"])
    edf_vals = np.array(methods["EDF"])
    t_stat, t_p = stats.ttest_rel(a_vals, edf_vals)
    try:
        w_stat, w_p = stats.wilcoxon(a_vals, edf_vals)
    except ValueError:
        w_stat, w_p = 0.0, 1.0

    results = {
        "n_runs_per_method": len(a_vals),
        "summary": summary,
        "duration_mae_min": round(float(np.mean(mae_errors)), 2),
        "rescheduling_recovery_rate": round(float(np.mean(recovery_rates)), 4) if recovery_rates else 0.0,
        "stats_vs_edf": {
            "t_stat": round(float(t_stat), 4),
            "t_pvalue": round(float(t_p), 6),
            "wilcoxon_pvalue": round(float(w_p), 6),
        },
    }

    out_dir = Path(__file__).resolve().parent
    (out_dir / "results.json").write_text(json.dumps(results, indent=2))

    # Chart 1: Baseline Comparison
    baseline_names = ["Adaptive Agent (Full)", "Priority-Based", "EDF", "Rule-Based (+15m)"]
    baseline_scores = [summary[n]["mean_completion_rate"] * 100 for n in baseline_names]
    fig, ax = plt.subplots(figsize=(8, 4.5))
    colors = ["#5b5bf0", "#52525b", "#52525b", "#52525b"]
    ax.barh(baseline_names[::-1], baseline_scores[::-1], color=colors[::-1])
    ax.set_xlabel("Task Completion Rate (%)")
    ax.set_title("AdaptiveTask.ai vs. Baseline Schedulers")
    ax.set_xlim(0, 100)
    for i, v in enumerate(baseline_scores[::-1]):
        ax.text(v + 1.5, i, f"{v:.1f}%", va="center", fontsize=9)
    plt.tight_layout()
    plt.savefig(out_dir / "baseline_comparison.png", dpi=150)
    plt.close(fig)

    # Chart 2: Ablation Study
    ablation_names = ["Adaptive Agent (Full)", "Ablation: No P80 Buffer", "Ablation: No History"]
    ablation_scores = [summary[n]["mean_completion_rate"] * 100 for n in ablation_names]
    fig, ax = plt.subplots(figsize=(8, 3.8))
    ax.barh(ablation_names[::-1], ablation_scores[::-1], color=["#3f3f46", "#6366f1", "#5b5bf0"])
    ax.set_xlabel("Task Completion Rate (%)")
    ax.set_title("Ablation Study: Impact of History & P80 Buffers")
    ax.set_xlim(0, 100)
    for i, v in enumerate(ablation_scores[::-1]):
        ax.text(v + 1.5, i, f"{v:.1f}%", va="center", fontsize=9)
    plt.tight_layout()
    plt.savefig(out_dir / "ablation_study.png", dpi=150)
    plt.close(fig)

    # Chart 3: Cold-Start Learning Curve (w = n / (n + k) & Duration MAE vs n)
    n_values = [0, 5, 10, 20, 35, 50]
    k_val = 10
    weights = [round(n / (n + k_val), 3) for n in n_values]
    cold_maes = []
    pop_df = pd.concat(
        [generate_user_history(p, n_tasks=20, seed=99 + i) for i, p in enumerate(generate_default_profiles())],
        ignore_index=True,
    )
    test_df = generate_user_history(
        generate_default_profiles()[2],
        n_tasks=70,
        seed=777,
    )
    train_pool, eval_df = test_df.iloc[:50], test_df.iloc[50:]
    for n in n_values:
        m = BehaviorModel(cold_start_k=float(k_val))
        m.fit(train_pool.iloc[:n], pop_df)
        preds = [
            m.predict_duration(
                estimated_min=int(r["estimated_min"]),
                category=str(r["category"]),
                priority=int(r["priority"]),
                hour_of_day=int(r["hour_of_day"]),
                day_of_week=int(r["day_of_week"]),
            )["p50_min"]
            for _, r in eval_df.iterrows()
        ]
        cold_maes.append(round(float(np.mean(np.abs(np.array(preds) - eval_df["actual_min"].values))), 2))

    fig, ax1 = plt.subplots(figsize=(8, 4.2))
    ax1.plot(n_values, cold_maes, marker="o", color="#5b5bf0", linewidth=2.2, label="Duration MAE (min)")
    ax1.set_xlabel("Personal History Size (n completed tasks)")
    ax1.set_ylabel("Duration Prediction MAE (min)", color="#5b5bf0")
    ax1.tick_params(axis="y", labelcolor="#5b5bf0")
    ax2 = ax1.twinx()
    ax2.plot(n_values, [w * 100 for w in weights], marker="s", linestyle="--", color="#34d399", linewidth=2, label="Personal Weight w (%)")
    ax2.set_ylabel("Personal Weight w = n/(n+10) (%)", color="#34d399")
    ax2.tick_params(axis="y", labelcolor="#34d399")
    ax2.set_ylim(0, 100)
    plt.title("Cold-Start Adaptation Curve: Population Prior → Personal History")
    fig.tight_layout()
    plt.savefig(out_dir / "cold_start_curve.png", dpi=150)
    plt.close(fig)

    results["cold_start_curve"] = {"n": n_values, "w": weights, "mae_min": cold_maes}
    (out_dir / "results.json").write_text(json.dumps(results, indent=2))

    return results


if __name__ == "__main__":
    res = run_experiments()
    print(json.dumps(res, indent=2))
