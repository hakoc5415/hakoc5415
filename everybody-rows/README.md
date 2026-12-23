# Everybody Rows (working title)

A game about the RO, the rowing chant of Norway's football fans. You stand at the drum on a New York avenue. In front of you a crowd sits on the ground as if in a longship. Boom, boom, and everybody pulls: **RO!** Not connected to the old game in `www/`.

- **One thing to do:** pull on the RO. Touch, or keep the thumb down and really row: up to reach, down to pull.
- **It never ends, it only gets faster.** Every wave goes: boom boom RO, half time, every beat, a held breath, then the big RO, cheers, and the next wave a little faster.
- **People join.** Every pull on the beat brings people running in from the pavement. The number of people rowing is the score. Misses send some home and drain the bar; when it is empty the RO is over.
- **New calls keep coming:** quick doubles, long pulls you have to hold, and every third wave a longship rises and the left and right sides row in turn.
- **Why again:** the biggest RO to beat, three missions at a time, one challenge a day that is the same for everybody, leaders and a shirt to unlock.

## Work on it
    ./build.sh                       # bundles into dist/ (esbuild)
    ./build.sh text                  # the same, for hosts that only serve text (the preview page)
    python3 -m http.server 8791      # then open localhost:8791/dist/index.html
    node --test test/row.test.mjs    # the rules, without graphics
    node test/balance.mjs            # how long four kinds of player keep going, and how big it gets
    node test/live.cjs 240 320 '&fast'   # real clock, real touches: is on the beat judged on the beat? (needs Playwright)
    node test/soak.cjs               # whole evenings in real pages: errors, anything not drawn, memory
    node test/shot.cjs 'name|430|860|R.start();R.grow(40);R.play(30,(r)=>r.beat>20)'   # pictures of any moment

`src/row.js` holds every number that decides difficulty and reward, `src/goals.js` the missions. `src/main.js` turns what happens into picture and sound. Sound, picture and judging share the sound card's clock.

## Where things come from
People, clothes, street, vehicles and ships are modelled and lit by the scripts in `tools/blender/` (Blender as a Python module; paths inside expect `~/work`), then reduced by `tools/lods.mjs`. Body proportions: MakeHuman (CC0). Running: CMU Graphics Lab Motion Capture Database (free to use, mocap.cs.cmu.edu). The rowing is animated by hand. The music is written in `tools/song.js`, one piece per wave, and rendered by `tools/render-audio.mjs`. The crowd's "RO!" is the recording from the first game. Fonts: Archivo (OFL).

## Not there yet
Shared score table, purchases or ads, Turkish/Norwegian text, app icons and the iOS/Android shells.
