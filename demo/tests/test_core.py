"""Unit and integration tests for simulator, ML models, OR-Tools planner, LLM, and FastAPI."""

import sys
from pathlib import Path
import pandas as pd
from fastapi.testclient import TestClient

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from simulator.user_simulator import TASK_SCHEMA, UserProfile, generate_user_history, generate_daily_tasks
from models.predictors import BehaviorModel
from scheduler.cp_sat_planner import AdaptivePlanner
from scheduler.rescheduler import reschedule_remaining
from llm.ollama_client import parse_natural_task, explain_reschedule
from backend import db
from backend.main import app


def test_simulator_schema_and_reproducibility():
    p = UserProfile("u1", pace="slow", peak_window="morning", interruption_level="low")
    df1 = generate_user_history(p, n_tasks=20, seed=42)
    df2 = generate_user_history(p, n_tasks=20, seed=42)
    assert list(df1.columns) == TASK_SCHEMA
    assert len(df1) == 20
    assert df1.equals(df2)


def test_cold_start_weight_and_quantile_order():
    pop = generate_user_history(UserProfile("pop"), n_tasks=40, seed=1)
    pers = generate_user_history(UserProfile("u1", pace="slow"), n_tasks=10, seed=2)
    model = BehaviorModel(cold_start_k=10.0).fit(pers, pop)
    assert abs(model.cold_start_weight() - 0.5) < 1e-6
    pred = model.predict_duration(45, "coding", 1, 10)
    assert pred["p80_min"] >= pred["p50_min"] >= 10.0


def test_cp_sat_non_overlap_and_reschedule():
    profile = UserProfile("u1")
    tasks = generate_daily_tasks(profile, n_tasks=4, seed=99)
    planner = AdaptivePlanner(BehaviorModel())
    plan = planner.plan(tasks)
    sched = plan["scheduled"]
    assert len(sched) >= 1
    for i in range(len(sched) - 1):
        assert sched[i]["end_min"] <= sched[i + 1]["start_min"]

    sched[0]["status"] = "done"
    res = reschedule_remaining(sched, now_min=sched[0]["end_min"], planner=planner, delay_extra_min=20)
    done_items = [t for t in res["schedule"] if t["status"] == "done"]
    assert len(done_items) == 1


def test_llm_fallback_parser_and_explainer():
    parsed = parse_natural_task("Finish OS assignment 60m by 6pm urgent")
    assert parsed.estimated_min == 60
    assert parsed.deadline_hour == 18
    assert parsed.priority == 1
    msg = explain_reschedule("interruption (+20m)", [{"title": "Lab", "from_min": 600, "to_min": 630}], [])
    assert "lab" in msg.lower()


def test_fastapi_endpoints(tmp_path, monkeypatch):
    test_db = tmp_path / "test.db"
    monkeypatch.setenv("ADAPTIVE_TASK_DB", str(test_db))
    db.init_db(test_db)

    client = TestClient(app)
    assert client.get("/health").status_code == 200

    r = client.post("/tasks/parse", json={"text": "Read research paper 45m by 5pm"})
    assert r.status_code == 200
    task_id = r.json()["task"]["task_id"]

    upd = client.put(f"/tasks/{task_id}", json={"priority": 1, "estimated_min": 50})
    assert upd.status_code == 200
    assert upd.json()["task"]["priority"] == 1
    assert upd.json()["task"]["estimated_min"] == 50

    sched_r = client.get("/schedule?day_start_min=540&day_end_min=1380")
    assert sched_r.status_code == 200
    assert len(sched_r.json()["scheduled"]) >= 1

    chk = client.post("/checkin", json={"task_id": task_id, "action": "done"})
    assert chk.status_code == 200
    assert chk.json()["rescheduled"] is False
    assert chk.json()["cold_start_w"] > 0.0

    ins = client.get("/insights")
    assert ins.status_code == 200
    assert ins.json()["completed_tasks"] == 1

    del_r = client.delete(f"/tasks/{task_id}")
    assert del_r.status_code == 200
    assert del_r.json()["deleted"] == task_id
