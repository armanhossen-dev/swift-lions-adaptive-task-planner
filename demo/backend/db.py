"""SQLite persistence layer for AdaptiveTask.ai prototype."""

from __future__ import annotations

import os
import sqlite3
from pathlib import Path
from typing import List, Dict, Any

DEFAULT_DB_PATH = Path(__file__).resolve().parent.parent / "adaptive_task.db"


def get_connection(db_path: str | Path | None = None) -> sqlite3.Connection:
    path = str(db_path or os.environ.get("ADAPTIVE_TASK_DB", DEFAULT_DB_PATH))
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    return conn


def init_db(db_path: str | Path | None = None) -> None:
    with get_connection(db_path) as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS tasks (
                task_id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                category TEXT NOT NULL,
                priority INTEGER NOT NULL,
                estimated_min INTEGER NOT NULL,
                earliest_start_min INTEGER,
                deadline_min INTEGER NOT NULL,
                start_min INTEGER,
                end_min INTEGER,
                planned_min INTEGER,
                p50_min REAL,
                p80_min REAL,
                status TEXT NOT NULL DEFAULT 'queued',
                actual_min INTEGER,
                interruption_count INTEGER NOT NULL DEFAULT 0,
                interruption_minutes INTEGER NOT NULL DEFAULT 0
            )
            """
        )
        cols = [r["name"] for r in conn.execute("PRAGMA table_info(tasks)").fetchall()]
        if "earliest_start_min" not in cols:
            conn.execute("ALTER TABLE tasks ADD COLUMN earliest_start_min INTEGER")
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                event_type TEXT NOT NULL,
                message TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        conn.commit()


def list_tasks(db_path: str | Path | None = None) -> List[Dict[str, Any]]:
    with get_connection(db_path) as conn:
        rows = conn.execute("SELECT * FROM tasks ORDER BY COALESCE(start_min, 9999), deadline_min").fetchall()
        return [dict(r) for r in rows]


def upsert_task(task: Dict[str, Any], db_path: str | Path | None = None) -> None:
    with get_connection(db_path) as conn:
        conn.execute(
            """
            INSERT INTO tasks (
                task_id, title, category, priority, estimated_min, earliest_start_min, deadline_min,
                start_min, end_min, planned_min, p50_min, p80_min, status,
                actual_min, interruption_count, interruption_minutes
            ) VALUES (
                :task_id, :title, :category, :priority, :estimated_min, :earliest_start_min, :deadline_min,
                :start_min, :end_min, :planned_min, :p50_min, :p80_min, :status,
                :actual_min, :interruption_count, :interruption_minutes
            )
            ON CONFLICT(task_id) DO UPDATE SET
                title=excluded.title,
                category=excluded.category,
                priority=excluded.priority,
                estimated_min=excluded.estimated_min,
                earliest_start_min=excluded.earliest_start_min,
                deadline_min=excluded.deadline_min,
                start_min=excluded.start_min,
                end_min=excluded.end_min,
                planned_min=excluded.planned_min,
                p50_min=excluded.p50_min,
                p80_min=excluded.p80_min,
                status=excluded.status,
                actual_min=excluded.actual_min,
                interruption_count=excluded.interruption_count,
                interruption_minutes=excluded.interruption_minutes
            """,
            {
                "task_id": task["task_id"],
                "title": task["title"],
                "category": task.get("category", "coding"),
                "priority": int(task.get("priority", 2)),
                "estimated_min": int(task["estimated_min"]),
                "earliest_start_min": task.get("earliest_start_min"),
                "deadline_min": int(task["deadline_min"]),
                "start_min": task.get("start_min"),
                "end_min": task.get("end_min"),
                "planned_min": task.get("planned_min"),
                "p50_min": task.get("p50_min"),
                "p80_min": task.get("p80_min"),
                "status": task.get("status", "queued"),
                "actual_min": task.get("actual_min"),
                "interruption_count": int(task.get("interruption_count", 0)),
                "interruption_minutes": int(task.get("interruption_minutes", 0)),
            },
        )
        conn.commit()


def delete_task(task_id: str, db_path: str | Path | None = None) -> bool:
    with get_connection(db_path) as conn:
        cur = conn.execute("DELETE FROM tasks WHERE task_id = ?", (task_id,))
        conn.commit()
        return cur.rowcount > 0


def log_event(event_type: str, message: str, db_path: str | Path | None = None) -> None:
    with get_connection(db_path) as conn:
        conn.execute("INSERT INTO events (event_type, message) VALUES (?, ?)", (event_type, message))
        conn.commit()
