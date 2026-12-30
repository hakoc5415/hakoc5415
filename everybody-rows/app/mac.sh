#!/bin/bash
# Everybody Rows on an iPhone: fetches the game, builds it and opens it in Xcode. In the Terminal of a Mac:
#   bash <(curl -fsSL https://raw.githubusercontent.com/hakoc5415/hakoc5415/claude/readme-documentation-review-nuq4gx/everybody-rows/app/mac.sh)
# Again after a change: the same line; what Xcode was told (the team) is kept.
REPO=${REPO:-https://github.com/hakoc5415/hakoc5415.git}; BRANCH=claude/readme-documentation-review-nuq4gx; DIR=${DIR:-$HOME/EverybodyRows}; LOG=${TMPDIR:-/tmp}/everybody-rows.log; : > "$LOG"
say() { printf '\n\033[1m%s\033[0m\n' "$*"; }
stop() { printf '\n\033[1;31mOLMADI:\033[0m %s\n' "$*"; echo "Bu ekranın görüntüsünü Claude'a gönder. Son satırlar:"; tail -n 12 "$LOG"; exit 1; }
say "1/5 Xcode"
if [ -z "$TRY" ]; then
  [ "$(uname)" = Darwin ] || stop "Burası Mac değil."
  V=$(xcodebuild -version 2>> "$LOG" | sed -n 's/^Xcode \([0-9]*\).*/\1/p'); [ -n "$V" ] || { [ -d /Applications/Xcode.app ] && stop "Xcode kurulu ama hazır değil. Şu satırı çalıştır (Mac şifreni ister), sonra buna geri dön:  sudo xcode-select -s /Applications/Xcode.app && sudo xcodebuild -license accept"; stop "Xcode yok. App Store'dan ücretsiz Xcode'u kur, bir kez aç, sonra bu satırı yeniden yapıştır."; }
  echo "Xcode $V"; [ "$V" -ge 26 ] || echo "Not: telefonda denemek için yeter, ama App Store'a yüklemek için Xcode 26 gerekir (App Store > Güncellemeler)."
fi
say "2/5 Node"
ok() { command -v node > /dev/null && [ "$(node -p 'process.versions.node.split(".")[0]')" -ge 22 ]; }
if ! ok; then A=$(uname -m); [ "$A" = arm64 ] || A=x64; H=$HOME/.er-node; [ -x "$H/bin/node" ] || { mkdir -p "$H" && F=$(curl -fsSL https://nodejs.org/dist/latest-v22.x/SHASUMS256.txt | sed -n "s/.* \(node-v.*-darwin-$A\.tar\.gz\)\$/\1/p") && [ -n "$F" ] && curl -fsSL "https://nodejs.org/dist/latest-v22.x/$F" 2>> "$LOG" | tar xz -C "$H" --strip-components 1 || stop "Node indirilemedi."; }; export PATH="$H/bin:$PATH"; fi
ok || stop "Node çalışmadı."; node -v
say "3/5 Oyun indiriliyor"
if [ -d "$DIR/.git" ]; then cd "$DIR" && P=everybody-rows/app/ios/App/App.xcodeproj/project.pbxproj && T=$(sed -n 's/.*DEVELOPMENT_TEAM = \([A-Z0-9]*\);.*/\1/p' "$P" | head -n 1) && git fetch -q origin "$BRANCH" >> "$LOG" 2>&1 && git checkout -q -f FETCH_HEAD >> "$LOG" 2>&1 || stop "Oyun güncellenemedi."
  if [ -n "$T" ]; then perl -pi -e "s/^(\\s*)CODE_SIGN_STYLE = Automatic;\$/\$1CODE_SIGN_STYLE = Automatic;\\n\$1DEVELOPMENT_TEAM = $T;/" "$P"; echo "Takım: $T"; fi
else git clone -q --filter=blob:none --single-branch -b "$BRANCH" "$REPO" "$DIR" >> "$LOG" 2>&1 || stop "Oyun indirilemedi."; cd "$DIR" || exit 1; fi
say "4/5 Hazırlanıyor (birkaç dakika sürebilir)"
npm install --no-audit --no-fund >> "$LOG" 2>&1 || stop "Parçalar indirilemedi."
cd everybody-rows/app && npm install --no-audit --no-fund >> "$LOG" 2>&1 || stop "Uygulama parçaları indirilemedi."
./build.sh >> "$LOG" 2>&1 || stop "Oyun hazırlanamadı."; [ -f ios/App/App/public/game.js ] || stop "Oyun uygulamaya girmedi."
say "5/5 Xcode açılıyor"; [ -n "$TRY$NOOPEN" ] || open ios/App/App.xcodeproj
printf '\n\033[1;32mBİTTİ.\033[0m Şimdi Xcode penceresinde:\n  1. Solda en üstteki mavi App simgesine, sonra Signing & Capabilities sekmesine bas.\n  2. Team yanında kendi hesabını seç.\n  3. iPhone'"'"'u kabloyla bağla, üstte cihaz olarak onu seç.\n  4. Sol üstteki ▶ düğmesine bas.\n'
