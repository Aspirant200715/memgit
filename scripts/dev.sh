#!/usr/bin/env bash
# Run the MemGit backend (FastAPI) and frontend (Next.js) locally without Docker.
#   scripts/dev.sh                                  # :8000 + :3000
#   BACKEND_PORT=8001 FRONTEND_PORT=3001 scripts/dev.sh
# Ctrl+C stops both.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND_PORT="${BACKEND_PORT:-8000}"
FRONTEND_PORT="${FRONTEND_PORT:-3000}"
cd "$ROOT"

for port in "$BACKEND_PORT" "$FRONTEND_PORT"; do
  if (exec 3<>"/dev/tcp/127.0.0.1/$port") 2>/dev/null; then
    echo "Port $port is already in use. Set BACKEND_PORT / FRONTEND_PORT to free ports." >&2
    exit 1
  fi
done

if [[ ! -x .venv/bin/python ]]; then
  echo "Creating .venv and installing backend dependencies..."
  python3 -m venv .venv
  .venv/bin/pip install -q -r requirements.txt
fi
if [[ ! -d frontend/node_modules ]]; then
  echo "Installing frontend dependencies..."
  (cd frontend && npm ci)
fi

pids=()
trap 'kill "${pids[@]}" 2>/dev/null || true' EXIT INT TERM

MEMGIT_CORS_ORIGINS="http://localhost:$FRONTEND_PORT,http://127.0.0.1:$FRONTEND_PORT" \
  .venv/bin/uvicorn backend.api.main:app --reload --reload-dir backend \
  --host 127.0.0.1 --port "$BACKEND_PORT" &
pids+=($!)

(cd frontend && NEXT_PUBLIC_API_URL="http://localhost:$BACKEND_PORT" \
  exec npx next dev -p "$FRONTEND_PORT") &
pids+=($!)

echo "Backend:  http://localhost:$BACKEND_PORT/docs"
echo "Frontend: http://localhost:$FRONTEND_PORT"
wait -n "${pids[@]}"
