#!/usr/bin/env bash
set -e
cd "$(dirname "$0")"

if [ ! -d ".venv" ]; then
  python3 -m venv .venv || python -m venv .venv
fi

# shellcheck disable=SC1091
if [ -f ".venv/Scripts/activate" ]; then
  source .venv/Scripts/activate
else
  source .venv/bin/activate
fi

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
