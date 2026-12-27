#!/bin/bash
# Everybody Rows into Google Play, from Google's own Cloud Shell, where one is signed in already:
#   bash <(curl -fsSL https://raw.githubusercontent.com/hakoc5415/hakoc5415/claude/readme-documentation-review-nuq4gx/everybody-rows/store/yukle.sh)
# It signs the package with the key that was uploaded to the Cloud Shell, and puts it into the store. Nothing goes to the players before one has said so.
FROM=${FROM:-https://raw.githubusercontent.com/hakoc5415/hakoc5415/claude/readme-documentation-review-nuq4gx/everybody-rows/store}
DIR=$HOME/er-yukle; LOG=$DIR/log.txt; mkdir -p "$DIR"; : > "$LOG"; AAB=$DIR/everybody-rows-2.0.aab
say() { printf '\n\033[1m%s\033[0m\n' "$*"; }
stop() { printf '\n\033[1;31mOLMADI:\033[0m %s\n' "$*"; echo "Bu ekranın görüntüsünü Claude'a gönder. Şifren burada görünmez."; tail -n 8 "$LOG"; exit 1; }
yes() { local a; read -r -p "$1 (e/h): " a; [[ $a == [eEyY]* ]]; }
quiet() { "$@" >> "$LOG" 2>&1; }
upload() { echo "Pencerenin sağ üstündeki üç noktaya (⋮) bas, Yükle (Upload) de ve bilgisayarından $1 seç. Bitince aynı satırı yeniden yapıştır."; exit 1; }

say "1/4 Dosyalar"
command -v gcloud > /dev/null || stop "Burası Google Cloud Shell değil. https://shell.cloud.google.com adresini aç."
WHO=$(gcloud config get-value account 2> /dev/null); [ -n "$WHO" ] && [ "$WHO" != "(unset)" ] || stop "Google hesabın görünmüyor. Yetkilendir (Authorize) düğmesine bas ve satırı yeniden yapıştır."; echo "Hesap: $WHO"
for f in play.mjs texts.md; do curl -fsSL "$FROM/$f" -o "$DIR/$f" 2>> "$LOG" || stop "$f indirilemedi."; done
if [ ! -f "$DIR/1-imza/app-release.aab" ] || [ ! -d "$DIR/2-resimler" ]; then ZIP=$(ls -t "$HOME"/everybody-rows-yukle*.zip 2> /dev/null | head -n 1); [ -n "$ZIP" ] || upload "everybody-rows-yukle.zip dosyasını"; quiet unzip -qo "$ZIP" -d "$DIR" || stop "Zip açılamadı. Yüklemesi yarım kalmış olabilir, yeniden yükle."; fi
echo "Oyun paketi ve resimler tamam."

say "2/4 İmza"
if [ -f "$AAB" ]; then echo "Paket zaten imzalı."; else
  mapfile -t K < <(ls "$HOME"/*.jks "$HOME"/*.keystore "$HOME"/*.JKS 2> /dev/null); [ ${#K[@]} -gt 0 ] || upload "eski oyunun .jks anahtar dosyasını"
  KEY=${K[0]}; if [ ${#K[@]} -gt 1 ]; then for i in "${!K[@]}"; do echo "$((i + 1))) $(basename "${K[$i]}")"; done; read -r -p "Hangisi? (numara): " n; KEY=${K[$((n - 1))]}; [ -f "$KEY" ] || stop "Numara anlaşılmadı."; fi
  command -v jarsigner > /dev/null || { echo "Java kuruluyor..."; quiet sudo apt-get update; quiet sudo apt-get install -y default-jdk-headless || stop "Java kurulamadı."; }
  echo "Anahtar: $(basename "$KEY")"; for t in 1 2 3; do read -r -s -p "Anahtarın şifresi (yazarken görünmez): " PASS; echo; export PASS; keytool -list -keystore "$KEY" -storepass:env PASS > "$DIR/k" 2>> "$LOG" && break; echo "Şifre yanlış."; rm -f "$DIR/k"; done; [ -s "$DIR/k" ] || stop "Şifre üç kez yanlış oldu."
  mapfile -t A < <(grep PrivateKeyEntry "$DIR/k" | cut -d, -f1); rm -f "$DIR/k"; [ ${#A[@]} -gt 0 ] || stop "Bu dosyada imza anahtarı yok."; ALIAS=${A[0]}; if [ ${#A[@]} -gt 1 ]; then for i in "${!A[@]}"; do echo "$((i + 1))) ${A[$i]}"; done; read -r -p "Hangi anahtar? (numara): " n; ALIAS=${A[$((n - 1))]}; fi
  sign() { cp "$DIR/1-imza/app-release.aab" "$DIR/x.aab"; jarsigner -sigalg SHA256withRSA -digestalg SHA-256 -keystore "$KEY" -storepass:env PASS -keypass:env KPASS "$DIR/x.aab" "$ALIAS" >> "$LOG" 2>&1; }
  export KPASS=$PASS; if ! sign; then read -r -s -p "Bu anahtarın kendi şifresi farklı görünüyor, onu yaz: " KPASS; echo; export KPASS; sign || stop "İmzalanamadı."; fi; unset PASS KPASS
  jarsigner -verify "$DIR/x.aab" 2>> "$LOG" | grep -q "jar verified" || stop "İmza tutmadı."; mv "$DIR/x.aab" "$AAB"; echo "İmzalandı."
  yes "Anahtarın buradaki kopyasını sileyim mi? Bilgisayarındaki durur" && rm -f "$KEY" && echo "Silindi."
fi

say "3/4 Google Play izni"
P=${P:-$(cat "$HOME/.everybody-rows" 2> /dev/null || echo everybody-rows-9j0ep)}; SA=yukleyici@$P.iam.gserviceaccount.com
quiet gcloud services enable androidpublisher.googleapis.com iam.googleapis.com iamcredentials.googleapis.com --project "$P" || stop "Google hizmetleri açılamadı."
quiet gcloud iam service-accounts describe "$SA" --project "$P" || quiet gcloud iam service-accounts create yukleyici --display-name="Everybody Rows yukleyici" --project "$P" || stop "Yükleyici hesabı açılamadı."
ok=; for t in 1 2 3 4; do quiet gcloud iam service-accounts add-iam-policy-binding "$SA" --member="user:$WHO" --role=roles/iam.serviceAccountTokenCreator --project "$P" && ok=1 && break; sleep "${WAIT:-10}"; done; [ -n "$ok" ] || stop "Yükleyici hesabına izin verilemedi."
# a key that is good for one hour and is written down nowhere
token() { curl -sS -X POST -H "Authorization: Bearer $(gcloud auth print-access-token 2>> "$LOG")" -H 'Content-Type: application/json' -d '{"scope":["https://www.googleapis.com/auth/androidpublisher"],"lifetime":"3600s"}' "${IAM:-https://iamcredentials.googleapis.com}/v1/projects/-/serviceAccounts/$SA:generateAccessToken" 2>> "$LOG" | sed -n 's/.*"accessToken": *"\([^"]*\)".*/\1/p'; }
fresh() { TOKEN=; for t in 1 2 3 4 5 6 7 8 9; do TOKEN=$(token); [ -n "$TOKEN" ] && break; sleep "${WAIT:-10}"; done; [ -n "$TOKEN" ] || stop "Geçici anahtar alınamadı. Bir dakika sonra satırı yeniden yapıştır."; export TOKEN; }
export AAB PICS=$DIR/2-resimler TEXTS=$DIR/texts.md OLD=$DIR/eski; play() { node "$DIR/play.mjs" "$@" 2>> "$LOG"; }
fresh; play check > "$DIR/c"; r=$?; while [ $r = 3 ]; do
  printf '\nBunu yalnız sen yapabilirsin, bir kez:\n  1. https://play.google.com/console adresinde soldan \033[1mKullanıcılar ve izinler\033[0m (Users and permissions) aç.\n  2. \033[1mYeni kullanıcı davet et\033[0m (Invite new users) de, şu adresi yapıştır:\n\n       \033[1;33m%s\033[0m\n\n  3. \033[1mUygulama izinleri\033[0m (App permissions) sekmesinde eski RO oyununu ekle, \033[1mYönetici\033[0m (Admin) kutusunu işaretle, Uygula de.\n  4. \033[1mDavet et\033[0m (Invite user) düğmesine bas.\n\n' "$SA"
  read -r -p "Bitince Enter'a bas (vazgeçmek için q): " a || exit 1; [[ $a == q* ]] && exit 1; echo "Bakıyorum..."; for t in 1 2 3 4 5 6; do play check > "$DIR/c"; r=$?; [ $r = 3 ] || break; sleep "${WAIT:-10}"; done; [ $r = 3 ] && echo "İzin henüz görünmüyor. Bazen birkaç dakika sürer."
done; [ $r = 0 ] || stop "Google Play'e ulaşılamadı."; echo "İzin tamam."; cat "$DIR/c"

say "4/4 Ne yapayım?"
printf '  1) Önce yalnız bana: dahili test. Oyuncular bir şey görmez. (önerilen)\n  2) Herkese yayınla: mağaza sayfası ve oyun birlikte, önce oyuncuların %%20'"'"'sine\n  3) Oranı %%100 yap\n  4) Yayını durdur\n'
read -r -p "Numara: " n; fresh; case $n in
  1) play test || stop "Dahili teste konulamadı."; printf '\n\033[1;32mBİTTİ.\033[0m Şimdi Play Console > Test > Dahili test > Test kullanıcıları (Testers) sekmesinde kendi e-postanın olduğu listeyi işaretle, alttaki bağlantıyı telefonda aç, kabul et ve Play Store'"'"'dan Güncelle de.\n' ;;
  2) printf '\nBunu bilerek onayla:\n  - Eski oyunun yerini yenisi alacak. Eski puanlar yeni oyuna geçmez.\n  - Mağaza sayfasının yazıları ve resimleri değişecek. Resimler "yapay zekâ ile hazırlandı" diye beyan edilecek.\n  - Gizlilik adresi ve Veri güvenliği formu Play Console'"'"'da yenilenmiş olmalı, yoksa Google geri çevirebilir.\n'
     yes "Gizlilik adresini ve Veri güvenliği formunu yeniledin mi?" || { echo "Önce onları yap (rehberin Formlar bölümü), sonra satırı yeniden yapıştır. Bir şey göndermedim."; exit 1; }
     yes "Herkese yayınlansın mı?" || { echo "Tamam, bir şey göndermedim."; exit 1; }; play herkes || stop "Yayınlanamadı. Mağazada hiçbir şey değişmedi."; printf '\n\033[1;32mBİTTİ.\033[0m\n' ;;
  3) yes "Yeni oyun bütün oyunculara açılsın mı?" && { play tam || stop "Oran değiştirilemedi."; } ;;
  4) yes "Yeni sürümün dağıtımı durdurulsun mu?" && { play dur || stop "Durdurulamadı."; } ;;
  *) echo "Bir şey yapmadım." ;;
esac
