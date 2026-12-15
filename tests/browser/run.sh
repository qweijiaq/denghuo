#!/bin/sh
# 对 dist/index.html 跑 104 项无头 Chrome 交互断言；需先 npm run build
set -u
ROOT=$(cd "$(dirname "$0")/../.." && pwd)
CHROME="${CHROME:-/Applications/Google Chrome.app/Contents/MacOS/Google Chrome}"
PROF=$(mktemp -d)
OUT=$(mktemp)
"$CHROME" --headless=new --disable-gpu --no-sandbox --allow-file-access-from-files --hide-scrollbars \
  --user-data-dir="$PROF" --virtual-time-budget=5000 --dump-dom \
  "file://$ROOT/tests/browser/harness.html" > "$OUT" 2>/dev/null &
PID=$!
i=0
while [ $i -lt 20 ]; do
  sleep 1
  grep -q 'FAILS=' "$OUT" && break
  i=$((i + 1))
done
kill $PID 2>/dev/null
wait "$PID" 2>/dev/null || true
LINE=$(grep -o 'FAILS=[0-9]*' "$OUT" | head -1)
PASS=$(grep -c '^PASS ' "$OUT")
echo "${LINE:-FAILS=timeout} ($PASS passed)"
if [ "${LINE:-}" != "FAILS=0" ]; then
  grep -E '^(FAIL |EXCEPTION )' "$OUT"
  rm -rf "$PROF" "$OUT"
  exit 1
fi
rm -rf "$PROF" "$OUT"
