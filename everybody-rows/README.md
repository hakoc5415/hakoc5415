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

- **Always the same three:** boom, boom, RO. You hear the drum, and you press on the RO. Rings close in on one round drum; when a red ring reaches it, press. Red, a whole ring: press once, anywhere. Half a ring: that half of the screen. Two yellow rings: RO RO, press twice. A thick blue ring and an empty circle around the drum: press and stay until the circle is full. Green, in pieces: a rush, press as often as you can until the circle is empty; pressing all the time, which costs points otherwise, is right here. Black, crossed out: a trap, boom, boom and then nothing; keep still and you are paid, press and you pay. After the silence comes the giant one. The drum shows colour and word of the last two from the first boom on, and sounds different before them: a small beat behind every boom before RO RO, a roll before the long one, a gallop before the rush, and the sticks on the rim instead of the skin before the trap. Nothing else is written on it (`src/dial.js`, `src/row.js`).
- **Nothing drifts:** drum, shout, music, bodies and rings are placed on the beat ahead of time. Being late is forgiven more than being early.
- **One rule:** press on the RO, and only there. Every other press, on the drum too, costs points, a step of the multiplier and a little strength (`wrong` in `src/row.js`). Not meant are a bouncing thumb, a second finger on a long RO, a hand just too late for a RO that is lost, and the story before the drum.
- **One thing at a time:** a wave is laid out in bars of four beats and a bar asks for one colour only; between two colours there are always two beats or more, and only the rings of the next task are drawn. `test/row.test.mjs` checks it for sixty waves.
- **Always faster:** every wave has a higher tempo than the one before, from 78 to 150 beats a minute, and on without end in Valhalla.
- **Your own drummer** is put together on the phone from small pieces (`src/me.js`): the body and the clothes of Lars or Ingrid, which the game has anyway, one of six faces for each of them, 19 kinds of hair, 8 beards, 9 hats, a file each in `assets/me/`, and only what is worn is fetched. All faces of a body share one mesh and one skull, so every hair and every hat fits every face; beards know all six. The skins are photographs without hair, evened out to one light tone; tone, roots of the hair, stubble and the flag on the cheeks are painted onto them, and name and number are printed on the back in the shader. `tools/blender/cast_me.py` makes the pieces, `tools/looks.cjs` the small pictures for the shelves.
  - What there is to choose, what may stand on a shirt and the short code of a look are in `src/look.js`, the words nobody wants to read in `src/words.js`, prices in `src/goods.js` (`hair`, `beard`, `hat`). New things are only ever added at the end of a list: the score table stores looks by their place in it.
  - The screen is `src/maker.js`. It comes after a new account and is reached from the profile and the shop, for guests too. `src/studio.js` takes portraits, `src/faces.js` the small round faces in the menu and in the score table, one after the other and only those one can see.
  - Before the first beat of a journey begun in the menu the camera stands before the drummer for two and a half seconds (`meet`, `before()` in `src/main.js`); a touch ends it.
- **The three fans** keep everything they wear (`<name>_color|normal|orm.webp`), and have heads built by `tools/blender/cast_fans.py`: photographed skin, eyes, brows, lashes and hair in a picture of their own (`<name>_face.webp`, zones 6 to 8 in `src/fans.js`). From afar their arms and legs are of one plain colour, so that nothing smears.
- **The King, the Viking and Odin** are built by `tools/blender/cast_north.py`. Each file holds five levels: the first (about 35 000 triangles, a head of its own picture size) is for whoever there is only one of (`one` in `src/stage.js`) and for the drummer; the four after it are for crowds and have a plain beard, crown and helmet of their own, so that faces stay clear from afar.
- **Every colour is shown once:** the first time red, yellow, blue, green or black comes in a player's life, the game stands still, the drum and a hand show what to do, then three, two, one (`lesson` in `src/main.js`; `test/teach.cjs`).
- **Green has no limit:** it lasts two to three seconds (two bars). The circle around the drum runs empty, the number on the drum counts up, every press brings points (`TAP`) and every tenth more (`TEN`). Your best number is kept.
- **On fire:** the flame left of the drum fills with every good press; full, the drum burns and every point counts double for ten seconds. What goes wrong cools it down. Right of the drum stands the combo.
- **A card for the friends:** `src/card.js` draws a picture of 1080 x 1350 on the phone itself: the place that was reached, the drummer in the clothes that are worn (a portrait by the game's own camera), the score, the name and flag of whoever is signed in. It goes out through the phone's own menu; where a page may not open it, it can be saved, copied or held. On the preview page this needs the capability `downloads`. The address of the game goes along once `HOME` in `src/server.js` is filled in.
- **The journey of the day** (`src/daily.js`): two places drawn from the date, the same for everybody, begun as everybody knows them and finished as the masters row them; a rule of the day, no powers from the shop, three goes, three cups and a table of its own (`d` on a row of the score table is `[day, score]`). The beats stay where the music has them, only the sides change.
- **Masters** (`HARD` in `src/journey.js`): whoever has rowed a place to its end may row it again, faster, with more colours and with music of its own (`assets/song/w40` to `w64`); every point counts one and a half, horns and records are kept apart (`mhorns`, `mbests`).
- **What a place gives** (`PRIZES` in `src/goods.js`, modelled by `tools/blender/cast_prizes.py`): nine things for the head that no money can buy, for three horns in a place; in Valhalla for hearing all three sagas.
- **Whom you leave behind** (`src/chase.js`): the scores of the table and of the game's own people make a ladder that is climbed while rowing. It counts for a medal; nothing of it is shown, because names and numbers on the screen only got in the way.
- **The end of Times Square** (`src/worlds/ball.js`): the shield of the logo comes down between the houses as a great ball of light, every screen shouts RO!, rockets go up (each is one square, painted in the shader) and everybody in the street jumps up.
- **A moment to look:** every chapter but the last has a `tail` in `src/journey.js`: beats after its last big RO in which nothing has to be pressed. The drum leaves the screen, the horns are given, the picture of the place is seen (the cup, the ship in Times Square, the King who waves) and no fire is lost.
- **Nothing that was rowed is lost:** stopping in the pause, or leaving the page, counts and saves the journey (`Career.finish`, half way with `half`). After a pause, a lesson or picking up the beat there is always three, two, one (`resume` in `src/main.js`).
- **When the net breaks:** a place that cannot be fetched is asked for again; between two places the song waits and the game goes on by itself. A save that is damaged is tidied (`tidy` in `src/goals.js`), so the game always opens.
- **Music and waves:** `tune` in `src/journey.js` says which piece belongs to which wave, so a wave can be added in the middle without changing the others; then `node tools/render-audio.mjs w23 w24`.
- **The top of the screen:** a heart that empties, the points, and one line for the way: a shield for every wave of the chapter, the flag of the next place at its end.
- **The lettering:** big words are cut from the same block as the RO mark (white face, red side, a little tilted), in Protest Strike; `--block`, `--fire`, `--line` and `--thin` in `style.css`. Running text is Archivo.
- **Pictures take a quarter of the room** (`src/press.js`): while a place is being built the graphics chip itself packs them into blocks of 4 x 4 points (ASTC), in small pieces between two ROs. The files stay as small as they are. At the start the chip has to pack a picture whose answer is known; if it cannot, or answers wrongly, or fails later, everything goes on with plain pictures. `plain: true` keeps those that would change more than an eye forgives: clothes, cloth and road grain, billboards, leaves, gold. `node test/same.cjs` compares every point of two builds, `test/memory.cjs` says what stays in memory, `test/press.cjs` plays phones that cannot do it. In test pages it only runs with `?test&pack`.
- **Faces and hands** move on the graphics chip: every corner of a face or a hand has a line in a small table of shifts (`tools/blender/alive.py`, from MakeHuman's own expressions) for RO!, blink, glad and sad, and for fingers that close; `faces()` in `src/stage.js` says what everybody feels just now, `GRIP` in `src/fans.js` which movements hold something. The crowd gets five more faces for each figure out of the same table, six skins (`assets/faces_m.webp`, `faces_w.webp`, made by `cast_me.py many`) and six hair colours, chosen by the number of the person. Whoever has a name (number 0) keeps his own face. At rest every mouth is shut (`settle()` measures the lips of each face and brings them together) and only the RO opens it, for less than half a second; whoever is glad smiles with closed lips. What one sees between the lips is a picture on a small curved card (`grin()`, `mouthpic()`): the upper teeth wait out of sight and come down with the RO, the tongue goes with the jaw; MakeHuman's own inside of the mouth is taken out. Moustaches end above the lip on every level, and every build counts holes between head and neck (`whole()`).
- **The stadium** has a big screen (`screen()` in `src/worlds/stadium.js`: the score, today's drummer, RO!, goals), a flag handed down over the heads, flares, and rails on the steps; `tools/blender/weather.py` gives the baked stand its grey.
- **The last screen** says little: why it is over, the place, the points and one sentence. Horns, kroner, place in the table and new medals are small signs with a number that open what they stand for; of all news only the greatest gets the one card (`over` in `src/ui.js`). `test/over.cjs` fails when there are more than 17 words to read.
- **The way:** The player never reads the word "wave": how far it is to the next place is shown with dots only (`dots` in `src/ui.js`), in the story, at the top, in the pause and on the last screen; Valhalla has the sign for without end. When all dots are full the next place opens; when the heart is empty the journey ends, and the last screen says why and how far it was.
- **Points and kroner:** at the end the points turn into kroner (`kroner` in `src/goals.js`). The shop (`src/goods.js` the goods and their prices, `src/shop.js` the screen) sells powers in levels (longer fire, stronger heart, shield, warm start, quick hands, fuller purse) and looks: eight drummers, seven shirts, seven drums, five drum sounds, five fires, five kinds of confetti. The next prize is always shown.
- **Places change by themselves.** The next one is loaded while you row; if a slow phone is not ready, the song waits.
- **Why again:** up to three horns per chapter, a record for every place you start from, missions, one challenge a day, drummers to unlock. You can start from any chapter you have reached.
- **The cover:** from the first moment the crew stands before the fjord (`tools/title.cjs` takes the picture with the game's own models, in two layers), below it the loading bar with a word of advice, then "tap to start". No scene is drawn behind it.
- **Things to do:** three missions of your level, three tasks a day, three a week, and eighteen medals with three steps each (`src/quests.js`); all of them pay kroner, all three together bring a gift. `src/goals.js` counts, and counts a journey only once, also when it goes on after a fall.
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
    node --test test/figures.test.mjs   # everybody has two whole hands
    node test/over.cjs               # the last screen: everything can be read, on short, narrow and wide phones
    node test/flow.cjs               # around a journey: stopping, leaving, coming back, a net that breaks
    node test/packed.cjs             # the menu with pictures packed for the chip, as on phones (?test leaves that out): a sheet must never hold its own pieces back
    node test/maker.cjs              # making a drummer: after the account, as a guest, paying, leaving, every size of phone
    node test/waste.cjs 0 1 2 …      # how often every point of the screen is painted before the picture is done, and by whom: most Android phones really paint what is hidden later
    node test/daily.cjs              # the journey of the day over forty nights, masters, prizes, rivals, by touching them
    node test/net.cjs                # a line that drops out, and a score table with a cheat in it
    node test/monkey.cjs 60 1 2      # a hand that presses everything it sees: seconds, seed, how many at once
    node test/card.cjs               # the picture to share: made, readable, handed over, on five kinds of phones
    node test/teach.cjs              # the lesson for each colour: once, in time, and the game goes on
    node test/tough.cjs              # a call, three fingers, a pause in a long RO, turning the screen, lost graphics
    node test/smooth.cjs 4           # a phone four times slower: how long does it ever stand still, and when?
    SHORT=1 node test/cost.cjs 0 6   # what one picture costs in each place (compare, do not trust the number)
    node test/same.cjs <old build> 0 1 2   # not one point of the picture may change when something is made faster
    node test/mix.cjs storm          # can you hear the drum over the storm on a phone's loudspeaker?
    node test/heard.cjs              # does sound come out, on phones that make it difficult?
    node test/devices.cjs            # nine kinds of phone: does Start really start, with any sound system or none?
    node test/soak.cjs 0 2 4 6       # the whole story in real pages: errors, anything not drawn, memory
    node --test test/account.test.mjs   # accounts: register, sign in, delete, two phones, no network
    node test/menu.cjs               # a player's whole way through the menu, four screens, three languages
    node test/journey.cjs out.png 390 844 '5,38.5' '8,22,1'   # pictures: chapter, beat, wave

`src/journey.js` holds the chapters, tempos and all story texts; `src/row.js` the rules; `src/goals.js` missions and rewards; `src/worlds/` one file per place; `src/stage.js` what all places share. `src/main.js` turns what happens into picture and sound.

## Smooth on phones, at full quality
The picture never gets coarser and nothing is ever left out of it; `test/same.cjs` draws the same moments with an old and a new build and compares every point. What makes it light instead:
- **Only what you see** (`src/sight.js`): people and things outside the picture are left out before they reach the graphics chip, the rest is drawn from near to far.
- **Well written models** (`tools/tighten.mjs`, run it after exporting new ones): the same triangles in an order that lets corners be shared; simpler versions get short lists of their own; a bone nobody hangs on is not looked up.
- **The other cores do the heavy work** (`src/aside.js`): pictures and models are opened away from the core that draws and listens to your thumb. Phones that cannot do that use the old way, one small piece per picture and only between two ROs (`door`, `breathe`). The next place is then sent to the graphics chip and drawn once on a single point (`warm`), so that arriving there stops nothing.
- In the menu the phone is free for the thumb. The places are shown by pictures that slide past side by side (`src/leaf.js`); no place is built there, only its files are fetched (`src/needs.json`, written by `tools/needs.cjs`), and building waits for START. Behind an open sheet nothing is drawn. Measured in two engines, Chromium and WebKit: fading words cost more than sliding pictures.
- What the water mirrors and the northern lights are worked out over two pictures instead of one. Screens of 120 Hz are drawn at an even 60 (`src/pace.js`).
- If the graphics chip is taken away, the save is kept and the page comes back by itself.

## Heard on phones
You play by ear, so drum and RO always stand in front. A phone's loudspeaker plays next to nothing below 200 Hz: `tools/drum.py` gives the deep drum overtones, skin and beater that it can play. Music and wind step back for a moment at every beat (`group` in `src/sound.js`). `test/mix.cjs` measures it through a simulated phone speaker, `test/heard.cjs` whether anything comes out at all: with the silent switch on, after a call, with a sound card that died.

## Accounts
`src/account.js` asks for a player name, a password and a country, and nothing else. It has two drivers with the same calls. `Device` keeps accounts in this browser (the password only as a salted PBKDF2 hash) and is used while `SERVER` in `src/server.js` is `null`, as on the preview page. `Server` keeps them online: the password goes to Firebase Authentication and to nobody else, everything besides goes through the one function in `server/functions/index.js`; phones never touch the database themselves. It is set up (`server/kur.sh`, told in `server/KURULUM.md`) and its address stands in `src/server.js`; the preview page (`./build.sh text`) and all tests keep away from it. After a change to the function, run the line in `KURULUM.md` again.

`src/menu.js` draws the title screen, forms, home and settings. The RO mark comes from `tools/blender/ro.py` (materials from `logo.py`), the portraits from `portrait2.py` and `tools/busts.cjs`, both packed by `pack_ui.py`; the flags from `tools/flags.mjs`, the typeface from `tools/fonts.py`, the still pictures of the places from `tools/posters.cjs` (run it again after changing a place). `store/icon-1024.png` is a first app icon.

## Score table
`src/scores.js` puts players and countries in order; a country has what its players' best journeys come to together. The rows come from the players of this device (`Local`) or, on the preview page, from the page's own database (`Page`: one paper per visitor, `scores/<id>`, writable only by that visitor). Rows from outside are checked before they are shown. The real game has one table for everybody (`World`). **A score is never taken from a phone:** while one rows, `src/tape.js` writes down every step of time and every press, a byte or three each; the server rows the tape again by the same rules (`server/rules.src.js`, packed by `server/build.sh`) and counts for itself, to the last point. Tapes of machines are turned away, tapes rowed without a line wait on the phone. Whenever something in `row.js`, `journey.js` or `daily.js` changes what a journey is worth, `test/tape.test.mjs` says so: count `RULES` up by one, run `server/build.sh`, and keep the older files for phones that have not been updated. The table is one paper of 200 rows and the sums of all countries, so that a look at it costs one reading. `node test/server.mjs` and `node test/online.cjs` play players and cheats against the server on this machine, or, with `API`, `AUTH` and `KEY`, against the real one, and take everybody away again. `src/board.js` draws it.

## Where things come from
Everything is modelled and lit by the scripts in `tools/blender/` (Blender as a Python module; paths inside expect `~/work`): `lm.py` builds places from photographed surfaces and bakes their light, `cast*.py` makes people, `sculpt.py` single sculptures, `fjord_r.py`, `lofoten.py` and `manhattan.py` the far landscapes. After a bake run `lods.sh`. Music: `tools/song.js`, one piece per wave, rendered by `tools/render-audio.mjs`. Ambience: `tools/blender/ambience.py`. Menu pictures: `tools/thumbs.cjs`.

Sources: MakeHuman community assets (CC0), CMU Graphics Lab Motion Capture Database, Poly Haven and ambientCG (CC0), field recordings from freesound.org (CC0), the crowd's "RO!" from the first game, Protest Strike and Archivo (OFL), three.js (MIT), country-flag-icons (MIT). Trees: "Oak Trees" and "Pine Tree" by LOLIPOP (sketchfab.com/lolipop_1707), CC BY 4.0; they must stay credited in the game (Drummer, Credits).

## Not there yet
The app on a real iPhone. No purchases, no ads.

## The app

`app/` holds the shells for Android and iOS (Capacitor, `com.vikingraid.ro`, the id of the old game, so that it is an update). `cd app && npm install && ./build.sh` builds the game, adds the bridge (`app/src/native.js`: taps one can feel, sharing, the button back, the screen that stays on) and puts both into the shells.

- Android: `cd android && ./gradlew assembleDebug` for one to try, which sits beside the one from the store; `bundleRelease` for the store, signed with `app/imzala.cmd`
- iOS: built and rowed through on GitHub's Macs, see `RELEASE.md`; or `ios/App/App.xcodeproj` on a Mac
- `app/version.sh 2.1.0` gives both shells the number of the next upload. **How an update is made, and what must not break for players who do not update, stands in `RELEASE.md`**
- `app/studio.sh out`: the Android project as one folder of its own, to be opened and signed in Android Studio
- `store/yukle.sh`: one line in Google's Cloud Shell signs the package and puts it into Google Play (test, 20 %, everyone, stop); `store/play.mjs` talks to the Play Developer API
- `store/`: texts and pictures for the stores. `server/site.src.mjs`: the public pages for privacy and deleting an account
