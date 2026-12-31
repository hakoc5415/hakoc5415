#!/bin/bash
# The app inside a simulated iPhone, on a Mac with Xcode: does it start, does every place come up, is there any error? Pictures and the log go to $OUT.
# ONLY=maker: just the screen for making a drummer and one place
# test/iphone.sh "iPhone 17 Pro" [folder of the built game]     after app/mac.sh or app/build.sh
set -e; NAME=${1:-iPhone 17 Pro}; OUT=${OUT:-/tmp/iphone}; mkdir -p "$OUT"; cd "$(dirname "$0")/../app/ios/App"; HERE=$(cd ../../../test && pwd)
{ echo "window.ONLY = '$ONLY';"; cat "$HERE/iphone.js"; } > App/public/iphone.js; perl -pi -e 's#<script src="native.js">#<script src="iphone.js"></script><script src="native.js">#' App/public/index.html; grep -q iphone.js App/public/index.html
undo() { rm -f App/public/iphone.js; perl -pi -e 's#<script src="iphone.js"></script>##' App/public/index.html; }; trap undo EXIT
xcodebuild -project App.xcodeproj -scheme App -configuration Debug -destination 'generic/platform=iOS Simulator' -derivedDataPath "$OUT/dd" ARCHS=arm64 CODE_SIGNING_ALLOWED=NO build > "$OUT/build.log" 2>&1 || { grep -E 'error:|BUILD FAILED' "$OUT/build.log" | head -20; exit 1; }; echo "simulator build ok"
ID=$(xcrun simctl list devices available | grep -F "$NAME (" | tail -n 1 | grep -oE '[0-9A-F-]{36}'); [ -n "$ID" ] || { echo "no $NAME"; xcrun simctl list devices available | head -40; exit 1; }
xcrun simctl boot "$ID" || true; xcrun simctl bootstatus "$ID" -b > /dev/null; xcrun simctl install "$ID" "$OUT/dd/Build/Products/Debug-iphonesimulator/App.app"
xcrun simctl launch --console-pty --terminate-running-process "$ID" com.vikingraid.ro > "$OUT/log.txt" 2>&1 & T=0; N=0
while [ $T -lt 900 ]; do sleep .5; T=$((T + 1)); L=$(grep -c 'ER SHOT' "$OUT/log.txt" || true); while [ $N -lt "$L" ]; do N=$((N + 1)); S=$(grep -o 'ER SHOT [0-9a-z-]*' "$OUT/log.txt" | sed -n "${N}p" | cut -d' ' -f3); xcrun simctl io "$ID" screenshot --type=jpeg "$OUT/$S.jpg" > /dev/null 2>&1 || true; done; grep -q 'ER DONE' "$OUT/log.txt" && break; done
grep -o 'ER .*' "$OUT/log.txt" | grep -v SHOT || { echo "the app said nothing"; tail -n 40 "$OUT/log.txt"; }; xcrun simctl shutdown "$ID" || true; grep -q 'ER DONE {"bad":0}' "$OUT/log.txt"
