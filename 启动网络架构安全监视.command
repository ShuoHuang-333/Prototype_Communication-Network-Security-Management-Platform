#!/bin/bash

set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
PORT=8766
PAGE="/pages/security-overview/network-architecture/network-architecture-security-monitoring.html"
URL="http://127.0.0.1:${PORT}${PAGE}"

cd "$PROJECT_DIR"
nohup python3 -m http.server "$PORT" --bind 127.0.0.1 >/dev/null 2>&1 &
open "$URL"
