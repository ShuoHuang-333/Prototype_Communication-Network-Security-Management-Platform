#!/bin/bash

set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
PORT=8766
PAGE="/pages/security-overview/network-architecture/network-architecture-security-monitoring.html"

case "${1:-}" in
  "") SPEC_MODE=1 ;;
  --demo) SPEC_MODE=0 ;;
  *) printf '用法：%s [--demo]\n' "$0" >&2; exit 2 ;;
esac

URL="http://127.0.0.1:${PORT}${PAGE}?spec=${SPEC_MODE}"

cd "$PROJECT_DIR"

site_ready() {
  curl --fail --silent --head --max-time 1 "$URL" >/dev/null 2>&1
}

if ! site_ready; then
  nohup python3 -m http.server "$PORT" --bind 127.0.0.1 </dev/null >/dev/null 2>&1 &
  for attempt in {1..30}; do
    if site_ready; then break; fi
    sleep 0.1
  done
  if ! site_ready; then
    printf '无法访问本地原型，请检查 Python 3 和端口 %s。\n' "$PORT" >&2
    exit 1
  fi
fi

exec open "$URL"
