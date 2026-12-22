#!/usr/bin/env bash
set -euo pipefail

cd "$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)"

run_timed() {
  /usr/bin/time -p "$@"
}

PORT="${PORT:-3000}"
PROJECT_DIR="$(pwd)"
DIST_DIR="$PROJECT_DIR/dist"
WEB_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"

run_timed rm -rf "$DIST_DIR"
run_timed mkdir -p "$DIST_DIR" "$WEB_DIR"
run_timed cp -a "$PROJECT_DIR/index.html" "$DIST_DIR/index.html"

cat > "$WEB_DIR/deployment-output.json" <<JSON
{"project":"$PROJECT_DIR","directory":"$DIST_DIR"}
JSON

exec /usr/bin/time -p python3 -m http.server "$PORT" --directory "$DIST_DIR" --bind 0.0.0.0
