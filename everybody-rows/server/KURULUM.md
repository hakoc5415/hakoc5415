# Sunucuyu kurmak

Bir kez yapılır. Bilgisayar gerekir (Windows), telefon yetmez.

## 1. Firebase projesi aç

1. <https://console.firebase.google.com> adresine gir, **Proje oluştur** de. Ad: `everybody-rows`. Google Analytics'i kapat.
2. Sol altta plan yazan yere bas, **Blaze** planını seç, eski projende kullandığın ödeme hesabını bağla.
   Ücretsiz sınırların içinde para alınmaz. Aynı ekranda **bütçe uyarısı** kur: 1 dolar yeter, aşılırsa e-posta gelir.

## 2. İki özelliği aç

1. **Build → Authentication → Başla → E-posta/Şifre**: ilk düğmeyi aç, kaydet.
   Oyuncudan e-posta istenmez. Oyun, oyuncu adından bir adres üretir; oraya hiç e-posta gitmez.
2. **Build → Firestore Database → Veritabanı oluştur**: sürüm **Standard**, konum `eur3 (Europe)`, **üretim modu**.

Menü adları biraz farklı görünebilir. Takılırsan ekran görüntüsü at.

## 3. Sunucuyu yükle

1. `sunucu.zip` dosyasını bir klasöre çıkar.
2. `kur.cmd` dosyasına çift tıkla. Proje kimliğini sorar: Firebase'de **Proje ayarları → Proje kimliği**.
3. "TAMAM" yazınca bitti.

## 4. Bana iki şey gönder

**Proje ayarları → Genel** sayfasından:

- **Proje kimliği**
- **Web API anahtarı** (`AIza` ile başlar). Bu gizli değildir, her uygulamanın içinde açıkça durur.

Şifreni ya da kart bilgini gönderme.
