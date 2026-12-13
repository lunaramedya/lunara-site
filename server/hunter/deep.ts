// Detaylı arama: sitesi ya da Instagram'ı bulunamayan işletmeler için ücretsiz ve kurallara uygun yollarla
// web sitesi, Instagram, e-posta, logo ve fotoğraf arar. Ücretli API ya da Instagram kazıma kullanılmaz.
//
// Kullanılan yollar:
//  1. İçe aktarılmış Overture Maps verisinde aynı işletmenin yakındaki kaydı (site, Instagram, e-posta).
//  2. İşletme adından üretilen alan adı tahminleri; site açılıp telefon ya da ad + semt eşleşirse kabul edilir.
//  3. Bulunan sitedeki Instagram, Facebook, e-posta ve telefon bağlantıları.
//  4. META_IG_USER_ID ve META_ACCESS_TOKEN tanımlıysa Instagram'ın resmi Business Discovery yolu:
//     Instagram adı tahminlerini doğrular, profil fotoğrafını (logo) ve son paylaşımları (fotoğraf, video kapağı) indirir.
import dns from 'dns';
import { safeFetch, safeFetchBuffer } from './safe-fetch.js';
import { imageSize } from './assets.js';
import { cleanHandle, isInstagramConfigured } from './instagram.js';

type EnvSource = Record<string, string | undefined>;
type Row = Record<string, any>;
type Query = (env: EnvSource, sql: string, params?: unknown[]) => Promise<Row[]>;

export type DeepFinding = { field: 'website' | 'instagram' | 'email' | 'phone' | 'facebook'; value: string; source: string; verified: boolean; note?: string };

export type DeepResult = {
  checkedAt: string;
  findings: DeepFinding[];
  instagramGuesses: string[];
  websiteGuesses: { host: string; status: 'dogrulandi' | 'olasi' | 'yok' | 'eslesmedi' | 'satilik' }[];
  media: { logo: number; photos: number; videos: number; source: string | null };
  instagramApi: boolean;
  log: string[];
};

const TR: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', i̇: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };

/** Türkçe harfleri sadeleştirip küçük harfe çevirir: "Figaro Kuaför" → "figaro kuafor". */
export function asciiFold(value: string) {
  return value
    .toLocaleLowerCase('tr-TR')
    .replace(/[çğıöşüâîû]|i̇/g, (c) => TR[c] ?? c)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '');
}

const GENERIC = new Set([
  've', 'and', 'the', 'ile', 'ltd', 'sti', 'as', 'san', 'tic', 'limited', 'sirketi', 'subesi', 'sube', 'istanbul',
  'kuafor', 'kuaforu', 'kuaforleri', 'salon', 'salonu', 'guzellik', 'merkezi', 'merkez', 'studio', 'studyo', 'hair', 'beauty', 'design', 'center',
  'cafe', 'kafe', 'coffee', 'kahve', 'restoran', 'restaurant', 'lokanta', 'lokantasi', 'bar', 'bistro', 'pastane', 'pastanesi', 'firin', 'firini',
  'berber', 'barber', 'butik', 'boutique', 'magaza', 'magazasi', 'eczane', 'eczanesi', 'klinik', 'klinigi', 'poliklinik', 'dis', 'veteriner', 'spor',
  'kulubu', 'gym', 'fitness', 'market', 'shop', 'store', 'nail', 'tirnak', 'cilt', 'bakim', 'estetik', 'emlak', 'oto', 'servis', 'yapi', 'insaat',
]);

export function nameTokens(name: string) {
  return asciiFold(name)
    .replace(/[^a-z0-9]+/g, ' ')
    .split(' ')
    .filter(Boolean);
}

/** İşletmeyi ayırt eden kelimeler (sektör kelimeleri çıkarılmış). Hepsi genel kelimeyse tüm kelimeler döner. */
export function coreTokens(name: string) {
  const all = nameTokens(name);
  const core = all.filter((t) => !GENERIC.has(t) && t.length > 1);
  return core.length ? core : all;
}

/** Alan adı tahminleri: figarokuafor.com, figaro-kuafor.com, figarokuafor.com.tr, figarobesiktas.com … */
export function websiteGuesses(name: string, district?: string | null) {
  const all = nameTokens(name).filter((t) => !['ve', 'and', 'the', 'ile', 'ltd', 'sti', 'as', 'subesi', 'sube'].includes(t));
  const core = coreTokens(name);
  const d = district ? nameTokens(district).join('') : '';
  const labels = new Set<string>();
  const add = (v: string) => {
    if (v.length >= 4 && v.length <= 40 && /^[a-z0-9-]+$/.test(v) && !v.startsWith('-') && !v.endsWith('-')) labels.add(v);
  };
  add(all.join(''));
  add(all.join('-'));
  add(core.join(''));
  if (d) add(core.join('') + d);
  if (all.length > 1) add(all.slice(0, 2).join(''));
  const hosts: string[] = [];
  for (const label of [...labels].slice(0, 5)) for (const tld of ['com', 'com.tr', 'net']) hosts.push(`${label}.${tld}`);
  return hosts.slice(0, 14);
}

/** Instagram adı tahminleri; yalnızca resmi API ile doğrulanabilir ya da elle bakılır. */
export function instagramGuesses(name: string, district?: string | null) {
  const all = nameTokens(name).filter((t) => !['ve', 'and', 'the', 'ile'].includes(t));
  const core = coreTokens(name);
  const d = district ? nameTokens(district).join('') : '';
  const out = new Set<string>();
  const add = (v: string) => {
    const h = cleanHandle(v);
    if (h && h.length >= 3) out.add(h);
  };
  add(all.join(''));
  add(all.join('.'));
  add(all.join('_'));
  add(core.join(''));
  if (d) {
    add(`${core.join('')}${d}`);
    add(`${core.join('')}.${d}`);
    add(`${all.join('')}${d}`);
  }
  add(`${all.join('')}istanbul`);
  return [...out].slice(0, 10);
}

function digits(value: string | null | undefined) {
  return (value ?? '').replace(/\D/g, '');
}

function pageText(html: string) {
  return asciiFold(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;|&#160;/g, ' '),
  );
}

const PARKED = /(domain|alan ad[iı]) (is )?(for sale|satilik)|bu alan adi satilik|buy this domain|sedo|dan\.com|parkingcrew|bodis|hugedomains|afternic|domain parking|godaddy.*(parked|for sale)|bu domain satilik|coming soon|yapim asamasinda|under construction/i;

/** Sayfa bu işletmeye mi ait? Telefon eşleşirse kesin; ad ve semt/İstanbul birlikte geçerse doğrulanmış sayılır. */
export function matchPage(html: string, b: { name: string; phone?: string | null; district?: string | null }): 'dogrulandi' | 'olasi' | 'eslesmedi' | 'satilik' {
  const text = pageText(html);
  if (text.length < 200 && PARKED.test(text)) return 'satilik';
  if (PARKED.test(text.slice(0, 3000)) && !text.includes(coreTokens(b.name)[0] ?? '~')) return 'satilik';
  const phone = digits(b.phone).slice(-7);
  const pageDigits = digits(text);
  if (phone.length === 7 && pageDigits.includes(phone)) return 'dogrulandi';
  const core = coreTokens(b.name);
  const hasName = core.every((t) => text.includes(t));
  const district = b.district ? asciiFold(b.district) : null;
  const hasPlace = (district && text.includes(district)) || text.includes('istanbul');
  if (hasName && hasPlace) return 'dogrulandi';
  if (hasName) return 'olasi';
  return 'eslesmedi';
}

async function resolves(host: string) {
  try {
    const result = await Promise.race([
      dns.promises.lookup(host),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 3000)),
    ]);
    return Boolean(result);
  } catch {
    return false;
  }
}

async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>) {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        out[i] = await fn(items[i]);
      }
    }),
  );
  return out;
}

const SOCIAL_IG = /instagram\.com\/([A-Za-z0-9._]{2,30})/gi;
const SOCIAL_FB = /facebook\.com\/(?:pages\/)?([A-Za-z0-9.\-]{2,80})/gi;
const IG_RESERVED = new Set(['p', 'reel', 'reels', 'explore', 'accounts', 'stories', 'tv', 'about', 'developer', 'legal', 'instagram', 'share']);

function socialsFrom(html: string) {
  const ig = [...html.matchAll(SOCIAL_IG)].map((m) => cleanHandle(m[1])).filter((h): h is string => Boolean(h) && !IG_RESERVED.has(h!));
  const fb = [...html.matchAll(SOCIAL_FB)].map((m) => m[1]).filter((h) => !['sharer', 'sharer.php', 'tr', 'share', 'dialog', 'plugins', 'tr-tr'].includes(h.toLowerCase()));
  const emails = [...html.matchAll(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g)]
    .map((m) => m[0].toLowerCase())
    .filter((v) => !/\.(png|jpe?g|webp|gif|svg)$/.test(v) && !/example|sentry|wixpress|domain\.com/.test(v));
  return { instagram: [...new Set(ig)].slice(0, 3), facebook: [...new Set(fb)].slice(0, 2), emails: [...new Set(emails)].slice(0, 3) };
}

/** Overture verisinde aynı işletmenin ~400 m içindeki kaydı. Tablo yoksa ya da boşsa sessizce boş döner. */
async function overtureMatch(env: EnvSource, query: Query, b: Row) {
  if (b.lat == null || b.lng == null) return null;
  let rows: Row[] = [];
  try {
    rows = await query(
      env,
      `SELECT name, phone, website, instagram, facebook, email FROM hunter_poi
        WHERE lat BETWEEN $1 - 0.004 AND $1 + 0.004 AND lng BETWEEN $2 - 0.005 AND $2 + 0.005 LIMIT 80`,
      [Number(b.lat), Number(b.lng)],
    );
  } catch {
    return null;
  }
  const core = coreTokens(b.name);
  const phone = digits(b.phone).slice(-7);
  for (const r of rows) {
    if (!r.website && !r.instagram && !r.email && !r.facebook) continue;
    const samePhone = phone.length === 7 && digits(r.phone).slice(-7) === phone;
    const text = asciiFold(String(r.name ?? ''));
    const sameName = core.length > 0 && core.every((t) => text.includes(t));
    if (samePhone || sameName) return r;
  }
  return null;
}

type IgProfile = {
  username: string;
  name: string | null;
  biography: string | null;
  website: string | null;
  profilePictureUrl: string | null;
  media: { type: string; url: string | null; thumb: string | null; permalink: string | null }[];
};

async function fetchIgProfile(env: EnvSource, handle: string): Promise<IgProfile | null> {
  const version = env.META_GRAPH_VERSION?.trim() || 'v21.0';
  const fields = `business_discovery.username(${handle}){username,name,biography,website,profile_picture_url,media.limit(18){media_type,media_url,thumbnail_url,permalink}}`;
  const url = `https://graph.facebook.com/${version}/${encodeURIComponent(env.META_IG_USER_ID!.trim())}?fields=${encodeURIComponent(fields)}`;
  try {
    const response = await fetch(url, { headers: { Authorization: `Bearer ${env.META_ACCESS_TOKEN!.trim()}` }, signal: AbortSignal.timeout(12000) });
    const data = (await response.json().catch(() => null)) as any;
    const bd = data?.business_discovery;
    if (!response.ok || !bd) return null;
    return {
      username: bd.username ?? handle,
      name: bd.name ?? null,
      biography: bd.biography ?? null,
      website: bd.website ?? null,
      profilePictureUrl: bd.profile_picture_url ?? null,
      media: (bd.media?.data ?? []).map((m: any) => ({ type: String(m.media_type ?? ''), url: m.media_url ?? null, thumb: m.thumbnail_url ?? null, permalink: m.permalink ?? null })),
    };
  } catch {
    return null;
  }
}

function igMatches(profile: IgProfile, b: Row) {
  const text = asciiFold(`${profile.username} ${profile.name ?? ''} ${profile.biography ?? ''}`);
  const core = coreTokens(b.name);
  const phone = digits(b.phone).slice(-7);
  if (phone.length === 7 && digits(profile.biography).includes(phone)) return true;
  const nameOk = core.every((t) => text.includes(t));
  const district = b.district ? asciiFold(b.district) : null;
  return nameOk && (Boolean(district && text.includes(district)) || text.includes('istanbul') || core.join('').length >= 7);
}

/** Görseli indirip hunter_media tablosuna kaydeder. Çok büyük ya da okunamayan görseller atlanır. */
export async function storeMedia(env: EnvSource, query: Query, businessId: number, kind: 'logo' | 'photo', source: string, buffer: Buffer, link: string | null = null) {
  const size = imageSize(buffer);
  if (!size || size.type === 'image/svg+xml' || buffer.length > 2_500_000) return null;
  const rows = await query(
    env,
    `INSERT INTO hunter_media (business_id, kind, source, mime, w, h, bytes, link) VALUES ($1, $2, $3, $4, $5, $6, decode($7, 'base64'), $8) RETURNING id`,
    [businessId, kind, source, size.type, size.w, size.h, buffer.toString('base64'), link],
  );
  return Number(rows[0]?.id) || null;
}

async function downloadImage(url: string | null) {
  if (!url) return null;
  try {
    const got = await safeFetchBuffer(url, 2_500_000);
    return got.status === 200 && !got.truncated ? got.buffer : null;
  } catch {
    return null;
  }
}

/**
 * Detaylı aramayı çalıştırır ve bulguları döner. Kaydetme işini çağıran yapar (yalnızca boş alanlar doldurulur).
 * Instagram API tanımlıysa bulunan hesabın profil fotoğrafı ve paylaşımları hunter_media'ya indirilir.
 */
export async function deepSearch(env: EnvSource, query: Query, b: Row): Promise<DeepResult> {
  const result: DeepResult = {
    checkedAt: new Date().toISOString(),
    findings: [],
    instagramGuesses: [],
    websiteGuesses: [],
    media: { logo: 0, photos: 0, videos: 0, source: null },
    instagramApi: isInstagramConfigured(env),
    log: [],
  };
  const found = (field: DeepFinding['field'], value: string | null | undefined, source: string, verified: boolean, note?: string) => {
    if (!value) return;
    if (result.findings.some((f) => f.field === field && f.value.toLowerCase() === value.toLowerCase())) return;
    result.findings.push({ field, value, source, verified, note });
  };
  let website: string | null = b.website ?? null;
  let siteBody: string | null = null;
  let instagram: string | null = b.instagram ?? null;

  // 1) Overture eşleşmesi
  const poi = await overtureMatch(env, query, b);
  if (poi) {
    result.log.push('Overture verisinde aynı işletmenin kaydı bulundu.');
    if (poi.website) found('website', poi.website, 'Overture Maps', true);
    if (poi.instagram) found('instagram', cleanHandle(poi.instagram), 'Overture Maps', true);
    if (poi.facebook) found('facebook', poi.facebook, 'Overture Maps', true);
    if (poi.email) found('email', String(poi.email).toLowerCase(), 'Overture Maps', true);
    website = website ?? poi.website ?? null;
    instagram = instagram ?? cleanHandle(poi.instagram);
  }

  // 2) Alan adı tahminleri
  if (!website) {
    const hosts = websiteGuesses(b.name, b.district);
    const alive = await mapLimit(hosts, 6, async (host) => ({ host, ok: await resolves(host) }));
    const candidates = alive.filter((h) => h.ok).map((h) => h.host);
    for (const h of alive) if (!h.ok) result.websiteGuesses.push({ host: h.host, status: 'yok' });
    const who = { name: String(b.name), phone: b.phone, district: b.district };
    const checked = await mapLimit(candidates.slice(0, 5), 5, async (host) => {
      for (const scheme of ['https', 'http']) {
        try {
          const page = await safeFetch(`${scheme}://${host}`);
          if (page.status >= 400) return { host, status: 'eslesmedi' as const, url: null, body: '' };
          return { host, status: matchPage(page.body, who), url: page.finalUrl, body: page.body };
        } catch (err) {
          if (err instanceof Error && /zaman|timeout|abort/i.test(err.message)) break;
        }
      }
      return { host, status: 'eslesmedi' as const, url: null, body: '' };
    });
    for (const c of checked) {
      result.websiteGuesses.push({ host: c.host, status: c.status });
      if (c.status === 'dogrulandi' && !website && c.url) {
        website = c.url;
        siteBody = c.body;
        found('website', c.url, 'Alan adı tahmini (sayfada telefon ya da ad ve semt eşleşti)', true);
      } else if (c.status === 'olasi' && c.url) {
        found('website', c.url, 'Alan adı tahmini (ad geçiyor, semt ya da telefon doğrulanamadı)', false, 'Kontrol edin');
      }
    }
    result.log.push(`${hosts.length} alan adı denendi, ${candidates.length} tanesi açık.`);
  }

  // 3) Sitedeki bağlantılar
  if (website) {
    try {
      const body = siteBody ?? (await safeFetch(website).then((p) => (p.status < 400 ? p.body : null)));
      if (body) {
        const s = socialsFrom(body);
        for (const h of s.instagram) found('instagram', h, 'İşletmenin web sitesi', true);
        for (const f of s.facebook) found('facebook', f, 'İşletmenin web sitesi', true);
        for (const m of s.emails) found('email', m, 'İşletmenin web sitesi', true);
        instagram = instagram ?? s.instagram[0] ?? null;
      }
    } catch {
      result.log.push('Site açılamadı.');
    }
  }

  // 4) Instagram (resmi API)
  const guesses = instagramGuesses(b.name, b.district).filter((h) => h !== instagram);
  if (!result.instagramApi) {
    if (!instagram) result.instagramGuesses = guesses;
    result.log.push('Instagram bağlantısı (Meta) tanımlı değil; Instagram adı tahminleri elle kontrol için listelendi.');
    return result;
  }
  let profile: IgProfile | null = null;
  if (instagram) profile = await fetchIgProfile(env, instagram);
  if (!profile && !instagram) {
    for (const h of guesses.slice(0, 7)) {
      const p = await fetchIgProfile(env, h);
      if (p && igMatches(p, b)) {
        profile = p;
        instagram = p.username;
        found('instagram', p.username, 'Instagram resmi API (ad tahmini doğrulandı)', true);
        break;
      }
    }
    if (!profile) result.instagramGuesses = guesses;
  }
  if (!profile) return result;
  if (profile.website && !website) found('website', profile.website, 'Instagram profilindeki bağlantı', true);

  // Profil fotoğrafı ve paylaşımlar indirilir (Instagram adresleri süreli olduğu için kopyası saklanır).
  await query(env, `DELETE FROM hunter_media WHERE business_id = $1 AND source = 'instagram'`, [b.id]);
  const pic = await downloadImage(profile.profilePictureUrl);
  if (pic && (await storeMedia(env, query, Number(b.id), 'logo', 'instagram', pic, `https://www.instagram.com/${profile.username}/`))) result.media.logo = 1;
  for (const m of profile.media) {
    if (result.media.photos >= 8) break;
    const isVideo = m.type === 'VIDEO';
    const src = isVideo ? m.thumb : m.type === 'CAROUSEL_ALBUM' || m.type === 'IMAGE' ? m.url : null;
    const buf = await downloadImage(src);
    if (!buf) continue;
    const id = await storeMedia(env, query, Number(b.id), 'photo', 'instagram', buf, m.permalink);
    if (id) {
      result.media.photos += 1;
      if (isVideo) result.media.videos += 1;
    }
  }
  result.media.source = 'instagram';
  result.log.push(`Instagram'dan ${result.media.logo ? 'profil fotoğrafı ve ' : ''}${result.media.photos} paylaşım alındı.`);
  return result;
}
