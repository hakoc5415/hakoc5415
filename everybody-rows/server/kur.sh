#!/bin/bash
# Everybody Rows: sets up the whole server by itself, in Google's own Cloud Shell (https://shell.cloud.google.com), where one is signed in already:
#   bash <(curl -fsSL https://raw.githubusercontent.com/hakoc5415/hakoc5415/claude/readme-documentation-review-nuq4gx/everybody-rows/server/kur.sh)
# It makes a project of its own and never touches another one. Run it again after an interruption: it goes on where it was.
FROM=${FROM:-https://raw.githubusercontent.com/hakoc5415/hakoc5415/claude/readme-documentation-review-nuq4gx/everybody-rows/server}
NOTE=$HOME/.everybody-rows; DIR=${DIR:-$HOME/everybody-rows-server}; LOG=$DIR/kur.log; mkdir -p "$DIR/functions/rules" "$DIR/site"; : > "$LOG"
say() { printf '\n\033[1m%s\033[0m\n' "$*"; }
stop() { printf '\n\033[1;31mOLMADI:\033[0m %s\n' "$*"; echo "Bu ekranın görüntüsünü Claude'a gönder. Son satırlar:"; grep -v 'npm notice\|^$' "$LOG" | tail -n 14; exit 1; }
yes() { local a; read -r -p "$1 (e/h): " a; [[ $a == [eEyY]* ]]; }
quiet() { "$@" >> "$LOG" 2>&1; }

say "0/7 Hazırlık"
command -v gcloud > /dev/null || stop "Burası Google Cloud Shell değil. https://shell.cloud.google.com adresini aç."
WHO=$(gcloud config get-value account 2> /dev/null); [ -n "$WHO" ] && [ "$WHO" != "(unset)" ] || stop "Google hesabın görünmüyor. Çıkan pencerede Yetkilendir (Authorize) düğmesine bas ve satırı yeniden yapıştır."
echo "Hesap: $WHO"
for f in firebase.json firestore.rules functions/index.js functions/package.json functions/package-lock.json functions/rules/1.mjs site/{index,privacy,delete}.html site/{site.css,delete.js,ro.webp,icon.png,a.woff2,b.woff2}; do curl -fsSL "$FROM/$f" -o "$DIR/$f" 2>> "$LOG" || stop "$f indirilemedi."; done
cd "$DIR" || stop "klasör açılmadı"
[ -x "$HOME/.er-tools/node_modules/.bin/firebase" ] || quiet npm install --prefix "$HOME/.er-tools" --no-audit --no-fund firebase-tools@latest || stop "Firebase aracı kurulamadı."
fb() { "$HOME/.er-tools/node_modules/.bin/firebase" "$@" --non-interactive; }
if ! quiet fb projects:list; then say "Firebase girişi gerekiyor: çıkan bağlantıyı aç, izin ver, kodu buraya yapıştır."; "$HOME/.er-tools/node_modules/.bin/firebase" login --no-localhost || stop "Giriş yapılmadı."; fi

say "1/7 Proje"
ID=$(cat "$NOTE" 2> /dev/null)
if [ -z "$ID" ]; then ID=everybody-rows-$(tr -dc a-z0-9 < /dev/urandom | head -c 5); quiet fb projects:create "$ID" --display-name "Everybody Rows" || stop "Proje açılamadı."; echo "$ID" > "$NOTE"; fi
[[ $ID == everybody-rows-* ]] || stop "Beklenmeyen proje: $ID"
echo "Proje: $ID"
# kur.sh site: only the public pages (privacy, delete an account), nothing else is touched
if [ "$1" = site ]; then say "Sayfalar"; quiet fb deploy --only hosting --project "$ID" || stop "Sayfalar yüklenemedi."; printf '\n\033[1;32mBİTTİ.\033[0m Sayfalar yenilendi:\n  https://%s.web.app/privacy.html\n  https://%s.web.app/delete.html\n' "$ID" "$ID"; exit 0; fi

say "2/7 Ödeme hesabı (Blaze planı)"
if [ "$(gcloud billing projects describe "$ID" --format='value(billingEnabled)' 2>> "$LOG")" != "True" ]; then
  mapfile -t ACC < <(gcloud billing accounts list --filter=open=true --format='value(name.basename(),displayName)' 2>> "$LOG")
  [ ${#ACC[@]} -gt 0 ] || { echo "Hesabında açık bir ödeme hesabı yok. Şu sayfada Blaze planını seç, kartını kendin gir, sonra aynı satırı yeniden yapıştır:"; echo "https://console.firebase.google.com/project/$ID/usage/details"; exit 1; }
  n=0; if [ ${#ACC[@]} -gt 1 ]; then for i in "${!ACC[@]}"; do echo "$((i + 1))) ${ACC[$i]#*$'\t'}"; done; read -r -p "Hangisi? (numara): " n; [[ $n =~ ^[0-9]+$ && $n -ge 1 && $n -le ${#ACC[@]} ]] || stop "Numara anlaşılmadı."; n=$((n - 1)); fi
  BILL=${ACC[$n]%%$'\t'*}; echo "Ücretsiz sınırların içinde para alınmaz. Sınır aşılırsa bu hesaptan ödenir."
  yes "\"${ACC[$n]#*$'\t'}\" ödeme hesabı bu projeye bağlansın mı?" || { echo "Tamam, bağlamadım. Sunucu onsuz kurulamaz; fikrin değişirse satırı yeniden yapıştır."; exit 1; }
  quiet gcloud billing projects link "$ID" --billing-account="$BILL" || stop "Ödeme hesabı bağlanamadı."
  quiet gcloud services enable billingbudgets.googleapis.com --project "$ID"; if quiet gcloud billing budgets create --billing-account="$BILL" --billing-project="$ID" --display-name="Everybody Rows" --budget-amount=10 --filter-projects="projects/$ID" --threshold-rule=percent=0.1 --threshold-rule=percent=1.0; then echo "Uyarı kuruldu: harcama başlarsa e-posta gelir."; else echo "Harcama uyarısı kurulamadı, gerisi sürüyor."; fi
else echo "Zaten bağlı."; fi

say "3/7 Veritabanı"
quiet gcloud services enable firestore.googleapis.com identitytoolkit.googleapis.com cloudfunctions.googleapis.com run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com eventarc.googleapis.com --project "$ID" || stop "Google hizmetleri açılamadı."
if quiet fb firestore:databases:get "(default)" --project "$ID"; then echo "Zaten var."; else ok=; for t in 1 2 3 4; do quiet fb firestore:databases:create "(default)" --location eur3 --project "$ID" && ok=1 && break; sleep "${WAIT:-20}"; done; [ -n "$ok" ] || stop "Veritabanı açılamadı."; echo "Tamam (Avrupa)."; fi

say "4/7 Uygulama ve giriş ayarı"
quiet fb apps:list WEB --project "$ID"; fb apps:list WEB --project "$ID" 2>> "$LOG" | grep -q "Everybody Rows" || quiet fb apps:create WEB "Everybody Rows" --project "$ID" || stop "Uygulama kaydı açılamadı."
quiet fb deploy --only auth,firestore --force --project "$ID" || stop "Giriş ayarı yapılamadı."; echo "Tamam."

say "5/7 Sunucu (birkaç dakika sürer)"
quiet npm install --prefix functions --no-audit --no-fund || stop "Parçalar indirilemedi."
ok=; for t in 1 2 3; do quiet fb deploy --only functions --force --project "$ID" && ok=1 && break; echo "Google hazırlanıyor, yeniden deniyorum..."; sleep "${WAIT:-60}"; done; [ -n "$ok" ] || stop "Sunucu yüklenemedi."; echo "Tamam."

say "6/7 Gizlilik ve hesap silme sayfaları"
quiet fb deploy --only hosting --project "$ID" || { quiet fb hosting:sites:create "$ID" --project "$ID"; quiet fb deploy --only hosting --project "$ID"; } || stop "Sayfalar yüklenemedi."; echo "https://$ID.web.app/privacy.html"; echo "https://$ID.web.app/delete.html"
KEY=$(fb apps:sdkconfig WEB --project "$ID" 2>> "$LOG" | grep -o 'AIza[0-9A-Za-z_-]\{20,\}' | head -n 1); [ -n "$KEY" ] || stop "Anahtar okunamadı."

say "7/7 Deneme: bir oyuncu gelir, tabloya bakar, gider"
API=${API:-https://europe-west1-$ID.cloudfunctions.net/rows}; AUTH=${AUTH:-https://identitytoolkit.googleapis.com/v1/accounts:}
cat > probe.mjs <<'P'
const [api, auth, key] = process.argv.slice(2), post = async (u, b, t) => { const r = await fetch(u, { method: 'POST', headers: { 'content-type': 'application/json', ...(t ? { authorization: 'Bearer ' + t } : {}) }, body: JSON.stringify(b) }), j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(u.split('?')[0].split('/').pop() + ' ' + r.status + ' ' + JSON.stringify(j).slice(0, 300)); return j; };
const name = 'Kurulum' + Date.now().toString(36).slice(-5), u = await post(auth + 'signUp?key=' + key, { email: name.toLowerCase() + '@rowers.invalid', password: 'deneme-' + Math.random(), returnSecureToken: true }); await post(api, { op: 'join', name, land: 'NO', save: '{}' }, u.idToken); const p = await post(api, { op: 'pull' }, u.idToken); if (p.name !== name) throw new Error('name'); await post(api, { op: 'drop' }, u.idToken); const t = await (await fetch(api)).json(); if (!Array.isArray(t.top)) throw new Error('table'); console.log('ok');
P
ok=; for t in 1 2 3 4 5; do quiet node probe.mjs "$API" "$AUTH" "$KEY" && ok=1 && break; sleep "${WAIT:-15}"; done; [ -n "$ok" ] || stop "Sunucu kuruldu ama deneme geçmedi."
printf '\n\033[1;32mBİTTİ. Her şey çalışıyor.\033[0m\n\nBu iki satırı kopyalayıp Claude'"'"'a gönder:\n\n   Proje:   %s\n   Anahtar: %s\n\n' "$ID" "$KEY"
