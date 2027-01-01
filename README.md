# POLARA

Finler kuzey ışığına *revontulet* der: tilki ateşi. Bir tilki gece karın üstünde koşar, kuyruğu kara değer, kıvılcımlar göğe sıçrar.
Bu oyunda o tilki sensin. Tek parmak: **dokun, zıpla; basılı tut, yüksel; bırak, süzül.** Gölge kuzgunun çevresinde halka kapanınca aynı dokunuş ışık vuruşuna dönüşür: vur, sek, yere inmeden sıradakine vur. Her sahnenin sonunda üç kapı var, geçtiğin kapının gücü o gece senin. Arada Gece Kuzgunu ve Midgard Yılanı çıkar. Işığın azalınca Karanlık yetişir. Kar ışık verir, gökyüzü ışık harcar, buz haleleri puan kazandırır.

- On gerçek yer: Reine, Trollfjord, Narvik, Senja, Tromsø, Lyngen, Alta, Finnmarksvidda, Nordkapp, Svalbard. Dağlar Kartverket'in yükseklik verisinden, yıldızlar gerçek gökyüzünden.
- Yerler 30 kısa sahneye bölünmüş, her birinin üç görünümü var; her gece başka bir parkur, bütün yerleri görmüş oyuncuya başka bir sıra. Çatılar, tren, şehir damları, kayak rampası, köprü, gemi, balina, çığ, sis denizi, fenerler, taş troller, sonbahar ormanı, kar fırtınası, buzul, buz mağarası, yıldız yağmuru.
- Kıvılcım toplanır, yedi tilki ve beş güç onunla açılır. Günün gecesi herkese aynıdır. Kar kristalleri, 40 iş, 16 rütbe, yedi günlük seri.
- Müzik ve sesler gerçek çalgı ve gerçek hava kayıtlarından; aynı anda tek müzik, tek hava sesi ve en fazla birkaç efekt duyulur; her hale o anki akora uyan bir teldir.
- Her gecenin en güzel anı bir kartpostala dönüşür.
- Altı dil (tr, en, no, fr, es, it), yatay ve dikey ekran, çevrimdışı oynanır. Hesap ve sıralama isteğe bağlıdır.

## Çalıştırma

```bash
npm install
npm run dev        # geliştirme
npm run build      # dist/
npm run preview
```

## Denetleme

```bash
node test/pilots.mjs                     # yapay oyuncular: beş ustalık düzeyi ne kadar dayanıyor
npx vite preview --port 5300 &           # aşağıdakiler playwright ister
node test/world.mjs                      # köprüler, çatılar, sürüler ve dikenler: hepsi bağlı, hepsi geçilebilir mi
node test/touch.mjs                      # her dokunuş zıplatıyor mu (npm run dev açıkken, gerçek dokunma olaylarıyla)
node test/play.mjs night                 # derlenmiş oyunu baştan sona oynar
node test/play.mjs rooms                 # bütün sayfaları açar
node test/play.mjs meta                  # hediye, tilki, güç, günün gecesi
node test/play.mjs again                 # ışık söner, ikinci şans
```

## Nerede ne var

| Yol | İçerik |
| --- | --- |
| `src/rules.js` | Oyunun kendisi, görüntüsüz: uçuş, ışık, vuruş, kuzgunlar, kapılar, dev düşmanlar. Saniyede 120 adım, aynı dokunuş hep aynı geceyi verir |
| `src/game.js` | Başlangıç, koşu, uyku; kuralları görüntü ve sesle birleştirir |
| `src/journey.js` | Sekiz yer, renkleri, köyleri; kuyruk renkleri |
| `src/goals.js`, `src/store.js` | Defterdeki işler ve telefonda saklananlar (`polara2`) |
| `src/world/` | Arazi, deniz, gökyüzü, şerit, tilki, köyler ve hayvanlar, efektler, kamera |
| `src/ui/` | Yazılar, sayfalar, kartpostal, altı dil |
| `src/sound.js` | Ne zaman neyin ne kadar duyulacağı. Kayıtları `tools/sound.py` hazırlar |
| `src/native.js` | Yalnız uygulamada: titreşim, paylaşma, geri tuşu, ekranın açık kalması |
| `src/online.js`, `functions/`, `firestore.rules` | Hesap ve sıralama (Firebase) |
| `tools/` | Bütün malzemeyi üreten Python betikleri: arazi, yıldızlar, tilki, yapılar, ağaçlar, harita, sesler |
| `public/privacy.html`, `delete-account.html` | Mağazaların istediği sayfalar. Metin `src/ui/legal.js` içinden gelir (`node tools/privacy.mjs`) |
| `android/`, `ios/` | Capacitor 8 kabukları. `tools/app.sh 2.0.1` sürümü artırır, test APK'sını ve Android Studio klasörünü `out/` içine koyar |
| `store/` | Mağaza metinleri, simge, resimler |
| `docs/GOOGLE-PLAY.md` | Yayın adımları, tek tek |

## Dikkat

- Sunucu: `firebase deploy --only firestore:rules,functions --project polara-b2258`. `submitNight`, `submitDay`, `lands` ve `days` olmadan sıralama boş kalır, oyun yine çalışır.
- `public/` içindeki adı değişmeyen bir dosya yenilenirse `public/sw.js` içindeki `CACHE` adı da değişmeli, yoksa tarayıcılar eskisini kullanır.
- `main` dalına giren her şey canlı siteye çıkar.

## Kaynaklar

Yükseklik verisi © Kartverket (CC BY 4.0), Terrain Tiles (AWS Open Data, Mapzen). Yıldızlar ve Samanyolu: d3-celestial © Olaf Frohn (BSD 3-Clause). Kar, kaya ve su yüzeyleri: Poly Haven, ambientCG (CC0). Çalgılar: VSCO 2 CE ve VCSL, Versilian Studios (CC0). Doğa kayıtları: freesound.org katılımcıları (CC0; adlar `tools/sound.py` başında). three.js (MIT). Yazılar: Schibsted Grotesk, Six Caps (SIL OFL 1.1; Türkçe büyük harfler `tools/letters.py` ile eklendi).
