#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "1. Installing and building frontend..."
cd "$ROOT_DIR/frontend"
npm ci
npm run typecheck
npm run build

echo "2. Copying Vite production bundle into Spring Boot static folder..."
rm -rf "$ROOT_DIR/backend/src/main/resources/static"
mkdir -p "$ROOT_DIR/backend/src/main/resources/static"
cp -R "$ROOT_DIR/frontend/dist/"* "$ROOT_DIR/backend/src/main/resources/static/"

echo "3. Building Spring Boot executable JAR..."
cd "$ROOT_DIR/backend"
chmod +x ./mvnw
./mvnw clean package -DskipTests
