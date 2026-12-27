#!/bin/sh
# Bundles the game into dist/, a folder any web host or a Capacitor app can serve.
# ./build.sh text   the same, with the binary models stored as text for hosts that refuse unknown files
set -e; cd "$(dirname "$0")"; rm -rf dist; mkdir -p dist
npx esbuild src/main.js --bundle --minify --format=iife --target=es2020 --outfile=dist/game.js --log-level=warning --define:TEXT_ASSETS=$([ "$1" = text ] && echo true || echo false) --define:VERSION=${VERSION:-$(($(git rev-list --count HEAD 2>/dev/null || echo 0) + 1))}
cp index.html style.css dist/; cp -r assets dist/assets; node tools/used.mjs dist/assets; if [ "$1" = text ]; then find dist/assets -name '*.bin' | while read -r f; do base64 -w0 "$f" > "${f%.bin}.txt"; rm "$f"; done; fi
du -sh dist | cut -f1
