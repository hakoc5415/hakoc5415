#!/bin/sh
# tools/app.sh [2.0.1]   the app for the phone: a test APK and the folder for Android Studio, both in out/. With a number: the next version, in both shells.
# Needs node, JDK 21, and ANDROID_HOME with platforms;android-36 (android/local.properties does as well). The signed bundle for the store is made in Android Studio, with the owner's key.
set -e; cd "$(dirname "$0")/.."; G=android/app/build.gradle; P=ios/App/App.xcodeproj/project.pbxproj
if [ -n "$1" ]; then
  echo "$1" | grep -qE '^[0-9]+\.[0-9]+\.[0-9]+$' || { echo "like 2.0.1"; exit 1; }; N=$(($(sed -n 's/^ *versionCode \([0-9]*\)$/\1/p' $G) + 1))
  sed -i.bak -E "s/^( *versionCode )[0-9]+$/\1$N/; s/^( *versionName )\"[^\"]*\"$/\1\"$1\"/" $G; sed -i.bak -E "s/(CURRENT_PROJECT_VERSION = )[0-9]+;/\1$N;/; s/(MARKETING_VERSION = )[0-9.]+;/\1$1;/" $P; rm $G.bak $P.bak; sed -i.bak -E "1,8s/(\"version\": )\"[^\"]*\"/\1\"$1\"/" package.json; rm package.json.bak; grep -q "versionCode $N" $G; echo "$1 ($N)"
fi
npm run build > /dev/null; npx cap sync > /dev/null; mkdir -p out
# sw.js is for browsers only
rm -f android/app/src/main/assets/public/sw.js ios/App/App/public/sw.js
if [ "$2" != "folder" ]; then (cd android && ./gradlew -q assembleDebug); cp android/app/build/outputs/apk/debug/app-debug.apk out/POLARA-test.apk; fi
# the Android project as one folder of its own, game and plugins inside, to be opened in Android Studio on any computer
O=out/POLARA; rm -rf "$O" out/POLARA-android.zip; mkdir -p "$O/plugins"; tar -C android --exclude=build --exclude=.gradle --exclude=.kotlin --exclude=.idea --exclude=local.properties --exclude=.gitignore -cf - . | tar -C "$O" -xf -
sed -n "s/^project(':\(.*\)').*'\.\.\/\(node_modules\/.*\)').*/\1 \2/p" android/capacitor.settings.gradle > "$O/list"; [ -s "$O/list" ]
while read -r n p; do mkdir -p "$O/plugins/$n"; tar -C "$p" --exclude=build --exclude=src/test --exclude=src/androidTest -cf - . | tar -C "$O/plugins/$n" -xf -; done < "$O/list"
{ echo "// written by tools/app.sh"; while read -r n p; do echo "include ':$n'"; echo "project(':$n').projectDir = new File(rootDir, 'plugins/$n')"; done < "$O/list"; } > "$O/capacitor.settings.gradle"; rm "$O/list"
sed -i.bak "s/^include ':app'/rootProject.name = 'POLARA'\n&/; s#new File('./capacitor-cordova-android-plugins/')#new File(rootDir, 'capacitor-cordova-android-plugins')#" "$O/settings.gradle"; rm "$O/settings.gradle.bak"
# a letter like ğ or ş in the path stops the build on Windows otherwise
printf '\nandroid.overridePathCheck=true\n' >> "$O/gradle.properties"; (cd out && zip -q -r POLARA-android.zip POLARA); ls -la out | awk 'NR>1{print $5,$9}'
