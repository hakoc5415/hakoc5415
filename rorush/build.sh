#!/bin/sh
# Bundles the game into dist/, a folder any web host or a Capacitor app can serve.
set -e; cd "$(dirname "$0")"; rm -rf dist; mkdir -p dist
npx esbuild src/main.js --bundle --minify --format=iife --target=es2020 --outfile=dist/game.js --log-level=warning
cp index.html style.css dist/; cp -r assets dist/assets; du -sh dist | cut -f1
