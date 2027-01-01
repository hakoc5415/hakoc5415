# POLARA

Finler kuzey ışığına *revontulet* der: tilki ateşi. Bir tilki gece karın üstünde koşar, kuyruğu kara değer, kıvılcımlar göğe sıçrar.
Bu oyunda o tilki sensin. Tek parmak: **basılı tut, yüksel; bırak, süzül.** Kar ışık verir, gökyüzü ışık harcar, buz haleleri puan kazandırır.

- Sekiz gerçek yer: Reine, Trollfjord, Senja, Tromsø, Lyngen, Finnmarksvidda, Nordkapp, Svalbard. Dağlar Kartverket'in yükseklik verisinden, yıldızlar gerçek gökyüzünden.
- Müzik katman katman çalar; her hale, o an çalan akora uyan bir kantele telidir.
- Her gecenin en güzel anı bir kartpostala dönüşür. Defterde 24 iş ve beş kuyruk rengi vardır.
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
npx vite preview --port 5300 &
node test/play.mjs night                 # derlenmiş oyunu baştan sona oynar
node test/play.mjs rooms                 # bütün sayfaları açar
```

## Nerede ne var

| Yol | İçerik |
| --- | --- |
| `src/rules.js` | Oyunun kendisi, görüntüsüz: uçuş, ışık, haleler, bulutlar. Saniyede 120 adım, aynı dokunuş hep aynı geceyi verir |
| `src/game.js` | Başlangıç, koşu, uyku; kuralları görüntü ve sesle birleştirir |
| `src/journey.js` | Sekiz yer, renkleri, köyleri; kuyruk renkleri |
| `src/goals.js`, `src/store.js` | Defterdeki işler ve telefonda saklananlar (`polara2`) |
| `src/world/` | Arazi, deniz, gökyüzü, şerit, tilki, köyler ve hayvanlar, efektler, kamera |
| `src/ui/` | Yazılar, sayfalar, kartpostal, altı dil |
| `src/sound.js` | Ses katmanları |
| `src/online.js`, `functions/`, `firestore.rules` | Hesap ve sıralama (Firebase) |
| `tools/` | Bütün malzemeyi üreten Python betikleri: arazi, yıldızlar, tilki, yapılar, ağaçlar, harita, sesler |
| `public/privacy.html` | Mağazaların istediği gizlilik sayfası |
| `android/`, `ios/` | Capacitor projeleri. **Dikkat:** hâlâ ilk POLARA'nın simge, yön ve sürüm ayarlarını taşıyor |
| `docs/` | Yayın adımları ve mağaza metinleri (ilk POLARA için yazıldı, yayından önce yenilenecek) |

## Yayından önce yapılacaklar

1. `firebase deploy --only firestore:rules,functions --project polara-b2258`: yeni sıralama (`submitNight`, `lands`) için gerekli. İlk oyunun puanlarına dokunmaz.
2. Capacitor ve hedef Android sürümü yenilenecek, yatay kilit kaldırılacak, yeni simge ve açılış ekranı işlenecek.
3. Mağaza resimleri ve metinleri yenilenecek.

## Kaynaklar

Yükseklik verisi © Kartverket (CC BY 4.0), Terrain Tiles (AWS Open Data, Mapzen). Yıldızlar ve Samanyolu: d3-celestial © Olaf Frohn (BSD 3-Clause). Kar, kaya ve su yüzeyleri: Poly Haven, ambientCG (CC0). three.js (MIT). Yazılar: Schibsted Grotesk, Six Caps (SIL OFL 1.1).
