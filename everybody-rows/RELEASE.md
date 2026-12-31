# The next update

For whoever makes it. What the game is and how it is built stands in `README.md`; this is only the way from a wish to the store.

## What players have now
| | Version | From |
|---|---|---|
| Google Play | 2.0.0 (200), December 2026, an update of the old game under the same id. **The screen for making a drummer hangs in it**; 2.0.1 (202) mends that and was uploaded by the owner on 31 December 2026 | game files of commit `dbffccb`; 2.0.1: `2db5a04` |
| App Store | the old game, 1.5, until Apple says yes: 2.0.0 (201) waits for review since 31 December 2026 and goes out by itself afterwards | game files of commit `af15917` |
| Server and public pages | `server/`, Firebase, europe-west1 | set up by `server/kur.sh` |

## What must not break
Not everybody updates. A phone with 2.0.0 goes on talking to the same server.
- **Rules.** Scores are rowed again on the server by the rules the phone had. When anything in `row.js`, `journey.js` or `daily.js` changes what a journey is worth (`test/tape.test.mjs` notices): raise `RULES` in `src/tape.js`, run `server/build.sh`, let `server/functions/index.js` import the new file *beside* the old one, put the server online **before** the app, and after the release raise `SHIPPED` in `server/build.sh` and add the hash in `test/shipped.test.mjs`. Files in `server/functions/rules/` that have shipped are never changed.
- **Lists.** Looks, goods and places are stored by their place in a list: add at the end only.
- **Saves.** `tidy` in `src/goals.js` must open every save of an older version.
- **The id, the key, the number.** `com.vikingraid.ro`, signed with the owner's upload key, `versionCode` always higher.

## The way
1. Make the change; show it on the preview page (`./build.sh text`) before anything that looks different goes further. Optimise without touching the picture (`test/same.cjs`).
2. `./app/version.sh 2.1.0`, then the release texts under "What is new" in `store/texts.md`.
3. Tests: `node --test test/*.test.mjs`, then in a browser `packed menu maker flow daily over net card app teach tough`, `soak` from 0 and from 5, `monkey`, `smooth` and `waste` for every place that was touched.
4. Server first, if it changed. Everything: the line at the top of `server/kur.sh`. Only the public pages: the same line with `site` behind it.
5. `./app/build.sh`, then a debug APK for the owner's phone (`./gradlew assembleDebug`; it sits beside the one from the store as "RO test").
6. `./app/studio.sh out` and zip `out/EverybodyRows`. The owner unpacks it **over** the folder of the last update, so that Android Studio still fills in key and password: Build, Generate Signed App Bundle, Next, release, Create.
7. Play Console: internal test, look at it on a phone, promote to production at 20 %, some days later 100 %. Look at Android vitals in between.
8. Write down what shipped: `app/shipped/<versionCode>.txt` (the files under `assets/public`, as in `200.txt`), the table above, the hash of new rules.

`store/yukle.sh` can do 6 and 7 from Google's Cloud Shell instead, and stop a release; it has only been rehearsed with a stand-in for Google Play.

## The iPhone
Nobody needs a Mac for it. `.github/workflows/iphone.yml` builds the app and rows it through in a simulated iPhone (`test/iphone.sh`) whenever the shell changes. `.github/workflows/iphone-store.yml` does what stands in `store/apple.do`, one word a line, when that file is pushed:
1. `check` what App Store Connect has; `upload` builds, signs and gives the app to TestFlight, `test` puts the owner into a group there and waits for Apple.
2. The owner tries it on an iPhone and answers App Privacy, which has no door for programs.
3. `page` words, pictures (`store/pictures/apple`, 1290 x 2796), reviewer's account as in the version before; `age` lists the answers about age that are missing.
4. `send`, only after the owner has said so. The version is then released by hand after Apple's yes; with `auto` before it, by itself.

It needs the secrets ASC_KEY, ASC_KEY_ID and ASC_ISSUER_ID. `store/apple.mjs` has been held against Apple's own description of the API with a stand-in. Signing and upload worked at the first go (31 December 2026, Xcode 26). **From April 2027 Apple wants Xcode 27:** then change `macos-26` in both workflows. `app/mac.sh` is the other way, with Xcode on one's own Mac; the line has been run on a real one.

## A new machine
Android SDK command line tools with `platforms;android-36`, `platform-tools` and `build-tools;35.0.0` or newer, `ANDROID_HOME` set, JDK 21; `npm install` in `everybody-rows/` and in `app/`. Browser tests need Playwright (`PLAYWRIGHT` is the path to it). If Maven Central answers 429, a Gradle init script can put Google's mirror of it first.

## Open
- The stadium: the flag handed over the heads can for a moment show only blue, white and red without the cross, and then looks like another country's.
- The page for children says that they may play; the audience chosen in Play Console decides whether Google's stricter rules for families apply.
- The opening picture in the game and the cover in the store are two different pictures.

## Tried and taken out again
Do not bring these back without being asked: a running game with lanes; pressing on the drum beats too; words for early and late; a lock on places; a ship at the end of Times Square; Viking music in the chapters; names and falling numbers of rivals on the screen; ribbons under words; the word "wave" for the player; open or grinning mouths; a menu of wood and gilt; a cover with raised arms.
