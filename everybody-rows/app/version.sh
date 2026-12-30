#!/bin/sh
# ./app/version.sh 2.1.0     the number of the next update, in both shells; the number behind it, which a store never takes twice, goes up by one
set -e; cd "$(dirname "$0")"; V=$1; echo "$V" | grep -qE '^[0-9]+\.[0-9]+\.[0-9]+$' || { echo "like 2.1.0"; exit 1; }
G=android/app/build.gradle; P=ios/App/App.xcodeproj/project.pbxproj; N=$(($(sed -n 's/^ *versionCode \([0-9]*\)$/\1/p' $G) + 1))
sed -i.bak -E "s/^( *versionCode )[0-9]+$/\1$N/; s/^( *versionName )\"[^\"]*\"$/\1\"$V\"/" $G; sed -i.bak -E "s/(CURRENT_PROJECT_VERSION = )[0-9]+;/\1$N;/; s/(MARKETING_VERSION = )[0-9.]+;/\1$V;/" $P; rm $G.bak $P.bak
grep -q "versionCode $N" $G; grep -q "versionName \"$V\"" $G; [ "$(grep -c "PROJECT_VERSION = $N;" $P)" = 2 ]; [ "$(grep -c "MARKETING_VERSION = $V;" $P)" = 2 ]; echo "$V ($N)"
