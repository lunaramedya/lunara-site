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
