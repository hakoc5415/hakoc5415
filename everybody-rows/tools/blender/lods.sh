#!/bin/bash
# after every bake: the lighter index lists for things seen from afar
cd /home/user/hakoc5415/everybody-rows; export MESHOPT=/tmp/claude-0/s/331607995696/scratchpad/mo/node_modules/meshoptimizer/index.js
KEEP=1 node tools/setlod.mjs assets/valhalla/hall.bin 7000 .6; for k in k1 k2 k3; do node tools/setlod.mjs assets/parade/$k.bin 1100 .5; done; for k in a b c d; do node tools/setlod.mjs assets/mall/mall_$k.bin 900 .45; done; node tools/setlod.mjs assets/sea/ship.bin 14000 .09
