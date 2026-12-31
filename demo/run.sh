#!/usr/bin/env bash
set -e

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

echo "Starting FastAPI backend on http://localhost:8000 ..."
demo/.venv/bin/uvicorn backend.main:app --app-dir demo --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!

cleanup() {
  kill "$BACKEND_PID" 2>/dev/null || true
}
trap cleanup EXIT

echo "Starting React frontend on http://localhost:5173 ..."
cd demo/frontend
npm run dev -- --host 0.0.0.0 --port 5173
