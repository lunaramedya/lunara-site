# Lunara Medya

İstanbul merkezli dijital stüdyo Lunara Medya'nın web sitesi.

## Teknoloji Yığını

- React + Vite + TypeScript
- Tailwind CSS v4
- Framer Motion
- lucide-react
- react-hook-form

## Kurulum

```bash
npm install
npm run dev
```

## Mail Ayarları

Otomatik form gönderimi için `.env.local` veya Vercel Environment Variables içine aşağıdaki alanları tanımlayın:

```bash
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-account@gmail.com
SMTP_PASS=your-app-password
MAIL_TO=your-account@gmail.com
```

## Veri tabanı (isteğe bağlı)

`DATABASE_URL` tanımlıysa iletişim formu kayıtları ve site olayları Postgres'e yazılır. Eski admin paneli kaldırıldı; içerik şimdilik `src/data/siteData.ts` ve `src/data/defaultContent.ts` dosyalarından yönetilir.

## Yönetim paneli ve müşteri bulma

Panel `https://www.lunaramedya.com/#/admin` adresindedir (`/admin` da açılır). Ziyaretçiler giremez: her istek sunucuda oturum ile doğrulanır, oturumlar veritabanında özetlenmiş olarak 72 saat tutulur, 15 dakikada 8 hatalı denemeden sonra giriş durur.

Gerekli ortam değişkenleri (Vercel > Settings > Environment Variables):

| Değişken | Ne için |
| --- | --- |
| `DATABASE_URL` | Neon Postgres (zaten tanımlı) |
| `ADMIN_PASSWORD_HASH` | Yönetici şifresinin özeti. `npm run admin:hash` ile üretin. Yoksa `ADMIN_PASSWORD` kullanılır. |
| `GOOGLE_PLACES_API_KEY` | Google Places API (New): işletme arama, ayrıntı, fotoğraf |
| `META_IG_USER_ID`, `META_ACCESS_TOKEN` | İsteğe bağlı. Instagram Business Discovery ile takipçi ve gönderi verisi |
| `GEMINI_API_KEY` | İsteğe bağlı. Taslakları yapay zekâ ile cilalama |

Akış: Müşteri bul (Google Places) → site incelemesi ve fırsat puanı → kanal önerisi (Instagram / e-posta / yüz yüze, %20 deneme payı ile) → işletmenin gerçek verisiyle demo sayfa (`/d/<kod>`) → kişiye özel taslak → ekip kendi hesabından gönderir ve "Gönderdim" der → takip tarihi ve sonuç → kanal başarısı tablosu. Sistem hiçbir mesajı kendisi göndermez. Ret linki (`/ret/<kod>`) ve ret listesi zorunlu çıkış yolunu sağlar.

Vercel Hobby planı en fazla 12 sunucu fonksiyonuna izin verir; panel tek bir uç noktada (`api/admin/hunter.ts?action=...`) toplanmıştır.

## Build

```bash
npm run build
npm run preview
```

## Bölümler

- Kayan menü + Teklif modalı
- Hero (yörüngeli ay animasyonu)
- Hizmet bandı (marquee)
- Manifesto + problemler
- Hizmetler (bento ızgara)
- Süreç (ay evreleri)
- Seçili işler + demo kartı
- Paketler
- SSS
- İletişim formu (KVKK onaylı)
- Kapanış çağrısı, footer, KVKK sayfası (`#/kvkk`)

## Özelleştirme Notları

- Tüm statik içerik `src/data/siteData.ts` dosyasından yönetilir.
- Form gönderimleri SMTP tabanlı backend endpoint'i üzerinden otomatik mail atar.
- Vercel'de aynı SMTP değişkenlerini `Environment Variables` bölümüne eklemeniz gerekir.
