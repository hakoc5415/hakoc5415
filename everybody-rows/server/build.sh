#!/bin/sh
# ./server/build.sh     packs the rules for the server
cd "$(dirname "$0")/.." && N=$(sed -n 's/^export const RULES = \([0-9]*\);.*/\1/p' src/tape.js) && npx esbuild server/rules.src.js --bundle --format=esm --platform=neutral --target=es2022 --outfile=server/functions/rules/$N.mjs --log-level=warning && echo "rules $N"
