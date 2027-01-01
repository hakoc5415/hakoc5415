# POLARA'yı Google Play'e koymak

Sırayla yap. Her adımın sonunda ne görmen gerektiği yazıyor. Takıldığın ekranın fotoğrafını gönder, oradan devam ederiz.

## 1. Telefonda dene
Sana gönderdiğim `POLARA-test.apk` dosyasını telefonuna at, dokun, "yine de yükle" de. Telefonda **POLARA test** adıyla görünür, mağazadaki sürümle karışmaz.

## 2. Sunucuyu güncelle (bir kez)
Bilgisayarında proje klasöründe:
```
git pull
firebase deploy --only firestore:rules,functions --project polara-b2258
```
Sonunda **Deploy complete!** yazar. Yeni sıralamalar (en iyi gece, ülkeler, günün gecesi) bundan sonra çalışır. Oyun bunsuz da oynanır, yalnız sıralama boş kalır.

## 3. Android Studio'da imzalı paketi üret
1. `POLARA-android.zip` dosyasını bir klasöre çıkar. Klasörün yolunda ğ, ş, ı gibi harfler olmasın (örnek: `C:\polara`).
2. Android Studio: **File > Open**, çıkardığın `POLARA` klasörünü seç. Altta "Gradle sync" bitene kadar bekle.
3. **Build > Generate Signed App Bundle / APK > Android App Bundle > Next**.
4. Anahtar: **Create new**. Dosyayı ve iki şifreyi güvenli bir yere kaydet, bir de yedeğini al. POLARA'nın bütün güncellemeleri aynı anahtarla imzalanacak. Şifreyi kimseye, bana da yazma.
5. **Next > release > Create**. Çıkan dosya: `app/release/app-release.aab`.

## 4. Play Console'da uygulamayı aç
**Create app**: ad `POLARA: Run with the Fox`, dil English (United States), Game, Free.

| Bölüm | Cevap |
| --- | --- |
| Privacy policy | `https://hakoc5415.github.io/hakoc5415/privacy.html` |
| Ads | No |
| App access | All functionality is available without special access |
| Content rating | Kategori: Game. Bütün sorulara No. "Users can interact" sorusu: No (yalnız takma ad, ülke ve puan görünür) |
| Target audience | 13 ve üstü. Daha küçük yaş seçilirse Google'ın aileler için ek kuralları başlar |
| News, Health, Finance, Government | No |
| Data safety | aşağıdaki tablo |
| Category | Game > Arcade |
| Contact | norientinndev@gmail.com, https://norientinndev.com |

**Data safety**
| Soru | Cevap |
| --- | --- |
| Veri topluyor mu? | Yes |
| Aktarımda şifreli mi? | Yes |
| Silme istenebilir mi? | Yes, `https://hakoc5415.github.io/hakoc5415/delete-account.html` |
| Hesap nasıl açılıyor? | Username and password |
| Hangi veriler? | Personal info > User IDs (kullanıcı adı). App activity > Other user-generated content: hayır. App activity > Other actions: oyun puanı |
| Amaç | App functionality, Account management. Üçüncü tarafla paylaşım yok, isteğe bağlı |

Gizlilik adresi, bu sürüm `main` dalına alındıktan sonra yeni metni gösterir.

## 5. Mağaza sayfası
Metinler `store/texts.md` içinde. Resimler:
- Simge: `store/icon-512.png`
- Üst bant: `store/pictures/banner-1024x500.png`
- Telefon ekranları: `store/pictures/1-strike.png` ile `8-map.png` arası (1920 x 1080). Aynıları 7 ve 10 inç tablet için de yüklenebilir.

## 6. Önce kendi aranda dene, sonra yayınla
**Testing > Internal testing > Create new release**: `.aab` dosyasını yükle, kendi adresini testçi olarak ekle, gelen bağlantıdan telefonuna kur. Hesabın kişiselse ve 13 Kasım 2023'ten sonra açıldıysa Google yayından önce 12 kişiyle 14 günlük kapalı test ister; şirket hesabında bu şart yoktur. Her şey yolundaysa **Production > Create new release > Promote**.

## Sonraki güncellemeler
`tools/app.sh 2.0.1` yeni sürümü hazırlar (sürüm numarasını artırır, oyunu derler, test APK'sını ve Android Studio klasörünü `out/` içine koyar).

## iPhone
`ios/App/App.xcodeproj` aynı sürümü taşır (Xcode 26, iOS 15 ve üstü). Android yayına girdikten sonra birlikte yaparız.
