#!/bin/sh
# ./app/studio.sh out     the Android project as one folder of its own (out/EverybodyRows), game and plugins inside, to be opened in Android Studio anywhere.
# Run ./app/build.sh first; this only packs what stands in app/android.
set -e; cd "$(dirname "$0")"; OUT=${1:?where to}/EverybodyRows; [ -f android/app/src/main/assets/public/game.js ] || { echo "./app/build.sh first"; exit 1; }
rm -rf "$OUT"; mkdir -p "$OUT/plugins"; tar -C android --exclude=build --exclude=.gradle --exclude=.kotlin --exclude=.idea --exclude=local.properties --exclude=.gitignore -cf - . | tar -C "$OUT" -xf -
# the plugins move in: node_modules/@capacitor/app/android -> plugins/app
sed -n "s/^project(':\(.*\)').*'\.\.\/\(node_modules\/.*\)').*/\1 \2/p" android/capacitor.settings.gradle > "$OUT/list"; [ -s "$OUT/list" ]
while read -r name path; do tar -C "$path" --exclude=build --exclude=src/test --exclude=src/androidTest -cf - . | (mkdir -p "$OUT/plugins/$name"; tar -C "$OUT/plugins/$name" -xf -); done < "$OUT/list"
{ echo "// written by studio.sh"; while read -r name path; do echo "include ':$name'"; echo "project(':$name').projectDir = new File(rootDir, 'plugins/$name')"; done < "$OUT/list"; } > "$OUT/capacitor.settings.gradle"; rm "$OUT/list"
sed -i.bak "s/^include ':app'/rootProject.name = 'EverybodyRows'\n&/; s#new File('./capacitor-cordova-android-plugins/')#new File(rootDir, 'capacitor-cordova-android-plugins')#" "$OUT/settings.gradle"; rm "$OUT/settings.gradle.bak"
# It is unpacked over the folder of the last update, so that Android Studio still knows the key there: a file the game no longer has leaves an empty one in its place
LAST=$(ls shipped/*.txt | sort -V | tail -n 1); grep -v '^#' "$LAST" | while read -r f; do [ -e "$OUT/app/src/main/assets/public/$f" ] || { mkdir -p "$(dirname "$OUT/app/src/main/assets/public/$f")"; : > "$OUT/app/src/main/assets/public/$f"; echo "gone: $f"; }; done
# a folder with a letter like ğ or ş in its name stops the build on Windows otherwise
printf '\nandroid.overridePathCheck=true\n' >> "$OUT/gradle.properties"; du -sh "$OUT" | cut -f1
