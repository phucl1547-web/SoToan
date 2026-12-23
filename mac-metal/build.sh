#!/bin/bash
set -eu
cd "$(dirname "$0")"
defaultRepo="$HOME/Documents/phucl/SoToan"
if [ -f ../src/main.js ]; then defaultRepo="$(cd .. && pwd)"; fi
repo="$(cd "${1:-$defaultRepo}" && pwd)"
dest="${2:-$PWD}"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cp -R "$repo/src" "$repo/build.cjs" "$tmp/"
ln -s "$repo/node_modules" "$tmp/node_modules"
app="$tmp/SoToan Metal.app"
res="$app/Contents/Resources"
mkdir -p "$app/Contents/MacOS" "$res"
cp "$tmp/src/mac/Logo.icns" "$res"
info="$app/Contents/Info.plist"
cp "$tmp/src/mac/Info.plist" "$info"
plutil -remove LSUIElement "$info"
plutil -replace CFBundleName -string "Sổ Toán Metal" "$info"
plutil -replace CFBundleDisplayName -string "Sổ Toán Metal" "$info"
plutil -replace CFBundleIdentifier -string "local.sotoan.metal${SOTOAN_METAL_TEST:-}" "$info"
plutil -replace LSMinimumSystemVersion -string "26.0" "$info"
plutil -remove LSArchitecturePriority "$info"
sed -i '' "s/chrome126/safari26/" "$tmp/build.cjs"
sed -i '' '/^export function download(blob,name){/,/^}/d' "$tmp/src/files.js"
sed -i '' "s/page.render({canvas:c/page.render({intent:'print',canvas:c/" "$tmp/src/files.js"
cat >> "$tmp/src/files.js"  <<'JS'

export async function download(blob,name){
  const r=new FileReader()
  r.readAsDataURL(blob)
  const data=await new Promise((ok,no)=>{r.onload=()=>ok(r.result.split(',')[1]);r.onerror=()=>no(r.error)})
  await window.webkit.messageHandlers.saveFile.postMessage({name:name.replace(/[<>:"/\\|?*]/g,'-'),data})
}
JS
sed -i '' 's/^  download(new Blob/  await download(new Blob/' "$tmp/src/files.js"
sed -i '' 's/new ResizeObserver(resize)/new ResizeObserver(()=>requestAnimationFrame(resize))/' "$tmp/src/main.js"
cat >> "$tmp/src/main.js"  <<'JS'

window.prepareToQuit=async()=>{
  if(!book)return true
  if(busy||turning||gesture)return false
  title.blur()
  return await flush() && rev===saved
}
JS
cp Ink.metal "$res/"
cp metal.js "$tmp/src/"
patch -s -F 0 -d "$tmp" -p1 < handwriting.patch
cat metal.css >> "$tmp/src/style.css"
if [ -n "${SOTOAN_METAL_TEST:-}" ]; then cat smoke.js >> "$tmp/src/main.js"; fi
(cd "$tmp" && node build.cjs)
mv "$tmp/app" "$res/app"
clang++ -Os -fobjc-arc -mmacosx-version-min=26.0 -framework Cocoa -framework WebKit -framework Metal -framework QuartzCore -framework MetalKit -x objective-c++ -std=c++17 Lite.m Ink.mm -o "$app/Contents/MacOS/SoToan"
codesign --force --sign - "$app"
mkdir -p "$dest"
ditto "$app" "$dest/SoToan Metal.app"
codesign --verify --strict "$dest/SoToan Metal.app"
