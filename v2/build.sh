#!/bin/sh
# Bundles the game into v2/dist, a folder that runs on any web server and is
# what Capacitor would wrap for the stores.
set -e
cd "$(dirname "$0")"
rm -rf dist && mkdir -p dist/assets
../node_modules/.bin/esbuild src/main.js --bundle --minify --format=iife --target=es2020 --outfile=dist/game.js --log-level=warning
cp index.html style.css dist/ && cp assets/*.mp3 assets/*.wav assets/archivo-latin-[579]00-normal.woff2 dist/assets/
du -ch dist/* | tail -1
