"""Ollama LLM layer for natural-language task parsing and schedule-change explanations.
Ollama NEVER makes scheduling decisions; Google OR-Tools owns all scheduling math.
Includes deterministic local fallback if Ollama daemon is not running.
"""

from __future__ import annotations

import json
import re
import threading
import urllib.request
from typing import List, Dict, Any
from pydantic import BaseModel, Field

from simulator.user_simulator import CATEGORIES


class ParsedTask(BaseModel):
    title: str = Field(..., min_length=1)
    category: str = "admin"
    priority: int = Field(default=2, ge=1, le=3)
    estimated_min: int = Field(default=45, ge=1, le=360)
    deadline_hour: int = Field(default=23, ge=9, le=23)


RECOMMENDED_MODELS = [
    {"id": "nemotron-mini", "ram_gb": 2.7, "label": "NVIDIA Nemotron Mini 4B"},
    {"id": "qwen2.5:3b", "ram_gb": 2.0, "label": "Qwen 2.5 3B"},
    {"id": "llama3.2:3b", "ram_gb": 2.2, "label": "Llama 3.2 3B"},
    {"id": "phi3.5:3.8b", "ram_gb": 2.5, "label": "Phi-3.5 Mini 3.8B"},
    {"id": "qwen2.5:7b", "ram_gb": 4.7, "label": "Qwen 2.5 7B"},
]


def get_ollama_status(timeout_sec: float = 1.5) -> Dict[str, Any]:
    """Check local Ollama daemon and pick the lowest-RAM installed model."""
    try:
        req = urllib.request.Request("http://localhost:11434/api/tags", method="GET")
        with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            installed = [m.get("name", "") for m in data.get("models", [])]
    except Exception:
        return {
            "connected": False,
            "installed_models": [],
            "auto_selected": "nemotron-mini",
        }

    # Pick the lowest-RAM installed model from RECOMMENDED_MODELS
    sorted_by_ram = sorted(RECOMMENDED_MODELS, key=lambda m: m["ram_gb"])
    auto_selected = None
    for rec in sorted_by_ram:
        base = rec["id"].split(":")[0]
        match = next((inst for inst in installed if inst == rec["id"] or inst.startswith(base)), None)
        if match:
            auto_selected = match
            break

    if not auto_selected and installed:
        auto_selected = installed[0]

    return {
        "connected": True,
        "installed_models": installed,
        "auto_selected": auto_selected or "nemotron-mini",
    }


_pull_progress: Dict[str, Dict[str, Any]] = {}


def _run_pull_stream(model: str) -> None:
    payload = json.dumps({"name": model, "stream": True}).encode("utf-8")
    req = urllib.request.Request(
        "http://localhost:11434/api/pull",
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=600.0) as resp:
            for raw_line in resp:
                line = raw_line.decode("utf-8", errors="ignore").strip()
                if not line:
                    continue
                chunk = json.loads(line)
                status = str(chunk.get("status", "pulling"))
                total = int(chunk.get("total") or 0)
                completed = int(chunk.get("completed") or 0)
                pct = int(round((completed / total) * 100)) if total > 0 else _pull_progress.get(model, {}).get("percent", 0)
                if chunk.get("error"):
                    _pull_progress[model] = {"state": "error", "percent": pct, "detail": str(chunk["error"])}
                    return
                _pull_progress[model] = {
                    "state": "done" if status == "success" else "pulling",
                    "percent": 100 if status == "success" else min(99, max(0, pct)),
                    "detail": status,
                }
        if _pull_progress.get(model, {}).get("state") == "pulling":
            _pull_progress[model] = {"state": "done", "percent": 100, "detail": "success"}
    except Exception as exc:
        _pull_progress[model] = {"state": "error", "percent": 0, "detail": str(exc)}


def pull_ollama_model(model: str) -> Dict[str, Any]:
    """Trigger local Ollama to pull a model with background streaming progress."""
    try:
        with urllib.request.urlopen("http://localhost:11434/api/tags", timeout=1.5):
            pass
    except Exception:
        msg = f"Ollama is not running. Start Ollama and run: ollama pull {model}"
        _pull_progress[model] = {"state": "offline", "percent": 0, "detail": msg}
        return {"started": False, "model": model, "command": f"ollama pull {model}", "message": msg}

    if _pull_progress.get(model, {}).get("state") != "pulling":
        _pull_progress[model] = {"state": "pulling", "percent": 0, "detail": "connecting..."}
        threading.Thread(target=_run_pull_stream, args=(model,), daemon=True).start()

    return {"started": True, "model": model, "status": "pulling"}


def get_pull_progress(model: str | None = None) -> Dict[str, Any]:
    if model:
        return {"model": model, **_pull_progress.get(model, {"state": "idle", "percent": 0, "detail": ""})}
    return _pull_progress


def _call_ollama(prompt: str, model: str = "nemotron-mini", timeout_sec: float = 12.0) -> str | None:
    payload = json.dumps({
        "model": model,
        "prompt": prompt,
        "stream": False,
        "keep_alive": "15m",
        "options": {"num_predict": 90, "temperature": 0.1},
    }).encode("utf-8")
    req = urllib.request.Request(
        "http://localhost:11434/api/generate",
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout_sec) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            return data.get("response", "").strip()
    except Exception:
        return None


def parse_natural_task(text: str, model: str = "nemotron-mini") -> ParsedTask:
    """Parse natural-language task input into a validated ParsedTask object."""
    prompt = (
        "Extract JSON with keys title, category (coding|reading|writing|admin|lab), "
        "priority (1=high,2=medium,3=low), estimated_min (int), deadline_hour (9-23) "
        f"from: {text!r}. Return JSON only."
    )
    raw = _call_ollama(prompt, model=model)
    if raw:
        match = re.search(r"\{.*\}", raw, re.DOTALL)
        if match:
            try:
                obj = json.loads(match.group(0))
                if obj.get("category") not in CATEGORIES:
                    obj["category"] = "coding"
                return ParsedTask(**obj)
            except Exception:
                pass

    # Deterministic fallback parser
    lower = text.lower()
    category = "admin"
    for cat in CATEGORIES:
        if cat in lower:
            category = cat
            break
    if any(k in lower for k in ("code", "bug", "api", "script", "python", "react", "study", "os")):
        category = "coding"
    elif any(k in lower for k in ("read", "paper", "book", "article")):
        category = "reading"
    elif any(k in lower for k in ("write", "report", "essay", "thesis", "doc")):
        category = "writing"
    elif any(k in lower for k in ("lab", "experiment", "test")):
        category = "lab"

    priority = 1 if any(k in lower for k in ("urgent", "asap", "high", "exam", "final")) else 2
    dur_match = re.search(r"(\d+)\s*(?:m|min|mins|minutes)\b", lower)
    est = int(dur_match.group(1)) if dur_match else 45

    hr_match = re.search(r"(\d{1,2})\s*(am|pm)", lower)
    deadline_hr = 23
    if hr_match:
        h = int(hr_match.group(1))
        if hr_match.group(2) == "pm" and h < 12:
            h += 12
        deadline_hr = max(9, min(23, h))

    return ParsedTask(
        title=text.strip()[:80] or "Untitled Task",
        category=category,
        priority=priority,
        estimated_min=max(1, min(360, est)),
        deadline_hour=deadline_hr,
    )


def _fmt_time(minutes: int) -> str:
    h = (minutes // 60) % 24
    m = minutes % 60
    suffix = "AM" if h < 12 else "PM"
    h12 = h if 1 <= h <= 12 else (12 if h % 12 == 0 else h % 12)
    return f"{h12}:{m:02d} {suffix}"


def explain_reschedule(
    reason: str,
    moved_tasks: List[Dict[str, Any]],
    dropped_tasks: List[Dict[str, Any]],
) -> str:
    """Generate a plain-language 1-2 sentence explanation of schedule changes."""
    if not moved_tasks and not dropped_tasks:
        return f"Schedule remains on track after {reason}; no tasks needed to be moved."

    summary = ", ".join(
        f"{m['title']} ({_fmt_time(m['from_min'])} -> {_fmt_time(m['to_min'])})"
        for m in moved_tasks[:3]
    )
    prompt = (
        f"Explain in 1 concise sentence why the schedule changed after {reason}. "
        f"Moved: {summary or 'none'}. Dropped: {len(dropped_tasks)}."
    )
    llm_text = _call_ollama(prompt)
    if llm_text:
        return llm_text

    parts = []
    if moved_tasks:
        parts.append(f"Moved {len(moved_tasks)} task(s) ({summary}) after {reason}")
    if dropped_tasks:
        parts.append(f"deferred {len(dropped_tasks)} lower-priority task(s) to protect hard deadlines")
    return " and ".join(parts) + "."
