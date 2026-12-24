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

- **Always the same three:** boom, boom, RO. You hear the drum, and you press on the RO. Rings close in on one round drum; when a red ring reaches it, press. A whole ring: anywhere. Half a ring: that half of the screen. A broad ring: press and hold. After the silence comes the giant one. Nothing is written on the drum but the RO itself (`src/dial.js`, `src/row.js`).
- **Nothing drifts, and nobody is punished for trying:** drum, shout, music, bodies and rings are placed on the beat ahead of time. A press at the wrong moment or on the wrong side costs nothing; drumming along is allowed but not needed; being late is forgiven more than being early.
- **Places change by themselves.** The next one is loaded while you row; if a slow phone is not ready, the song waits.
- **Why again:** up to three horns per chapter, a record for the whole journey, missions, one challenge a day, drummers to unlock. You can start from any chapter you have reached.
- **A title screen, accounts and a home screen:** play at once, sign in or create an account. A guest who makes an account keeps the journey. At home the place fills the screen; leaf through the places with your thumb and start with the same red drum you play on.
- English, Turkish and Norwegian, changed in the settings. On the preview page (`build.sh text`) every chapter is open from the start.

## Work on it
    ./build.sh                       # bundles into dist/ (esbuild); only surfaces that are used are shipped
    ./build.sh text                  # the same, for hosts that only serve text (the preview page)
    python3 -m http.server 8791      # then open localhost:8791/dist/index.html   (?lang=tr, ?chapter=5)
    node --test test/row.test.mjs    # the rules, without graphics
    node test/balance.mjs            # how far four kinds of player get
    node test/live.cjs 240 320 '&fast&chapter=3'   # real clock, real touches: is on the beat judged on the beat? (needs Playwright)
    node test/learn.cjs 6            # somebody who has never seen the game, with real touches, in one place
    node test/tough.cjs              # a call, three fingers, a pause in a long RO, turning the screen, lost graphics
    node test/smooth.cjs 4           # a phone four times slower: how long does it ever stand still, and when?
    SHORT=1 node test/cost.cjs 0 6   # what one picture costs in each place (compare, do not trust the number)
    node --test test/pace.test.mjs   # the quality control, on made-up phones
    node test/devices.cjs            # nine kinds of phone: does Start really start, with any sound system or none?
    node test/soak.cjs 0 2 4 6       # the whole story in real pages: errors, anything not drawn, memory
    node --test test/account.test.mjs   # accounts: register, sign in, delete, two phones, no network
    node test/menu.cjs               # a player's whole way through the menu, four screens, three languages
    node test/journey.cjs out.png 390 844 '5,38.5' '8,22,1'   # pictures: chapter, beat, wave

`src/journey.js` holds the chapters, tempos and all story texts; `src/row.js` the rules; `src/goals.js` missions and rewards; `src/worlds/` one file per place; `src/stage.js` what all places share. `src/main.js` turns what happens into picture and sound.

## Smooth on phones
`src/pace.js` watches how long pictures take. A phone that cannot keep up gets the same scene with slightly fewer pixels, never fewer things; it goes back up when there is room, and the game remembers what suited the phone. Screens of 120 Hz are drawn at an even 60. The next place is unpacked, sent to the graphics chip and drawn once on a single point while you play, one small piece per picture and only between two ROs (`door`, `breathe`, `warm`), so that arriving there does not stop anything. What the water mirrors and the northern lights are worked out over two pictures instead of one. If the graphics chip is taken away, the save is kept and the page comes back by itself.

## Accounts
`src/account.js` asks for a player name, a password and a country, and nothing else. It has two drivers with the same calls. `Device` keeps accounts in this browser (the password only as a salted PBKDF2 hash) and is used while `SERVER` in `src/server.js` is `null`, as on the preview page. `Server` keeps them in Firebase over plain HTTPS. To switch it on: fill in `src/server.js`, allow e-mail/password sign-in in the project, and add the block from `server/firestore.rules` to its rules. It has been tested against a stand-in for the two Google services, not yet against a real project.

`src/menu.js` draws the title screen, forms, home and settings. The RO mark comes from `tools/blender/ro.py` (materials from `logo.py`), the portraits from `portrait2.py`, both packed by `pack_ui.py`; the flags from `tools/flags.mjs`, the typeface from `tools/fonts.py`, the still pictures of the places from `tools/posters.cjs` (run it again after changing a place). `store/icon-1024.png` is a first app icon.

## Where things come from
Everything is modelled and lit by the scripts in `tools/blender/` (Blender as a Python module; paths inside expect `~/work`): `lm.py` builds places from photographed surfaces and bakes their light, `cast*.py` makes people, `sculpt.py` single sculptures, `fjord_r.py`, `lofoten.py` and `manhattan.py` the far landscapes. After a bake run `lods.sh`. Music: `tools/song.js`, one piece per wave, rendered by `tools/render-audio.mjs`. Ambience: `tools/blender/ambience.py`. Menu pictures: `tools/thumbs.cjs`.

Sources: MakeHuman community assets (CC0), CMU Graphics Lab Motion Capture Database, Poly Haven and ambientCG (CC0), field recordings from freesound.org (CC0), the crowd's "RO!" from the first game, Archivo (OFL), three.js (MIT), country-flag-icons (MIT). Trees: "Oak Trees" and "Pine Tree" by LOLIPOP (sketchfab.com/lolipop_1707), CC BY 4.0; they must stay credited in the game (Drummer, Credits).

## Not there yet
Accounts on a real server, a test on real phones, a shared score table, purchases or ads, app icons and the iOS/Android shells.
