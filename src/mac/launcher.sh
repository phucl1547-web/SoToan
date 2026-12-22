#!/bin/bash
# Opens Sổ Toán in its own Chromium window and profile. Works with the bash 3.2 that ships with macOS.
here="$(cd "$(dirname "$0")/.." && pwd)"
base="$HOME/Library/Application Support/SoToan"
web="$base/app"

say() { osascript -e "display dialog \"$1\" with title \"Sổ Toán\" buttons {\"Đóng\"} default button 1" >/dev/null 2>&1; }

# macOS may run a freshly downloaded app from a temporary read-only place, so the page is
# copied to a fixed folder and opened from there.
if ! mkdir -p "$web" "$base/DuLieu" || ! cp -R "$here/Resources/app/." "$web/"; then
  say "Không chép được ứng dụng vào thư mục Library. Hãy kiểm tra dung lượng trống rồi mở lại."
  exit 1
fi

find_app() {
  for dir in "/Applications" "$HOME/Applications"; do
    if [ -d "$dir/$1.app" ]; then echo "$dir/$1.app"; return 0; fi
  done
  return 1
}
# Keep using the browser that already holds the notebooks
browser=""
if [ -f "$base/browser" ]; then browser="$(find_app "$(cat "$base/browser")")"; fi
if [ -z "$browser" ]; then
  for name in "Google Chrome" "Microsoft Edge" "Brave Browser" "Chromium"; do
    if browser="$(find_app "$name")"; then echo "$name" > "$base/browser"; break; fi
  done
fi
if [ -z "$browser" ]; then
  answer="$(osascript -e 'display dialog "Sổ Toán cần Google Chrome, Microsoft Edge hoặc Brave. Hãy cài một trình duyệt rồi mở lại." with title "Sổ Toán" buttons {"Đóng", "Tải Google Chrome"} default button 2' 2>/dev/null)"
  case "$answer" in *Chrome*) open "https://www.google.com/chrome/";; esac
  exit 1
fi

# File URL, percent-encoded byte by byte (account names may contain spaces or accents)
encode() (
  LC_ALL=C; s="$1"; out=""; i=0
  while [ $i -lt ${#s} ]; do
    c="${s:$i:1}"
    case "$c" in
      [a-zA-Z0-9/._~-]) out="$out$c";;
      *) out="$out$(printf '%%%02X' $(( $(printf '%d' "'$c") & 255 )))";;
    esac
    i=$((i+1))
  done
  printf '%s' "$out"
)
open -na "$browser" --args "--app=file://$(encode "$web/index.html")" "--user-data-dir=$base/DuLieu" --no-first-run --no-default-browser-check \
  || { say "Không mở được trình duyệt. Hãy thử mở lại."; exit 1; }
