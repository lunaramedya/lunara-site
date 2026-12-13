// İşletmenin gerçek Google verisiyle (ad, adres, saatler, fotoğraflar, yorumlar) tek sayfalık demo site.
import { escapeHtml as e } from '../http.js';
import type { PlaceDetails } from './places.js';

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
  const text = `${category ?? ''} ${types.join(' ')}`.toLowerCase();
  if (/(restaurant|cafe|coffee|bakery|bar|food|meal|restoran|kafe|pastane|fırın|lokanta|kebap|pizza|burger|dessert|tatlı)/.test(text)) return 'yeme_icme';
  if (/(beauty|hair|nail|spa|barber|salon|kuaför|berber|güzellik|cilt|makyaj|tattoo|dövme)/.test(text)) return 'guzellik';
  if (/(dentist|doctor|clinic|hospital|health|physio|veterinar|pharmacy|diş|klinik|doktor|sağlık|fizyo|veteriner|eczane|psikolog)/.test(text)) return 'saglik';
  if (/(store|shop|clothing|jewelry|florist|furniture|market|mağaza|butik|kuyum|çiçek|mobilya|giyim)/.test(text)) return 'magaza';
  return 'hizmet';
}

export function defaultDemoConfig(business: DemoBusiness, types: string[] = []): DemoConfig {
  const family = guessFamily(business.category, types);
  const d = FAMILY_DEFAULTS[family];
  const place = business.district ? `${business.district}’in` : 'Semtin';
  return {
    family,
    primary: d.primary,
    accent: d.accent,
    headline: business.name,
    subheadline: `${place} sevilen ${business.category?.toLowerCase() ?? 'işletmesi'}. ${d.verb}, bizi yakından tanıyın.`,
    services: d.services,
    cta: business.phone ? 'whatsapp' : 'yol',
  };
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

export function renderDemoHtml(input: {
  business: DemoBusiness;
  details: PlaceDetails | null;
  config: DemoConfig;
  token: string;
  agency: { brandName: string; website: string; phone: string; email: string };
}) {
  const { business: b, details, config, token, agency } = input;
  const fam = FAMILY_DEFAULTS[config.family] ?? FAMILY_DEFAULTS.hizmet;
  const primary = color(config.primary, fam.primary);
  const accent = color(config.accent, fam.accent);
  const photos = details?.photos ?? [];
  const reviews = (details?.reviews ?? []).filter((r) => r.text && r.rating >= 4).slice(0, 3);
  const wa = waNumber(b.phone);
  const tel = b.phone ? b.phone.replace(/[^\d+]/g, '') : null;
  const photoUrl = (i: number, w = 1200) => `/d/${encodeURIComponent(token)}/foto/${i}?w=${w}`;
  // Veritabanından gelen adresler yalnızca http(s) ise bağlantı olur (javascript: gibi şemalar engellenir).
  const mapsHref = httpUrl(b.googleMapsUri);
  const agencyHref = httpUrl(agency.website) ?? 'https://www.lunaramedya.com';
  const ctaHref =
    config.cta === 'whatsapp' && wa
      ? `https://wa.me/${wa}`
      : config.cta === 'ara' && tel
        ? `tel:${tel}`
        : mapsHref ?? '#iletisim';
  const ctaLabel = config.cta === 'whatsapp' && wa ? 'WhatsApp’tan yazın' : config.cta === 'ara' && tel ? 'Hemen arayın' : 'Yol tarifi alın';
  const hero = photos[0] ? `url('${photoUrl(0, 1600)}')` : `linear-gradient(135deg, ${primary}, #111)`;
  const stars = (n: number) => '★★★★★'.slice(0, Math.round(n)) + '☆☆☆☆☆'.slice(0, 5 - Math.round(n));
  const mapQuery = b.lat && b.lng ? `${b.lat},${b.lng}` : encodeURIComponent(`${b.name} ${b.address ?? ''}`);

  return `<!doctype html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${e(b.name)} | Tasarım önizlemesi</title>
<meta name="description" content="${e(config.subheadline)}">
<style>
:root{--p:${primary};--a:${accent};--ink:#1b1b1f;--muted:#5d5f66;--bg:#faf8f5}
*{box-sizing:border-box}html{scroll-behavior:smooth}body{margin:0;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:var(--ink);background:var(--bg);line-height:1.6}
a{color:inherit}.wrap{max-width:1100px;margin:0 auto;padding:0 20px}
.ribbon{background:#111;color:#fff;font-size:13px;text-align:center;padding:8px 12px}.ribbon a{color:var(--a)}
header.top{position:sticky;top:0;z-index:5;background:rgba(255,255,255,.92);backdrop-filter:blur(8px);border-bottom:1px solid #eee}
header.top .wrap{display:flex;align-items:center;justify-content:space-between;height:64px}
.brand{font-weight:800;font-size:20px;color:var(--p);text-decoration:none}
nav a{margin-left:18px;text-decoration:none;font-size:15px;color:var(--muted)}@media(max-width:640px){nav{display:none}}
.btn{display:inline-block;background:var(--p);color:#fff;padding:14px 22px;border-radius:999px;text-decoration:none;font-weight:700;box-shadow:0 10px 30px rgba(0,0,0,.15)}
.btn.alt{background:#fff;color:var(--p)}
.hero{min-height:72vh;display:flex;align-items:flex-end;background:${hero} center/cover;position:relative;color:#fff}
.hero:before{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.1),rgba(0,0,0,.72))}
.hero .wrap{position:relative;padding-bottom:56px}.hero h1{font-size:clamp(36px,6vw,64px);line-height:1.05;margin:0 0 12px}
.hero p{font-size:clamp(17px,2.2vw,21px);max-width:620px;margin:0 0 26px;opacity:.92}
.badge{display:inline-flex;gap:8px;align-items:center;background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.3);padding:6px 12px;border-radius:999px;font-size:14px;margin-bottom:16px}
section{padding:72px 0}h2{font-size:clamp(26px,3.6vw,38px);margin:0 0 10px;color:var(--p)}.lead{color:var(--muted);max-width:640px;margin:0 0 32px}
.grid{display:grid;gap:18px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))}
.card{background:#fff;border-radius:20px;padding:24px;box-shadow:0 10px 40px rgba(0,0,0,.06)}
.card h3{margin:0 0 6px;font-size:19px}.dot{width:42px;height:42px;border-radius:12px;background:var(--a);margin-bottom:14px}
.gallery{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(240px,1fr))}.gallery figure{margin:0;border-radius:18px;overflow:hidden;background:#ddd;aspect-ratio:4/3;position:relative}
.gallery img{width:100%;height:100%;object-fit:cover;display:block}.gallery figcaption{position:absolute;bottom:0;left:0;right:0;font-size:11px;color:#fff;background:linear-gradient(0deg,rgba(0,0,0,.6),transparent);padding:16px 10px 6px}
.review{font-size:16px}.review .s{color:#e7a500;letter-spacing:2px}.review small{color:var(--muted)}
.info{display:grid;gap:24px;grid-template-columns:1fr 1fr}@media(max-width:760px){.info{grid-template-columns:1fr}}
.hours li{display:flex;justify-content:space-between;border-bottom:1px dashed #e4e0da;padding:6px 0;list-style:none}.hours{padding:0;margin:0}
.map{border:0;width:100%;height:320px;border-radius:20px}
footer{background:#111;color:#bbb;padding:36px 0;font-size:14px}footer a{color:var(--a)}
.float{position:fixed;right:18px;bottom:18px;z-index:9}
.lunara{background:linear-gradient(135deg,#0b1730,#14284d);color:#fff;border-radius:24px;padding:28px;display:flex;flex-wrap:wrap;gap:16px;align-items:center;justify-content:space-between}
</style>
</head>
<body>
<div class="ribbon">Bu sayfa ${e(agency.brandName)} tarafından <b>${e(b.name)}</b> için hazırlanmış bir tasarım önizlemesidir; resmi siteniz değildir. <a href="#lunara">Bu siteyi sizin yapalım</a></div>
<header class="top"><div class="wrap"><a class="brand" href="#">${e(b.name)}</a><nav><a href="#hizmetler">Hizmetler</a>${photos.length > 1 ? '<a href="#galeri">Galeri</a>' : ''}${reviews.length ? '<a href="#yorumlar">Yorumlar</a>' : ''}<a href="#iletisim">İletişim</a></nav></div></header>
<section class="hero"><div class="wrap">
${b.rating ? `<div class="badge">★ ${e(b.rating.toLocaleString('tr-TR'))} · ${e(b.reviewCount ?? 0)} Google yorumu</div>` : ''}
<h1>${e(config.headline || b.name)}</h1><p>${e(config.subheadline)}</p>
<a class="btn" href="${e(ctaHref)}" ${ctaHref.startsWith('http') ? 'target="_blank" rel="noopener"' : ''}>${e(ctaLabel)}</a>
</div></section>
<section id="hizmetler"><div class="wrap"><h2>${config.family === 'yeme_icme' ? 'Neler sunuyoruz' : 'Hizmetlerimiz'}</h2>
<p class="lead">${e(details?.summary || `${b.name}, ${b.district ? `${b.district} ` : ''}bölgesinde ${b.category?.toLowerCase() ?? 'hizmet'} alanında hizmet veriyor.`)}</p>
<div class="grid">${config.services
    .slice(0, 8)
    .map((s) => `<div class="card"><div class="dot"></div><h3>${e(s)}</h3><p style="margin:0;color:var(--muted)">Ayrıntılar ve fiyatlar için bize ulaşın.</p></div>`)
    .join('')}</div></div></section>
${
  photos.length > 1
    ? `<section id="galeri" style="background:#fff"><div class="wrap"><h2>Galeri</h2><p class="lead">Google Haritalar’daki fotoğraflarınızdan seçildi.</p><div class="gallery">${photos
        .slice(1, 7)
        .map(
          (p, i) =>
            `<figure><img loading="lazy" src="${photoUrl(i + 1, 800)}" alt="${e(b.name)} fotoğraf ${i + 2}"><figcaption>Fotoğraf: ${e(p.attributions.map((a) => a.displayName).join(', ') || 'Google kullanıcısı')} · Google</figcaption></figure>`,
        )
        .join('')}</div></div></section>`
    : ''
}
${
  reviews.length
    ? `<section id="yorumlar"><div class="wrap"><h2>Müşterilerimiz ne diyor</h2><p class="lead">Google yorumlarından.</p><div class="grid">${reviews
        .map(
          (r) =>
            `<div class="card review"><div class="s">${stars(r.rating)}</div><p>“${e(r.text.length > 260 ? `${r.text.slice(0, 257)}…` : r.text)}”</p><small>${e(r.author)} · ${e(r.relativeTime)} · Google</small></div>`,
        )
        .join('')}</div></div></section>`
    : ''
}
<section id="iletisim" style="background:#fff"><div class="wrap"><h2>Bize ulaşın</h2><div class="info"><div>
${b.address ? `<p><b>Adres</b><br>${e(b.address)}</p>` : ''}
${tel ? `<p><b>Telefon</b><br><a href="tel:${e(tel)}">${e(b.phone)}</a></p>` : ''}
${b.instagram ? `<p><b>Instagram</b><br><a href="https://instagram.com/${e(b.instagram)}" target="_blank" rel="noopener">@${e(b.instagram)}</a></p>` : ''}
${details?.hours?.length ? `<p><b>Çalışma saatleri</b></p><ul class="hours">${details.hours.map((h) => { const [d, ...rest] = h.split(': '); return `<li><span>${e(d)}</span><span>${e(rest.join(': '))}</span></li>`; }).join('')}</ul>` : ''}
<p style="margin-top:20px"><a class="btn" href="${e(ctaHref)}" ${ctaHref.startsWith('http') ? 'target="_blank" rel="noopener"' : ''}>${e(ctaLabel)}</a></p>
</div><div><iframe class="map" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Harita" src="https://maps.google.com/maps?q=${mapQuery}&z=16&output=embed"></iframe>
${mapsHref ? `<p><a href="${e(mapsHref)}" target="_blank" rel="noopener">Google Haritalar’da aç</a></p>` : ''}</div></div></div></section>
<section id="lunara"><div class="wrap"><div class="lunara"><div><b style="font-size:20px">Bu tasarım ${e(b.name)} için hazırlandı.</b><br><span style="opacity:.8">Renkleri, yazıları ve fotoğrafları birlikte değiştirip birkaç gün içinde yayına alabiliriz.</span></div>
<div style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn alt" href="https://wa.me/${e(waNumber(agency.phone) ?? '')}?text=${encodeURIComponent(`Merhaba, ${b.name} için hazırladığınız taslağı gördüm.`)}" target="_blank" rel="noopener">WhatsApp’tan yazın</a><a class="btn alt" href="${e(agencyHref)}" target="_blank" rel="noopener">${e(agency.brandName)}</a></div></div></div></section>
<footer><div class="wrap">© ${new Date().getFullYear()} ${e(b.name)} · Tasarım önizlemesi: <a href="${e(agencyHref)}" target="_blank" rel="noopener">${e(agency.brandName)}</a>. ${dataNote(b.source)}</div></footer>
${wa ? `<a class="btn float" href="https://wa.me/${wa}" target="_blank" rel="noopener" aria-label="WhatsApp">WhatsApp</a>` : ''}
</body></html>`;
}
