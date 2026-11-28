#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR/backend"

JAR_FILE="$(ls target/*.jar | grep -v '\.original$' | head -n 1 || true)"
if [ -z "$JAR_FILE" ]; then
  bash "$ROOT_DIR/scripts/build-replit.sh"
  JAR_FILE="$(ls target/*.jar | grep -v '\.original$' | head -n 1)"
fi

export PORT="${PORT:-8080}"
export SERVER_ADDRESS="0.0.0.0"

exec java -jar "$JAR_FILE"
