// İşletmenin gerçek verisiyle (ad, adres, logo, fotoğraflar, saatler, yorumlar) tek sayfalık demo site.
// Sayfada betik yoktur; animasyonlar yalnızca CSS ile yapılır. Uydurma iddia, sahte yorum ya da rakam yazılmaz.
import { escapeHtml as e } from '../http.js';
import type { DemoAssets } from './assets.js';
import type { PlaceDetails } from './places.js';
import { guessSector, stockUrl, type Sector } from './sectors.js';

export type DemoFamily = 'yeme_icme' | 'guzellik' | 'saglik' | 'hizmet' | 'magaza';

export type DemoConfig = {
  family: DemoFamily;
  primary: string;
  accent: string;
  headline: string;
  subheadline: string;
  services: string[];
  cta: 'ara' | 'whatsapp' | 'yol';
};

export type DemoBusiness = {
  name: string;
  category: string | null;
  address: string | null;
  district: string | null;
  phone: string | null;
  googleMapsUri: string | null;
  rating: number | null;
  reviewCount: number | null;
  instagram: string | null;
  lat: number | null;
  lng: number | null;
  source?: string | null;
};

const FAMILY_DEFAULTS: Record<DemoFamily, { primary: string; accent: string; services: string[]; verb: string }> = {
  yeme_icme: { primary: '#7a2e1d', accent: '#f2b84b', services: ['Menü', 'Rezervasyon', 'Paket servis', 'Özel günler'], verb: 'Masanızı ayırtın' },
  guzellik: { primary: '#5b2a4a', accent: '#e8b4c8', services: ['Saç', 'Cilt bakımı', 'Tırnak', 'Gelin paketi'], verb: 'Randevu alın' },
  saglik: { primary: '#0e4a6b', accent: '#5fc4d9', services: ['Muayene', 'Kontrol', 'Tedavi', 'Acil randevu'], verb: 'Randevu alın' },
  hizmet: { primary: '#1d3a5f', accent: '#f0a03c', services: ['Keşif', 'Uygulama', 'Bakım', 'Garanti'], verb: 'Teklif isteyin' },
  magaza: { primary: '#1f2b24', accent: '#c9a96e', services: ['Yeni gelenler', 'Çok satanlar', 'Hediye', 'Online sipariş'], verb: 'Bize ulaşın' },
};

function httpUrl(value: string | null | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

export function guessFamily(category: string | null, types: string[] = []): DemoFamily {
  return guessSector(category, types).family;
}

/** Türkçe bulunma eki: Beşiktaş → Beşiktaş’ta, Kadıköy → Kadıköy’de. */
export function locative(word: string) {
  const lower = word.toLocaleLowerCase('tr-TR');
  const vowels = lower.match(/[aeıioöuü]/g);
  const last = vowels ? vowels[vowels.length - 1] : 'e';
  const back = 'aıou'.includes(last);
  const hard = /[fstkçşhp]$/.test(lower);
  return `${word}’${hard ? 't' : 'd'}${back ? 'a' : 'e'}`;
}

const VERB: Record<DemoFamily, string> = {
  yeme_icme: 'Masanızı ayırtın, sizi bekliyoruz.',
  guzellik: 'Randevunuzu kolayca alın.',
  saglik: 'Randevunuzu kolayca alın.',
  hizmet: 'Bize ulaşın, ihtiyacınızı konuşalım.',
  magaza: 'Mağazamıza bekleriz.',
};

export function defaultDemoConfig(business: DemoBusiness, types: string[] = [], themeColor?: string | null): DemoConfig {
  const sector = guessSector(business.category, types);
  const what = (business.category ?? sector.label).toLocaleLowerCase('tr-TR');
  const where = business.district ? `${locative(business.district)} ` : '';
  return {
    family: sector.family,
    primary: themeColor && usableBrandColor(themeColor) ? themeColor : sector.primary,
    accent: sector.accent,
    headline: business.name,
    subheadline: `${where}${what}. ${VERB[sector.family]}`.replace(/^./, (c) => c.toLocaleUpperCase('tr-TR')),
    services: sector.services,
    cta: business.phone ? 'whatsapp' : 'yol',
  };
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Sitenin marka rengi, üstüne beyaz yazı okunacak kadar koyu ve tamamen siyah değilse kullanılır. */
export function usableBrandColor(hex: string) {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return false;
  const l = luminance(hex);
  return l > 0.008 && l < 0.3;
}

function color(value: string, fallback: string) {
  return /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
}

function waNumber(phone: string | null) {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, '');
  if (digits.startsWith('0')) digits = `9${digits}`;
  if (!digits.startsWith('90')) digits = `90${digits}`;
  return /^905\d{9}$/.test(digits) ? digits : null; // yalnızca cep numarası WhatsApp olabilir
}

function dataNote(source: string | null | undefined) {
  if (source === 'overture') return 'İşletme bilgileri herkese açık Overture Maps verisinden alınmıştır (overturemaps.org; CDLA Permissive 2.0 / Apache 2.0).';
  if (source === 'osm') return 'İşletme bilgileri OpenStreetMap’ten alınmıştır (© OpenStreetMap katkıcıları, ODbL).';
  if (source === 'manuel') return '';
  return 'İşletme bilgileri, fotoğraflar ve yorumlar Google Haritalar’dan alınmıştır.';
}

const SMALL_WORDS = new Set(['ve', '&', 'the', 'and', 'ile', 'de', 'da', '-', '|']);

/** Logo bulunamazsa işletme adından baş harfli şık bir rozet. */
export function monogram(name: string) {
  const words = name
    .replace(/[^\p{L}\p{N}\s&-]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w && !SMALL_WORDS.has(w.toLocaleLowerCase('tr-TR')));
  const letters = (words.length >= 2 ? words[0][0] + words[1][0] : (words[0] ?? name).slice(0, 2)).toLocaleUpperCase('tr-TR');
  return letters || 'L';
}

type Img = { src: string; large: string; alt: string; credit: string; stock: boolean };

function todayHours(hours: string[] | undefined) {
  if (!hours?.length) return null;
  const days = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
  const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Istanbul' }));
  const name = days[now.getDay()];
  const line = hours.find((h) => h.toLocaleLowerCase('tr-TR').startsWith(name.toLocaleLowerCase('tr-TR')));
  return line ? line.split(': ').slice(1).join(': ') : null;
}

export function renderDemoHtml(input: {
  business: DemoBusiness;
  details: PlaceDetails | null;
  config: DemoConfig;
  token: string;
  agency: { brandName: string; website: string; phone: string; email: string };
  assets?: DemoAssets | null;
  types?: string[];
}) {
  const { business: b, details, config, token, agency } = input;
  const assets = input.assets ?? null;
  const fam = FAMILY_DEFAULTS[config.family] ?? FAMILY_DEFAULTS.hizmet;
  const sector: Sector = guessSector(b.category, input.types ?? [], config.family);
  const primary = color(config.primary, fam.primary);
  const accent = color(config.accent, fam.accent);
  const onPrimary = luminance(primary) > 0.45 ? '#141414' : '#ffffff';
  const t = encodeURIComponent(token);
  const googlePhotos = details?.photos ?? [];
  const reviews = (details?.reviews ?? []).filter((r) => r.text && r.rating >= 4).slice(0, 3);
  const wa = waNumber(b.phone);
  const tel = b.phone ? b.phone.replace(/[^\d+]/g, '') : null;
  const mapsHref = httpUrl(b.googleMapsUri);
  const agencyHref = httpUrl(agency.website) ?? 'https://www.lunaramedya.com';
  const agencyWa = waNumber(agency.phone);
  const ctaHref =
    config.cta === 'whatsapp' && wa ? `https://wa.me/${wa}` : config.cta === 'ara' && tel ? `tel:${tel}` : mapsHref ?? '#iletisim';
  const ctaLabel = config.cta === 'whatsapp' && wa ? 'WhatsApp’tan yazın' : config.cta === 'ara' && tel ? 'Hemen arayın' : 'Yol tarifi alın';
  const second =
    config.cta !== 'ara' && tel ? { href: `tel:${tel}`, label: 'Bizi arayın' } : mapsHref && !ctaHref.startsWith('https://www.google') && ctaHref !== mapsHref ? { href: mapsHref, label: 'Yol tarifi' } : { href: '#iletisim', label: 'İletişim' };
  const ext = (href: string) => (href.startsWith('http') ? ' target="_blank" rel="noopener"' : '');
  const mapQuery = b.lat && b.lng ? `${b.lat},${b.lng}` : encodeURIComponent(`${b.name} ${b.address ?? ''}`);
  const today = todayHours(details?.hours);

  // Görseller: önce Google fotoğrafları, sonra işletmenin kendi sitesi; yetmezse temsili sektör fotoğrafı.
  const own: Img[] = [
    ...googlePhotos.slice(0, 8).map((p, i) => ({
      src: `/d/${t}/foto/${i}?w=800`,
      large: `/d/${t}/foto/${i}?w=1600`,
      alt: `${b.name} fotoğraf ${i + 1}`,
      credit: `Fotoğraf: ${p.attributions.map((a) => a.displayName).join(', ') || 'Google kullanıcısı'} · Google`,
      stock: false,
    })),
    ...(assets?.photos ?? []).map((_, i) => ({
      src: `/d/${t}/gorsel/${i}`,
      large: `/d/${t}/gorsel/${i}`,
      alt: `${b.name} fotoğraf`,
      credit: 'İşletmenin web sitesinden',
      stock: false,
    })),
  ];
  const stock: Img[] = sector.stock.map((id) => ({ src: stockUrl(id, 900), large: stockUrl(id, 1800), alt: `${sector.label} için temsili görsel`, credit: 'Temsili görsel · Unsplash', stock: true }));
  const pool = [...own, ...stock.filter(() => own.length < 4)];
  const hero = pool[0];
  const heroSide = pool[1] ?? null;
  const gallery = pool.slice(2, 8).length >= 2 ? pool.slice(2, 8) : own.length > 2 ? own.slice(1, 7) : [];
  const usedStock = [hero, heroSide, ...gallery].some((i) => i?.stock);
  const usedSite = (assets?.photos?.length ?? 0) > 0 || !!assets?.logo;

  const logo = assets?.logo
    ? `<span class="logo-img"><img src="/d/${t}/logo" alt="${e(b.name)} logosu"></span>`
    : `<span class="mono" aria-hidden="true">${e(monogram(b.name))}</span>`;
  const heading = sector.serif ? "'Instrument Serif', Georgia, serif" : "'Archivo', system-ui, sans-serif";
  const headingWeight = sector.serif ? 400 : 800;
  const services = config.services.slice(0, 8);
  const marquee = [...services, b.district ?? '', b.category ?? ''].filter(Boolean);
  const imgTag = (img: Img, cls: string, eager = false) =>
    `<figure class="${cls}"><img src="${e(img.src)}" srcset="${e(img.src)} 800w, ${e(img.large)} 1600w" sizes="(max-width: 760px) 100vw, 50vw" alt="${e(img.alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}><figcaption>${e(img.credit)}</figcaption></figure>`;
  const stars = (n: number) => '★★★★★'.slice(0, Math.round(n)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(n));

  return `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow, noarchive">
<meta name="theme-color" content="${primary}">
<title>${e(b.name)} | Tasarım önizlemesi</title>
<meta name="description" content="${e(config.subheadline)}">
<style>
@font-face{font-family:'Archivo';font-style:normal;font-weight:100 900;font-display:swap;src:url(/demo-fonts/archivo-latin-ext-wght-normal.woff2) format('woff2');unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}
@font-face{font-family:'Archivo';font-style:normal;font-weight:100 900;font-display:swap;src:url(/demo-fonts/archivo-latin-wght-normal.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
@font-face{font-family:'Instrument Serif';font-style:normal;font-weight:400;font-display:swap;src:url(/demo-fonts/instrument-serif-latin-ext-400-normal.woff2) format('woff2');unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}
@font-face{font-family:'Instrument Serif';font-style:normal;font-weight:400;font-display:swap;src:url(/demo-fonts/instrument-serif-latin-400-normal.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
@font-face{font-family:'Instrument Serif';font-style:italic;font-weight:400;font-display:swap;src:url(/demo-fonts/instrument-serif-latin-ext-400-italic.woff2) format('woff2');unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}
@font-face{font-family:'Instrument Serif';font-style:italic;font-weight:400;font-display:swap;src:url(/demo-fonts/instrument-serif-latin-400-italic.woff2) format('woff2');unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
:root{--p:${primary};--a:${accent};--onp:${onPrimary};--ink:#17161a;--muted:#5f5d66;--bg:color-mix(in srgb,var(--a) 7%,#fbfaf7);--card:#fff;--line:color-mix(in srgb,var(--ink) 10%,transparent);--h:${heading};--hw:${headingWeight};--r:22px}
*{box-sizing:border-box}html{scroll-behavior:smooth;-webkit-text-size-adjust:100%}
body{margin:0;font-family:'Archivo',system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;color:var(--ink);background:var(--bg);line-height:1.6;font-size:17px;-webkit-font-smoothing:antialiased}
img{max-width:100%;display:block}a{color:inherit}
.wrap{width:min(1180px,100% - 40px);margin-inline:auto}
h1,h2,h3{font-family:var(--h);font-weight:var(--hw);letter-spacing:${sector.serif ? '-.01em' : '-.035em'};line-height:1.02;margin:0}
.ribbon{background:#0d0f14;color:#e9e9ee;font-size:13px;text-align:center;padding:9px 16px;line-height:1.45}
.ribbon b{color:#fff}.ribbon a{color:var(--a);font-weight:600;text-decoration:none;white-space:nowrap}
.nav{position:sticky;top:0;z-index:20;background:color-mix(in srgb,var(--bg) 82%,transparent);backdrop-filter:saturate(1.6) blur(14px);-webkit-backdrop-filter:saturate(1.6) blur(14px);border-bottom:1px solid var(--line)}
.nav .wrap{display:flex;align-items:center;gap:18px;height:72px}
.brand{display:flex;align-items:center;gap:12px;text-decoration:none;min-width:0}
.brand b{font-weight:700;font-size:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-.01em}
.mono{width:44px;height:44px;flex:none;border-radius:14px;display:grid;place-items:center;background:var(--p);color:var(--onp);font-family:'Instrument Serif',Georgia,serif;font-size:22px;letter-spacing:.02em;box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--a) 70%,transparent)}
.logo-img{height:46px;min-width:46px;max-width:150px;flex:none;border-radius:12px;background:#fff;padding:5px 8px;display:grid;place-items:center;box-shadow:0 1px 0 var(--line),0 6px 18px rgba(0,0,0,.06)}
.logo-img img{max-height:36px;width:auto;object-fit:contain}
.links{margin-left:auto;display:flex;gap:26px;font-size:15px}.links a{text-decoration:none;color:var(--muted);transition:color .2s}.links a:hover{color:var(--ink)}
.btn{display:inline-flex;align-items:center;gap:10px;background:var(--p);color:var(--onp);padding:15px 24px;border-radius:999px;text-decoration:none;font-weight:650;font-size:16px;transition:transform .25s cubic-bezier(.2,.8,.2,1),box-shadow .25s;box-shadow:0 12px 30px -12px color-mix(in srgb,var(--p) 80%,transparent)}
.btn:hover{transform:translateY(-2px);box-shadow:0 18px 36px -14px color-mix(in srgb,var(--p) 90%,transparent)}
.btn.ghost{background:transparent;color:var(--ink);box-shadow:inset 0 0 0 1.5px var(--line)}
.btn.small{padding:10px 18px;font-size:14px}
.btn svg{width:18px;height:18px}
@media(max-width:860px){.links{display:none}.nav .btn.small{margin-left:auto}}
.hero{padding:64px 0 40px;position:relative;overflow:hidden}
.hero:before{content:"";position:absolute;inset:-30% -10% auto auto;width:60vw;height:60vw;max-width:780px;max-height:780px;border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--a) 40%,transparent),transparent 65%);filter:blur(10px);z-index:-1}
.hero .wrap{display:grid;grid-template-columns:1.05fr 1fr;gap:56px;align-items:center}
@media(max-width:900px){.hero .wrap{grid-template-columns:1fr;gap:36px}.hero{padding-top:36px}}
.eyebrow{display:inline-flex;align-items:center;gap:10px;font-size:13px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--p)}
.eyebrow:before{content:"";width:28px;height:2px;background:var(--a)}
.hero h1{font-size:clamp(44px,7.4vw,92px);margin:18px 0 18px}
.hero h1 em{font-style:italic;color:var(--p)}
.hero p.sub{font-size:clamp(18px,2vw,21px);color:var(--muted);max-width:540px;margin:0 0 30px}
.actions{display:flex;flex-wrap:wrap;gap:12px}
.facts{display:flex;flex-wrap:wrap;gap:10px;margin:30px 0 0;padding:0;list-style:none}
.facts li{display:inline-flex;align-items:center;gap:8px;background:var(--card);border:1px solid var(--line);border-radius:999px;padding:8px 14px;font-size:14px;color:var(--muted)}
.facts b{color:var(--ink);font-weight:650}.facts .star{color:#e5a100}
.media{position:relative;min-height:520px}
@media(max-width:900px){.media{min-height:0}}
.media figure{margin:0;position:absolute;overflow:hidden;border-radius:28px;background:color-mix(in srgb,var(--p) 25%,#ddd);box-shadow:0 30px 60px -28px rgba(0,0,0,.45)}
.media figure img{width:100%;height:100%;object-fit:cover;transition:transform 1.2s cubic-bezier(.2,.8,.2,1)}
.media figure:hover img{transform:scale(1.04)}
.media .m1{inset:0 18% 8% 0}.media .m2{width:46%;height:44%;right:0;bottom:0;border:6px solid var(--bg)}
.media.single .m1{inset:0}
@media(max-width:900px){.media figure{position:relative;inset:auto!important;width:100%!important;height:auto!important;aspect-ratio:4/3}.media .m2{display:none}}
figcaption{position:absolute;left:12px;bottom:10px;font-size:11px;color:#fff;background:rgba(0,0,0,.42);padding:3px 9px;border-radius:999px;backdrop-filter:blur(4px)}
.badge-card{position:absolute;left:-18px;bottom:28px;background:var(--card);border-radius:18px;padding:14px 18px;box-shadow:0 20px 40px -20px rgba(0,0,0,.35);display:flex;gap:12px;align-items:center;font-size:14px;z-index:2;max-width:260px}
.badge-card .ic{width:40px;height:40px;border-radius:12px;background:var(--a);display:grid;place-items:center;flex:none;color:#1a1a1a}
.badge-card .ic svg{width:20px;height:20px}.badge-card small{display:block;color:var(--muted);font-size:12px}
@media(max-width:900px){.badge-card{left:12px;bottom:auto;top:12px}}
.marquee{border-block:1px solid var(--line);background:var(--p);color:var(--onp);overflow:hidden;white-space:nowrap;padding:18px 0}
.marquee .track{display:inline-flex;gap:48px;animation:slide 38s linear infinite;padding-left:48px}
.marquee span{font-family:var(--h);font-weight:var(--hw);font-size:clamp(22px,3vw,34px);display:inline-flex;align-items:center;gap:48px}
.marquee span:after{content:"✦";color:var(--a);font-size:.7em}
@keyframes slide{to{transform:translateX(-50%)}}
section.block{padding:96px 0}
@media(max-width:700px){section.block{padding:68px 0}}
.head{display:flex;flex-wrap:wrap;align-items:end;justify-content:space-between;gap:20px;margin-bottom:40px}
.head h2{font-size:clamp(34px,5vw,58px)}.head p{color:var(--muted);max-width:440px;margin:0}
.kicker{font-size:13px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--p);margin-bottom:12px;display:block}
.services{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(240px,1fr))}
.svc{background:var(--card);border:1px solid var(--line);border-radius:var(--r);padding:28px;position:relative;overflow:hidden;transition:transform .35s cubic-bezier(.2,.8,.2,1),box-shadow .35s}
.svc:hover{transform:translateY(-4px);box-shadow:0 24px 50px -30px rgba(0,0,0,.35)}
.svc .n{font-family:var(--h);font-size:15px;color:var(--p);font-weight:700;letter-spacing:.06em}
.svc h3{font-size:clamp(24px,2.4vw,30px);margin:42px 0 8px}
.svc p{margin:0;color:var(--muted);font-size:15px}
.svc:after{content:"";position:absolute;right:-40px;top:-40px;width:120px;height:120px;border-radius:50%;background:color-mix(in srgb,var(--a) 30%,transparent);transition:transform .5s}
.svc:hover:after{transform:scale(1.4)}
.note{font-size:13px;color:var(--muted);margin-top:18px}
.gallery{columns:3 260px;column-gap:14px}
.gallery figure{margin:0 0 14px;break-inside:avoid;border-radius:20px;overflow:hidden;position:relative;background:#ddd}
.gallery figure:nth-child(3n+1) img{aspect-ratio:4/5}.gallery figure:nth-child(3n+2) img{aspect-ratio:4/3}.gallery figure:nth-child(3n) img{aspect-ratio:1}
.gallery img{width:100%;object-fit:cover;transition:transform 1s cubic-bezier(.2,.8,.2,1)}.gallery figure:hover img{transform:scale(1.05)}
.dark{background:#111014;color:#f3f1ee}.dark .head p,.dark .muted{color:#b9b5bf}.dark .kicker{color:var(--a)}
.reviews{display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(280px,1fr))}
.review{background:#1b1a20;border:1px solid #2a2930;border-radius:var(--r);padding:28px;display:flex;flex-direction:column;gap:16px}
.review .s{color:#f5b301;letter-spacing:3px}.review q{font-family:var(--h);font-size:${sector.serif ? '24px' : '19px'};line-height:1.35;quotes:"“" "”"}
.review small{color:#9c98a3;margin-top:auto}
.visit{display:grid;grid-template-columns:1fr 1.1fr;gap:20px}
@media(max-width:860px){.visit{grid-template-columns:1fr}}
.panel{background:var(--card);border:1px solid var(--line);border-radius:var(--r);padding:32px}
.row{display:flex;gap:14px;padding:16px 0;border-bottom:1px solid var(--line)}.row:last-of-type{border-bottom:0}
.row .ic{width:42px;height:42px;border-radius:12px;background:color-mix(in srgb,var(--a) 30%,#fff);display:grid;place-items:center;flex:none;color:var(--p)}
.row .ic svg{width:20px;height:20px}.row small{display:block;color:var(--muted);font-size:13px}.row a{text-decoration:none;font-weight:600}
.hours{list-style:none;margin:8px 0 0;padding:0;font-size:15px}.hours li{display:flex;justify-content:space-between;gap:12px;padding:5px 0;border-bottom:1px dashed var(--line)}
.map{border:0;width:100%;height:100%;min-height:380px;border-radius:var(--r);filter:saturate(.9)}
.lunara{position:relative;overflow:hidden;border-radius:32px;padding:clamp(32px,5vw,64px);background:radial-gradient(120% 140% at 100% 0%,#2a3d6b 0%,#0b1226 55%,#070a14 100%);color:#fff;display:grid;grid-template-columns:1.4fr 1fr;gap:28px;align-items:center}
.lunara:before{content:"";position:absolute;right:-80px;top:-80px;width:260px;height:260px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#fff 0%,#e9e4d8 35%,#9aa3b8 70%,transparent 72%);opacity:.18}
.lunara h2{font-family:'Instrument Serif',Georgia,serif;font-weight:400;font-size:clamp(30px,4vw,48px);letter-spacing:-.01em}
.lunara p{color:#c9cfdd;margin:12px 0 0}.lunara .btn{background:#fff;color:#0b1226;box-shadow:none}.lunara .btn.ghost{background:transparent;color:#fff;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.35)}
.lunara .actions{justify-content:flex-end}
@media(max-width:760px){.lunara{grid-template-columns:1fr}.lunara .actions{justify-content:flex-start}}
footer{padding:36px 0 110px;font-size:13px;color:var(--muted)}footer a{color:var(--p)}
footer .wrap{display:flex;flex-wrap:wrap;gap:10px 24px;justify-content:space-between}
.wa{position:fixed;right:18px;bottom:18px;z-index:30;display:inline-flex;align-items:center;gap:10px;background:#1fa855;color:#fff;text-decoration:none;font-weight:650;padding:14px 20px;border-radius:999px;box-shadow:0 18px 40px -14px rgba(0,0,0,.45)}
.wa svg{width:22px;height:22px}
@keyframes up{from{opacity:0;transform:translateY(26px)}to{opacity:1;transform:none}}
@keyframes zoom{from{opacity:0;transform:scale(1.06)}to{opacity:1;transform:none}}
.hero .text>*{animation:up .9s cubic-bezier(.2,.8,.2,1) both}
.hero .text>*:nth-child(2){animation-delay:.08s}.hero .text>*:nth-child(3){animation-delay:.16s}.hero .text>*:nth-child(4){animation-delay:.24s}.hero .text>*:nth-child(5){animation-delay:.32s}
.media figure{animation:zoom 1.2s cubic-bezier(.2,.8,.2,1) both}.media .m2{animation-delay:.25s}
@supports (animation-timeline: view()){
  .reveal{animation:up linear both;animation-timeline:view();animation-range:entry 0% entry 40%}
}
@media(prefers-reduced-motion:reduce){*,*:before,*:after{animation:none!important;transition:none!important;scroll-behavior:auto!important}}
</style>
</head>
<body>
<div class="ribbon">Önizleme · Bu sayfa ${e(agency.brandName)} tarafından <b>${e(b.name)}</b> için hazırlanmış bir tasarım örneğidir, resmi siteniz değildir. <a href="#lunara">Ayrıntılar</a></div>
<header class="nav"><div class="wrap">
<a class="brand" href="#">${logo}<b>${e(b.name)}</b></a>
<nav class="links"><a href="#hizmetler">Hizmetler</a>${gallery.length ? '<a href="#galeri">Galeri</a>' : ''}${reviews.length ? '<a href="#yorumlar">Yorumlar</a>' : ''}<a href="#iletisim">İletişim</a></nav>
<a class="btn small" href="${e(ctaHref)}"${ext(ctaHref)}>${e(ctaLabel)}</a>
</div></header>

<section class="hero"><div class="wrap">
<div class="text">
<span class="eyebrow">${e([b.category, b.district].filter(Boolean).join(' · ') || sector.label)}</span>
<h1>${e(config.headline || b.name)}</h1>
<p class="sub">${e(config.subheadline)}</p>
<div class="actions"><a class="btn" href="${e(ctaHref)}"${ext(ctaHref)}>${ICON.arrow}${e(ctaLabel)}</a><a class="btn ghost" href="${e(second.href)}"${ext(second.href)}>${e(second.label)}</a></div>
<ul class="facts">
${b.rating ? `<li><span class="star">★</span><b>${e(b.rating.toLocaleString('tr-TR'))}</b> Google’da ${e(b.reviewCount ?? 0)} yorum</li>` : ''}
${b.district ? `<li>${ICON.pin}<b>${e(b.district)}</b></li>` : ''}
${today ? `<li>${ICON.clock}Bugün <b>${e(today)}</b></li>` : ''}
</ul>
</div>
<div class="media${heroSide ? '' : ' single'}">
${imgTag(hero, 'm1', true)}
${heroSide ? imgTag(heroSide, 'm2') : ''}
${b.address ? `<div class="badge-card"><span class="ic">${ICON.pin}</span><span><small>Adres</small>${e(b.address.length > 70 ? `${b.address.slice(0, 68)}…` : b.address)}</span></div>` : ''}
</div>
</div></section>

${marquee.length ? `<div class="marquee" aria-hidden="true"><div class="track">${[...marquee, ...marquee, ...marquee, ...marquee].map((m) => `<span>${e(m)}</span>`).join('')}</div></div>` : ''}

<section class="block" id="hizmetler"><div class="wrap">
<div class="head reveal"><div><span class="kicker">${config.family === 'yeme_icme' ? 'Neler sunuyoruz' : 'Hizmetlerimiz'}</span><h2>${e(sector.serif ? `${b.name}’e hoş geldiniz` : 'Size nasıl yardımcı olabiliriz?')}</h2></div>
<p>${e(details?.summary || `${b.name}${b.district ? `, ${b.district}` : ''} ${b.category ? `bölgesinde ${b.category.toLocaleLowerCase('tr-TR')} olarak hizmet veriyor.` : 'bölgesinde hizmet veriyor.'}`)}</p></div>
<div class="services">${services
    .map((s, i) => `<div class="svc reveal"><span class="n">${String(i + 1).padStart(2, '0')}</span><h3>${e(s)}</h3><p>Ayrıntılar ve fiyatlar için bize ulaşın.</p></div>`)
    .join('')}</div>
<p class="note">Bu başlıklar örnek olarak yazıldı; yayına alınırken sizin hizmetlerinizle değiştirilir.</p>
</div></section>

${
  gallery.length
    ? `<section class="block" id="galeri" style="padding-top:0"><div class="wrap">
<div class="head reveal"><div><span class="kicker">Galeri</span><h2>Bizden kareler</h2></div><p>${own.length ? 'Fotoğrafların bir kısmı işletmenin kendi paylaşımlarından seçildi.' : 'Buradaki görseller temsilidir; yayına alınırken sizin fotoğraflarınızla değiştirilir.'}</p></div>
<div class="gallery">${gallery.map((g) => imgTag(g, 'reveal')).join('')}</div>
</div></section>`
    : ''
}

${
  reviews.length
    ? `<section class="block dark" id="yorumlar"><div class="wrap">
<div class="head reveal"><div><span class="kicker">Yorumlar</span><h2>Misafirlerimiz ne diyor</h2></div><p>Google’daki gerçek yorumlardan seçildi.</p></div>
<div class="reviews">${reviews
        .map(
          (r) =>
            `<div class="review reveal"><span class="s">${stars(r.rating)}</span><q>${e(r.text.length > 240 ? `${r.text.slice(0, 237)}…` : r.text)}</q><small>${e(r.author)} · ${e(r.relativeTime)} · Google</small></div>`,
        )
        .join('')}</div>
</div></section>`
    : ''
}

<section class="block" id="iletisim"><div class="wrap">
<div class="head reveal"><div><span class="kicker">Ziyaret edin</span><h2>Bize ulaşın</h2></div></div>
<div class="visit">
<div class="panel reveal">
${b.address ? `<div class="row"><span class="ic">${ICON.pin}</span><div><small>Adres</small>${e(b.address)}</div></div>` : ''}
${tel ? `<div class="row"><span class="ic">${ICON.phone}</span><div><small>Telefon</small><a href="tel:${e(tel)}">${e(b.phone)}</a></div></div>` : ''}
${b.instagram ? `<div class="row"><span class="ic">${ICON.insta}</span><div><small>Instagram</small><a href="https://instagram.com/${e(b.instagram)}" target="_blank" rel="noopener">@${e(b.instagram)}</a></div></div>` : ''}
${details?.hours?.length ? `<div class="row"><span class="ic">${ICON.clock}</span><div style="flex:1"><small>Çalışma saatleri</small><ul class="hours">${details.hours.map((h) => { const [d, ...rest] = h.split(': '); return `<li><span>${e(d)}</span><span>${e(rest.join(': '))}</span></li>`; }).join('')}</ul></div></div>` : ''}
<div class="actions" style="margin-top:22px"><a class="btn" href="${e(ctaHref)}"${ext(ctaHref)}>${e(ctaLabel)}</a>${mapsHref ? `<a class="btn ghost" href="${e(mapsHref)}" target="_blank" rel="noopener">Haritada aç</a>` : ''}</div>
</div>
<iframe class="map reveal" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="${e(b.name)} harita" src="https://maps.google.com/maps?q=${mapQuery}&z=16&output=embed"></iframe>
</div>
</div></section>

<section class="block" id="lunara" style="padding-top:0"><div class="wrap"><div class="lunara reveal">
<div><h2>Bu tasarım ${e(b.name)} için hazırlandı.</h2><p>Renkleri, yazıları ve fotoğrafları birlikte değiştirip sitenizi yayına alabiliriz. Beğenmezseniz hiçbir yükümlülüğünüz yok.</p></div>
<div class="actions">${agencyWa ? `<a class="btn" href="https://wa.me/${agencyWa}?text=${encodeURIComponent(`Merhaba, ${b.name} için hazırladığınız taslağı gördüm.`)}" target="_blank" rel="noopener">WhatsApp’tan yazın</a>` : ''}<a class="btn ghost" href="${e(agencyHref)}" target="_blank" rel="noopener">${e(agency.brandName)}</a></div>
</div></div></section>

<footer><div class="wrap"><span>© ${new Date().getFullYear()} ${e(b.name)} · Tasarım önizlemesi: <a href="${e(agencyHref)}" target="_blank" rel="noopener">${e(agency.brandName)}</a></span>
<span>${[dataNote(b.source), usedSite ? 'Logo ve bazı fotoğraflar işletmenin kendi web sitesinden alınmıştır.' : '', usedStock ? 'Temsili görseller: Unsplash.' : ''].filter(Boolean).map((x) => e(x)).join(' ')}</span></div></footer>
${wa ? `<a class="wa" href="https://wa.me/${wa}" target="_blank" rel="noopener" aria-label="WhatsApp ile yazın">${ICON.wa}<span>WhatsApp</span></a>` : ''}
</body></html>`;
}

const svg = (d: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const ICON = {
  arrow: svg('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  pin: svg('<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>'),
  clock: svg('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  phone: svg('<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>'),
  insta: svg('<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor"/>'),
  wa: svg('<path d="M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.3z"/><path d="M9 8.5c0 3.5 3 6.5 6.5 6.5l1-1.6-2-1-1 .8a5 5 0 0 1-2.7-2.7l.8-1-1-2z"/>'),
};
