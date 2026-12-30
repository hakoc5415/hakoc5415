#!/bin/sh
# ./server/build.sh     packs the rules for the server
# Rules that phones out there already row by are never written again: raise RULES in src/tape.js, and let server/functions/index.js know both.
SHIPPED=1; cd "$(dirname "$0")/.." && N=$(sed -n 's/^export const RULES = \([0-9]*\);.*/\1/p' src/tape.js) && { [ "$N" -gt $SHIPPED ] || { echo "rules $N are in the store and stay as they are"; exit 0; }; } && npx esbuild server/rules.src.js --bundle --format=esm --platform=neutral --target=es2022 --outfile=server/functions/rules/$N.mjs --log-level=warning && echo "rules $N"
