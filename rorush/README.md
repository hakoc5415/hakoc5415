# RO Rush (working title)

A new, stand-alone game: an endless 3D run up a New York avenue at dusk, leading a growing crew of Norway fans. Not connected to the old RO! game in `www/`.

- **Run:** swipe left/right for lanes, up to jump, down to knee-slide. Ramps lead on to bus and truck roofs.
- **Crew:** every fan you pick up runs with you. They raise the multiplier (one step per ten) and absorb a hit. After a hit the crew regroups for a few seconds; a second hit in that time ends the run.
- **RO:** fans, close calls and drums fill the meter. When it is full the street floods and the crew rows a longship: one tap on each of twelve drum beats.
- **Why again:** three missions at a time (finishing a set raises the starting multiplier for good), one challenge a day that is the same for everybody, a streak, a record to chase, leaders and a shirt to unlock.

## Work on it
    ./build.sh                       # bundles into dist/ (esbuild)
    ./build.sh text                  # the same, for hosts that only serve text (the preview page)
    python3 -m http.server 8791      # then open localhost:8791/dist/index.html
    node --test test/rules.test.mjs  # the rules, without graphics
    node test/balance.mjs            # how long four skill levels last
    node test/soak.cjs               # whole runs in real pages: errors, missing objects, memory (needs Playwright)
    node test/shot.cjs 'name|430|860|R.start();R.fans(8);R.go(4)'   # pictures of any situation

`src/rules.js` and `src/goals.js` hold every number that decides difficulty and rewards. `src/main.js` turns their events into picture and sound.

## Where things come from
People, clothes, street, vehicles and the ship are modelled and lit by the scripts in `tools/blender/` (Blender as a Python module; paths inside expect `~/work`), then reduced by `tools/lods.mjs`. Body proportions: MakeHuman (CC0). Movements: CMU Graphics Lab Motion Capture Database (free to use, mocap.cs.cmu.edu). The music is written in `tools/song.js` and rendered by `tools/render-audio.mjs`. The crowd's "RO!" is the recording from the first game. Fonts: Archivo (OFL).

## Not there yet
Shared score table, purchases or ads, Turkish/Norwegian text, app icons and the iOS/Android shells.
