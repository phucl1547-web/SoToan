#!/bin/bash
set -eu
cd "$(dirname "$0")"
repo="$(cd "${1:-..}" && pwd)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
cp -R . "$tmp/testsource"
cd "$tmp/testsource"
python3 instrument.py
SOTOAN_METAL_TEST=qa bash build.sh "$repo" "$PWD/../qa"
cd ../qa
log="$PWD/smoke-$RANDOM.txt"
open -g -n -W --stderr "$log" 'SoToan Metal.app'
cat "$log"
grep 'GPU .*pixels=[1-9]' "$log" >/dev/null
grep 'END OK' "$log" >/dev/null
