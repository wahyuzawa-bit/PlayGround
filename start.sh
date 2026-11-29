#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="${PROJECT_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd -P)}"
PORT="${PORT:-3000}"
OUTPUT_DIR="$PROJECT_DIR/dist"
WEB_METADATA_DIR="${OPENCODE_WEB_DIR:-/home/runner/work/_temp/omgithub-web}"

/usr/bin/time -p bash -c 'cd "$1" && pwd -P' _ "$PROJECT_DIR"
cd "$PROJECT_DIR"
[[ "$PORT" =~ ^[0-9]+$ ]] || { echo "PORT must be numeric: $PORT" >&2; exit 1; }
/usr/bin/time -p test -f game/index.html
/usr/bin/time -p mkdir -p "$OUTPUT_DIR" "$WEB_METADATA_DIR"
# This project is dependency-free HTML/Canvas, so there are no packages to install.
# The static build consists of staging the playable game as the deployment root.
/usr/bin/time -p cp -R game/. "$OUTPUT_DIR/"
/usr/bin/time -p node -e 'const fs=require("node:fs"); const path=require("node:path"); const project=path.resolve(process.argv[1]); const directory=path.resolve(process.argv[2]); if (!directory.startsWith(project+path.sep)) throw new Error("Built directory must be inside PROJECT_DIR"); fs.writeFileSync(path.join(process.argv[3],"deployment-output.json"), JSON.stringify({project,directory}));' "$PROJECT_DIR" "$OUTPUT_DIR" "$WEB_METADATA_DIR"
export PORT
/usr/bin/time -p python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$OUTPUT_DIR"
