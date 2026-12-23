#!/bin/bash
# Every pair of PDF, notebook and board side by side in the real app, with AppKit events: split.sh [checkout] [plan.json]
# The plan is a list like [["pair","pdf","board","right"],["read","pdf","board"]]. Without one all of them are done,
# in a few parts that run one after another. The matrix is printed by split-audit/matrix.cjs.
set -eu
cd "$(dirname "$0")"
repo="$(cd "${1:-..}" && pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
cp -R . "$tmp/testsource"
cp ../split-audit/scenario.js "$tmp/testsource/smoke.js"
cd "$tmp/testsource"
python3 instrument.py
SOTOAN_METAL_TEST="${SOTOAN_METAL_TEST:-split}" bash build.sh "$repo" "$tmp/qa" >&2
cd "$tmp/qa"
node "$repo/split-audit/plan.cjs" "${2:-}" | while read -r part; do
  log="${QA_LOGS:-$PWD}/log-$RANDOM.txt"
  perl -e 'alarm 280;exec @ARGV' open -g -n -W --env QA_PLAN="$part" --env QA_LOGS="${QA_LOGS:-}" --stderr "$log" 'SoToan Metal.app' </dev/null || true
  grep -E 'TEST|GPU|ERROR' "$log" | sed -E 's/^.*(TEST |GPU |ERROR)/\1/' || true
done
