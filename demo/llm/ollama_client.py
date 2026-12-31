"""Ollama LLM layer for natural-language task parsing and schedule-change explanations.
Ollama NEVER makes scheduling decisions; Google OR-Tools owns all scheduling math.
Includes deterministic local fallback if Ollama daemon is not running.
"""

from __future__ import annotations

import json
import re
import urllib.request
from typing import List, Dict, Any
from pydantic import BaseModel, Field

from simulator.user_simulator import CATEGORIES


class ParsedTask(BaseModel):
    title: str = Field(..., min_length=1)
    category: str = "coding"
    priority: int = Field(default=2, ge=1, le=3)
    estimated_min: int = Field(default=45, ge=10, le=360)
    deadline_hour: int = Field(default=23, ge=9, le=23)


def _call_ollama(prompt: str, model: str = "llama3.2:3b", timeout_sec: float = 3.0) -> str | None:
    payload = json.dumps({"model": model, "prompt": prompt, "stream": False}).encode("utf-8")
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


def parse_natural_task(text: str, model: str = "llama3.2:3b") -> ParsedTask:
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
    category = "coding"
    for cat in CATEGORIES:
        if cat in lower:
            category = cat
            break
    if "read" in lower or "paper" in lower:
        category = "reading"
    elif "write" in lower or "report" in lower or "essay" in lower:
        category = "writing"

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
        estimated_min=max(10, min(360, est)),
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
