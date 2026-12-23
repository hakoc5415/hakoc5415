# RO! 2

Oyunun sıfırdan tasarımı. Mağazadaki 1.5.x sürümü `www/` içinde duruyor ve bu klasörden etkilenmiyor.

## Fikir

Eski oyunda sahne arkada, oyun ise yandaki çubuktaydı. Burada ikisi aynı şey: **sen gemideki davulcusun.**
Işık çizgileri küreklere ulaşınca dokunursun, mürettebat çeker ve "RO!" diye bağırır. Uzun ışıkta basılı tutarsın.

- **Tek düğme, iki hareket:** kısa çekiş ve uzun çekiş.
- **Can yerine mürettebat:** kaçırdığın her vuruşta bir kürekçi ritmi kaybeder, dört temiz vuruş onu geri getirir.
- **Müziğin yarısı sensin:** davulu ve bağırışı oyuncu çalar, kaçırınca müzikte boşluk duyulur.
- **Gemi her yere gider:** fiyortta suyun, stadyumda binlerce taraftarın elleri üzerinde.
- **Adil skor:** her dünya tam 10.000 puan. Sınıra takılıp reddedilen skor olamaz.

## Dünyalar

| Dünya | Durum | Gemi neyin üzerinde? |
|---|---|---|
| Fiyort | oynanıyor | su, gece yarısı güneşi, sonra kuzey ışıkları |
| Stadyum | oynanıyor | taraftarların elleri |
| AVM | tasarım | yürüyen merdiveni tırmanır |
| Saray | tasarım | uyuyan kralın penceresine yanaşır |
| Stortinget | tasarım | milletvekili sıralarının arasından geçer |
| Times Square | tasarım | sarı taksilerin üzerinde |
| Karl Johan | tasarım | geçit töreninde otobüsün yerine |
| Valhalla | tasarım | bulutların üzerinde, sonsuz ve giderek hızlanan |

## Çalıştırma

```
npm install
npm run v2:build   # v2/dist klasörünü üretir
npm run v2:test    # ritim ve skor kuralları
npm run v2:music   # müziği yeniden üretir (ffmpeg ve Chromium gerekir)
```

| Dosya | İçinde ne var |
|---|---|
| `src/judge.js` | zamanlama, skor, mürettebat kuralları |
| `src/song.js` | iki şarkının notaları ve vuruş haritaları |
| `src/worlds.js`, `sky.js`, `fans.js`, `ship.js`, `track.js` | dünyalar, gökyüzü, taraftarlar, gemi, ışık çizgileri |
| `src/audio.js`, `main.js` | ses saati ve oyun döngüsü |
