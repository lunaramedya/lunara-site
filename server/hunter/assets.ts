// İşletmenin kendi web sitesinden demo için logo, fotoğraf ve marka rengi toplar.
// Yalnızca işletmenin herkese açık sitesine (iç ağ korumalı) istek atılır; ücretli servis kullanılmaz.
import { safeFetch, safeFetchBuffer } from './safe-fetch.js';

export type DemoImage = { url: string; w: number; h: number; type: string; source?: 'site' | 'instagram' | 'yukleme'; link?: string | null };
export type DemoAssets = {
  fetchedAt: string;
  site: string | null;
  logo: DemoImage | null;
  photos: DemoImage[];
  themeColor: string | null;
  error: string | null;
};

const IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif', 'image/svg+xml', 'image/avif']);

/** Görselin boyutunu dosya başlığından okur (PNG, JPEG, GIF, WebP). Okunamazsa null. */
export function imageSize(buf: Buffer): { w: number; h: number; type: string } | null {
  if (buf.length < 24) return null;
  if (buf.readUInt32BE(0) === 0x89504e47) return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20), type: 'image/png' };
  if (buf.toString('ascii', 0, 3) === 'GIF') return { w: buf.readUInt16LE(6), h: buf.readUInt16LE(8), type: 'image/gif' };
  if (buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
    const chunk = buf.toString('ascii', 12, 16);
    if (chunk === 'VP8X' && buf.length >= 30) return { w: 1 + buf.readUIntLE(24, 3), h: 1 + buf.readUIntLE(27, 3), type: 'image/webp' };
    if (chunk === 'VP8 ' && buf.length >= 30) return { w: buf.readUInt16LE(26) & 0x3fff, h: buf.readUInt16LE(28) & 0x3fff, type: 'image/webp' };
    if (chunk === 'VP8L' && buf.length >= 25) {
      const bits = buf.readUInt32LE(21);
      return { w: (bits & 0x3fff) + 1, h: ((bits >> 14) & 0x3fff) + 1, type: 'image/webp' };
    }
    return null;
  }
  if (buf[0] === 0xff && buf[1] === 0xd8) {
    let i = 2;
    while (i + 9 < buf.length) {
      if (buf[i] !== 0xff) {
        i += 1;
        continue;
      }
      const marker = buf[i + 1];
      const len = buf.readUInt16BE(i + 2);
      if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
        return { w: buf.readUInt16BE(i + 7), h: buf.readUInt16BE(i + 5), type: 'image/jpeg' };
      }
      i += 2 + len;
    }
    return null;
  }
  return null;
}

/** SVG güvenli mi: betik, olay öznitelikleri, dış bağlantı ve gömülü nesne içermemeli. */
export function isSafeSvg(text: string) {
  if (!/<svg[\s>]/i.test(text)) return false;
  return !/<script|<foreignObject|<iframe|<embed|<object|\son[a-z]+\s*=|javascript:|xlink:href\s*=\s*["']\s*(?:https?:|\/\/)|href\s*=\s*["']\s*(?:https?:|\/\/)|@import/i.test(text);
}

function attr(tag: string, name: string) {
  const m = new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag);
  return m ? (m[2] ?? m[3] ?? m[4] ?? '').trim() : null;
}

function decode(value: string) {
  return value.replace(/&amp;/g, '&').replace(/&#x2F;/gi, '/').replace(/&#47;/g, '/').replace(/&quot;/g, '"');
}

function absolute(value: string | null, base: string) {
  if (!value) return null;
  const v = decode(value).trim();
  if (!v || v.startsWith('data:') || v.startsWith('blob:')) return null;
  try {
    const url = new URL(v, base);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

function hexColor(value: string | null) {
  if (!value) return null;
  const v = value.trim();
  if (/^#[0-9a-f]{6}$/i.test(v)) return v.toLowerCase();
  if (/^#[0-9a-f]{3}$/i.test(v)) return `#${v[1]}${v[1]}${v[2]}${v[2]}${v[3]}${v[3]}`.toLowerCase();
  return null;
}

const SKIP_IMG = /(sprite|pixel|spacer|blank|loading|loader|placeholder|avatar|gravatar|emoji|icon-|\/icons?\/|flag|badge|payment|visa|mastercard|iyzico|trustpilot|google-play|app-store|facebook\.com\/tr|analytics|doubleclick)/i;

type Candidate = { url: string; kind: 'logo' | 'icon' | 'photo'; hint: number };

/** Sayfadaki logo, ikon ve fotoğraf adaylarını sırayla çıkarır. */
export function extractCandidates(html: string, base: string): { candidates: Candidate[]; themeColor: string | null } {
  const head = html.slice(0, 400_000);
  const out: Candidate[] = [];
  const push = (url: string | null, kind: Candidate['kind'], hint: number) => {
    if (url && !out.some((c) => c.url === url)) out.push({ url, kind, hint });
  };
  let themeColor: string | null = null;
  for (const tag of head.match(/<meta\b[^>]*>/gi) ?? []) {
    const key = (attr(tag, 'property') ?? attr(tag, 'name') ?? '').toLowerCase();
    const content = attr(tag, 'content');
    if (key === 'og:image' || key === 'og:image:url' || key === 'og:image:secure_url' || key === 'twitter:image') push(absolute(content, base), 'photo', 5);
    if (key === 'theme-color' || key === 'msapplication-tilecolor') themeColor = themeColor ?? hexColor(content);
  }
  for (const tag of head.match(/<link\b[^>]*>/gi) ?? []) {
    const rel = (attr(tag, 'rel') ?? '').toLowerCase();
    if (!/icon/.test(rel)) continue;
    const sizes = Number((attr(tag, 'sizes') ?? '').split('x')[0]) || 0;
    const isApple = rel.includes('apple-touch');
    push(absolute(attr(tag, 'href'), base), 'icon', isApple ? 180 : sizes);
  }
  // JSON-LD içindeki logo ve görseller
  for (const block of head.match(/<script[^>]+application\/ld\+json[^>]*>[\s\S]*?<\/script>/gi) ?? []) {
    for (const m of block.matchAll(/"logo"\s*:\s*(?:\{[^}]*?"url"\s*:\s*)?"([^"]+)"/gi)) push(absolute(m[1], base), 'logo', 8);
    for (const m of block.matchAll(/"image"\s*:\s*"([^"]+)"/gi)) push(absolute(m[1], base), 'photo', 4);
  }
  for (const tag of head.match(/<img\b[^>]*>/gi) ?? []) {
    const src = attr(tag, 'src') ?? attr(tag, 'data-src') ?? attr(tag, 'data-lazy-src');
    const srcset = attr(tag, 'srcset') ?? attr(tag, 'data-srcset');
    // srcset varsa en büyük boyutu seç
    let best = src;
    if (srcset) {
      const parts = decode(srcset)
        .split(',')
        .map((p) => p.trim().split(/\s+/))
        .map(([u, d]) => ({ u, n: Number((d ?? '').replace(/[^\d.]/g, '')) || 0 }))
        .sort((a, b) => b.n - a.n);
      if (parts[0]?.u) best = parts[0].u;
    }
    const url = absolute(best, base);
    if (!url || SKIP_IMG.test(url)) continue;
    const meta = `${attr(tag, 'class') ?? ''} ${attr(tag, 'id') ?? ''} ${attr(tag, 'alt') ?? ''} ${url}`.toLowerCase();
    if (/logo/.test(meta)) push(url, 'logo', 7);
    else push(url, 'photo', 1);
  }
  // CSS arka plan görselleri (hero bölümleri genelde böyledir)
  for (const m of head.matchAll(/background(?:-image)?\s*:\s*url\(\s*['"]?([^'")]+)['"]?\s*\)/gi)) {
    const url = absolute(m[1], base);
    if (url && !SKIP_IMG.test(url) && /\.(jpe?g|png|webp)(\?|$)/i.test(url)) push(url, 'photo', 2);
  }
  push(absolute('/apple-touch-icon.png', base), 'icon', 1);
  return { candidates: out, themeColor };
}

async function inspect(url: string): Promise<(DemoImage & { svg?: boolean }) | null> {
  try {
    const r = await safeFetchBuffer(url);
    if (r.status !== 200 || r.truncated || !r.buffer.length) return null;
    const type = r.contentType === 'image/jpg' ? 'image/jpeg' : r.contentType;
    if (type === 'image/svg+xml' || (/\.svg(\?|$)/i.test(url) && /<svg/i.test(r.buffer.toString('utf8', 0, 2000)))) {
      const text = r.buffer.toString('utf8');
      if (r.buffer.length > 300_000 || !isSafeSvg(text)) return null;
      return { url: r.finalUrl, w: 512, h: 512, type: 'image/svg+xml', svg: true };
    }
    if (!IMAGE_TYPES.has(type) && !type.startsWith('image/') && type !== 'application/octet-stream') return null;
    const size = imageSize(r.buffer);
    if (!size) return null;
    return { url: r.finalUrl, w: size.w, h: size.h, type: size.type };
  } catch {
    return null;
  }
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>) {
  const results: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        results[i] = await fn(items[i]);
      }
    }),
  );
  return results;
}

/** İşletmenin sitesini okuyup en iyi logo ve en fazla 6 fotoğrafı seçer. */
export async function collectDemoAssets(website: string | null): Promise<DemoAssets> {
  const empty: DemoAssets = { fetchedAt: new Date().toISOString(), site: website, logo: null, photos: [], themeColor: null, error: null };
  if (!website) return empty;
  let page;
  try {
    page = await safeFetch(website);
  } catch (err) {
    return { ...empty, error: err instanceof Error ? err.message.slice(0, 120) : 'Site açılamadı' };
  }
  if (page.status >= 400) return { ...empty, error: `Site ${page.status} döndü` };
  const { candidates, themeColor } = extractCandidates(page.body, page.finalUrl);
  const logos = candidates.filter((c) => c.kind === 'logo').sort((a, b) => b.hint - a.hint).slice(0, 3);
  const icons = candidates.filter((c) => c.kind === 'icon').sort((a, b) => b.hint - a.hint).slice(0, 2);
  const photos = candidates.filter((c) => c.kind === 'photo').sort((a, b) => b.hint - a.hint).slice(0, 14);
  const checked = await mapLimit([...logos, ...icons, ...photos], 5, async (c) => ({ c, img: await inspect(c.url) }));

  let logo: DemoImage | null = null;
  for (const { c, img } of checked) {
    if (!img || c.kind !== 'logo') continue;
    if (img.svg || (img.w >= 60 && img.h >= 24 && img.w <= 4000)) {
      logo = { url: img.url, w: img.w, h: img.h, type: img.type };
      break;
    }
  }
  if (!logo) {
    for (const { c, img } of checked) {
      if (img && c.kind === 'icon' && !img.svg && img.w >= 120 && img.h >= 120) {
        logo = { url: img.url, w: img.w, h: img.h, type: img.type };
        break;
      }
    }
  }
  const seen = new Set<string>();
  const chosen: DemoImage[] = [];
  for (const { c, img } of checked) {
    if (!img || c.kind !== 'photo' || img.svg || img.type === 'image/gif') continue;
    const ratio = img.w / img.h;
    if (img.w < 600 || img.h < 360 || ratio > 3.2 || ratio < 0.5) continue;
    if (logo && img.url === logo.url) continue;
    if (seen.has(img.url)) continue;
    seen.add(img.url);
    chosen.push({ url: img.url, w: img.w, h: img.h, type: img.type });
    if (chosen.length >= 6) break;
  }
  return { ...empty, site: page.finalUrl, logo, photos: chosen, themeColor };
}
