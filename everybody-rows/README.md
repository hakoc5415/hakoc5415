# Everybody Rows

A game about the RO, the rowing chant of Norway's football fans. You stand at the drum. You hit it twice, then everybody pulls: **boom, boom, RO!** One unbroken journey leads through nine places, and in every place a RO does something else. Not connected to the old game in `www/`.

| | Place | What the RO does |
|---|---|---|
| 1 | The Voyage | rows three longships out of a fjord, through a storm and the ice, to New York |
| 2 | The Escalator | lifts a broken escalator, floor by floor, to the roof |
| 3 | Wake the King | lights the palace windows one by one, until the King comes out |
| 4 | Stortinget | wins 169 members of parliament over, desk by desk |
| 5 | Times Square | makes New York sit down and join |
| 6 | The Stadium | moves a whole stand; the big RO takes the penalty |
| 7 | Northern Lights | goes up into the sky and comes back as light |
| 8 | The Parade | drives the open bus up Karl Johans gate to the palace |
| 9 | Valhalla | never ends; Odin listens |

- **Always the same three, and only one of them is yours:** the drum plays boom, boom by itself, and each beat knocks a lever up. When the lever turns red and says RO!, pull it down (or just touch, or keep your thumb down and row). The first three times the game stops and waits until you have done it. ROOO! means stay down; a second RO is the crowd's answer (`src/lever.js`, `src/row.js`).
- **Nothing drifts, and nobody is punished for trying:** drum, shout, music and bodies are placed on the beat ahead of time. Pulling too soon costs nothing. Somebody who only watches the lever and answers a quarter of a second later still lands every RO in all nine places; `test/row.test.mjs` and `test/learn.cjs` make sure it stays that way.
- **Places change by themselves.** The next one is loaded while you row; if a slow phone is not ready, the song waits.
- **Why again:** up to three horns per chapter, a record for the whole journey, missions, one challenge a day, drummers to unlock. You can start from any chapter you have reached.
- **A title screen, accounts and a home screen:** play at once, sign in or create an account. A guest who makes an account keeps the journey. At home the place fills the screen; leaf through the places with your thumb and start with the same red button you play with.
- English, Turkish and Norwegian, changed in the settings. On the preview page (`build.sh text`) every chapter is open from the start.

## Work on it
    ./build.sh                       # bundles into dist/ (esbuild); only surfaces that are used are shipped
    ./build.sh text                  # the same, for hosts that only serve text (the preview page)
    python3 -m http.server 8791      # then open localhost:8791/dist/index.html   (?lang=tr, ?chapter=5)
    node --test test/row.test.mjs    # the rules, without graphics
    node test/balance.mjs            # how far four kinds of player get
    node test/live.cjs 240 320 '&fast&chapter=3'   # real clock, real touches: is on the beat judged on the beat? (needs Playwright)
    node test/learn.cjs              # somebody who has never seen the game: does it wait, and is watching enough?
    node test/devices.cjs            # nine kinds of phone: does Start really start, with any sound system or none?
    node test/soak.cjs 0 2 4 6       # the whole story in real pages: errors, anything not drawn, memory
    node --test test/account.test.mjs   # accounts: register, sign in, delete, two phones, no network
    node test/menu.cjs               # a player's whole way through the menu, four screens, three languages
    node test/journey.cjs out.png 390 844 '5,38.5' '8,22,1'   # pictures: chapter, beat, wave

`src/journey.js` holds the chapters, tempos and all story texts; `src/row.js` the rules; `src/goals.js` missions and rewards; `src/worlds/` one file per place; `src/stage.js` what all places share. `src/main.js` turns what happens into picture and sound.

## Accounts
`src/account.js` asks for a player name, a password and a country, and nothing else. It has two drivers with the same calls. `Device` keeps accounts in this browser (the password only as a salted PBKDF2 hash) and is used while `SERVER` in `src/server.js` is `null`, as on the preview page. `Server` keeps them in Firebase over plain HTTPS. To switch it on: fill in `src/server.js`, allow e-mail/password sign-in in the project, and add the block from `server/firestore.rules` to its rules. It has been tested against a stand-in for the two Google services, not yet against a real project.

`src/menu.js` draws the title screen, forms, home and settings. The RO mark comes from `tools/blender/ro.py` (materials from `logo.py`), the portraits from `portrait2.py`, both packed by `pack_ui.py`; the flags from `tools/flags.mjs`, the typeface from `tools/fonts.py`, the still pictures of the places from `tools/posters.cjs` (run it again after changing a place). `store/icon-1024.png` is a first app icon.

## Where things come from
Everything is modelled and lit by the scripts in `tools/blender/` (Blender as a Python module; paths inside expect `~/work`): `lm.py` builds places from photographed surfaces and bakes their light, `cast*.py` makes people, `sculpt.py` single sculptures, `fjord_r.py`, `lofoten.py` and `manhattan.py` the far landscapes. After a bake run `lods.sh`. Music: `tools/song.js`, one piece per wave, rendered by `tools/render-audio.mjs`. Ambience: `tools/blender/ambience.py`. Menu pictures: `tools/thumbs.cjs`.

Sources: MakeHuman community assets (CC0), CMU Graphics Lab Motion Capture Database, Poly Haven and ambientCG (CC0), field recordings from freesound.org (CC0), the crowd's "RO!" from the first game, Archivo (OFL), three.js (MIT), country-flag-icons (MIT). Trees: "Oak Trees" and "Pine Tree" by LOLIPOP (sketchfab.com/lolipop_1707), CC BY 4.0; they must stay credited in the game (Drummer, Credits).

## Not there yet
Accounts on a real server, a test on real phones, a shared score table, purchases or ads, app icons and the iOS/Android shells.
