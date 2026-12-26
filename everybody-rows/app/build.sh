#!/bin/sh
# ./app/build.sh      the game and its bridge to the phone into app/www, and from there into both shells
set -e; cd "$(dirname "$0")"; ../build.sh > /dev/null; rm -rf www; cp -r ../dist www
npx esbuild src/native.js --bundle --minify --format=iife --target=es2020 --outfile=www/native.js --log-level=warning
sed -i.bak 's#<script src="game.js"></script>#<script src="native.js"></script><script src="game.js"></script>#' www/index.html && rm www/index.html.bak; grep -q native.js www/index.html
# Android tells where the notch is by itself (MainActivity.java); older phones get env() wrong
sed -i.bak -E 's/env\(safe-area-inset-(top|right|bottom|left),0px\)/var(--safe-\1,env(safe-area-inset-\1,0px))/g' www/style.css && rm www/style.css.bak; grep -q 'var(--safe-top' www/style.css
for p in android ios; do [ -d $p ] && npx cap sync $p | tail -1; done; du -sh www | cut -f1
