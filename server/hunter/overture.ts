// Overture Maps "places" verisini ücretsiz içe aktarma. Anahtar, kart ve ücret yok.
// Veri: https://docs.overturemaps.org/guides/places — kaynağa göre CDLA Permissive 2.0 ya da Apache 2.0.
// Atıf: https://docs.overturemaps.org/attribution/
//
// Dosyalar herkese açık (requester_pays=false). Yalnızca gereken bölüm HTTP Range ile okunur:
// önce dosya sonundaki özet (metadata), sonra bölgeyle kesişen satır grupları. Tamamı indirilmez.
import { parquetMetadataAsync, parquetReadObjects, type AsyncBuffer, type FileMetaData } from 'hyparquet';
import { compressors } from 'hyparquet-compressors';
import { runQuery as dbQuery } from '../db.js';
import { sectorFor } from './osm.js';
import type { PlaceResult } from './places.js';

type EnvSource = Record<string, string | undefined>;
type Row = Record<string, any>;
const runQuery = (env: EnvSource, sql: string, values: unknown[] = []) => dbQuery(env, sql, values) as Promise<Row[]>;

const STAC_ROOT = 'https://stac.overturemaps.org/catalog.json';
const UA = 'LunaraMedyaPanel/1.0 (+https://www.lunaramedya.com)';

export type Bbox = { xmin: number; ymin: number; xmax: number; ymax: number };
// Beşiktaş ve çevresi (Şişli, Sarıyer'in güneyi, Kağıthane'nin doğusu dahil).
export const DEFAULT_BBOX: Bbox = { xmin: 28.97, ymin: 41.03, xmax: 29.07, ymax: 41.12 };
const MAX_AREA_DEG2 = 0.05; // ~ 40 km x 50 km; Neon ücretsiz depolamayı korumak için üst sınır.

export const OVERTURE_ATTRIBUTION =
  'İşletme verisi: Overture Maps Foundation (overturemaps.org); kaynaklar Meta, Microsoft, PinMeTo, BrightQuery ve diğerleri (CDLA Permissive 2.0), Foursquare (Apache 2.0, Copyright 2024 Foursquare Labs, Inc.).';

let tableReady = false;
export async function ensureOvertureSchema(env: EnvSource) {
  if (tableReady) return;
  await runQuery(
    env,
    `CREATE TABLE IF NOT EXISTS hunter_poi (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT,
      cat_text TEXT NOT NULL DEFAULT '',
      phone TEXT,
      website TEXT,
      instagram TEXT,
      facebook TEXT,
      email TEXT,
      address TEXT,
      locality TEXT,
      lat DOUBLE PRECISION NOT NULL,
      lng DOUBLE PRECISION NOT NULL,
      confidence REAL,
      sources TEXT,
      release TEXT NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
  );
  await runQuery(env, `CREATE INDEX IF NOT EXISTS idx_hunter_poi_latlng ON hunter_poi (lat, lng)`);
  await runQuery(
    env,
    `CREATE TABLE IF NOT EXISTS hunter_poi_imports (
      id BIGSERIAL PRIMARY KEY,
      release TEXT NOT NULL,
      file_url TEXT NOT NULL,
      bbox JSONB NOT NULL,
      groups JSONB NOT NULL,
      done INTEGER NOT NULL DEFAULT 0,
      rows_added INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'calisiyor',
      error TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )`,
  );
  tableReady = true;
}

async function getJson(url: string) {
  const res = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`Overture katalogu okunamadı (${res.status})`);
  return (await res.json()) as Row;
}

function allowedDataUrl(href: unknown) {
  // Yalnızca Overture'ın resmi depolarından okunur.
  if (typeof href !== 'string') return null;
  try {
    const u = new URL(href);
    if (u.protocol !== 'https:') return null;
    if (u.hostname !== 'overturemaps-us-west-2.s3.us-west-2.amazonaws.com' && u.hostname !== 'overturemapswestus2.blob.core.windows.net') return null;
    if (!u.pathname.endsWith('.parquet') || !u.pathname.includes('/theme=places/type=place/')) return null;
    return u.toString();
  } catch {
    return null;
  }
}

function sameCatalog(href: unknown) {
  if (typeof href !== 'string') return null;
  try {
    const u = new URL(href);
    return u.protocol === 'https:' && u.hostname === 'stac.overturemaps.org' ? u.toString() : null;
  } catch {
    return null;
  }
}

const intersects = (a: Bbox, b: number[]) => !(b[2] < a.xmin || b[0] > a.xmax || b[3] < a.ymin || b[1] > a.ymax);

/** En son sürümde, bölgeyle kesişen places dosyalarını STAC katalogundan bulur. */
export async function findOvertureFiles(bbox: Bbox) {
  const root = await getJson(STAC_ROOT);
  const release = String(root.latest ?? '');
  if (!/^\d{4}-\d{2}-\d{2}\.\d+$/.test(release)) throw new Error('Overture sürümü bulunamadı');
  const collectionUrl = `https://stac.overturemaps.org/${release}/places/place/collection.json`;
  const collection = await getJson(collectionUrl);
  const itemLinks: string[] = (collection.links ?? []).filter((l: Row) => l.rel === 'item').map((l: Row) => sameCatalog(l.href)).filter(Boolean);
  const boxes: number[][] = collection.extent?.spatial?.bbox ?? [];
  const files: { url: string; size: number }[] = [];
  for (let i = 0; i < itemLinks.length; i += 1) {
    // extent.spatial.bbox[0] tüm koleksiyon, [i+1] i. dosya.
    const box = boxes[i + 1];
    if (box && !intersects(bbox, box)) continue;
    const item = await getJson(itemLinks[i]);
    if (Array.isArray(item.bbox) && !intersects(bbox, item.bbox)) continue;
    const url = allowedDataUrl(item.assets?.aws?.href) ?? allowedDataUrl(item.assets?.azure?.href);
    const size = Number(item.assets?.aws?.['file:size'] ?? item.assets?.azure?.['file:size'] ?? 0);
    if (url && size > 0) files.push({ url, size });
  }
  if (!files.length) throw new Error('Bu bölge için Overture dosyası bulunamadı');
  return { release, files };
}

function rangeBuffer(url: string, byteLength: number): AsyncBuffer {
  return {
    byteLength,
    async slice(start: number, end?: number) {
      const last = (end ?? byteLength) - 1;
      const res = await fetch(url, { headers: { Range: `bytes=${start}-${last}`, 'User-Agent': UA }, signal: AbortSignal.timeout(60000) });
      if (res.status !== 206) throw new Error(`Overture dosyası parça parça okunamadı (${res.status})`);
      return res.arrayBuffer();
    },
  };
}

function statNumber(value: unknown) {
  if (typeof value === 'number') return value;
  if (typeof value === 'bigint') return Number(value);
  return null;
}

/** Satır gruplarının bbox istatistiklerine bakar; yalnızca bölgeyle kesişenlerin satır aralığını döndürür. */
export function matchingGroups(meta: FileMetaData, bbox: Bbox) {
  const groups: { start: number; end: number }[] = [];
  let offset = 0;
  let withStats = 0;
  for (const rg of meta.row_groups) {
    const rows = Number(rg.num_rows);
    const stat = (field: string) => rg.columns.find((c) => c.meta_data?.path_in_schema?.join('.') === `bbox.${field}`)?.meta_data?.statistics;
    const xmin = statNumber(stat('xmin')?.min_value);
    const xmax = statNumber(stat('xmax')?.max_value);
    const ymin = statNumber(stat('ymin')?.min_value);
    const ymax = statNumber(stat('ymax')?.max_value);
    // İstatistik yoksa güvenli tarafta kalıp grubu okumayız (dosyanın tamamını indirmemek için).
    if (xmin !== null && xmax !== null && ymin !== null && ymax !== null) {
      withStats += 1;
      if (intersects(bbox, [xmin, ymin, xmax, ymax])) groups.push({ start: offset, end: offset + rows });
    }
    offset += rows;
  }
  if (!withStats) throw new Error('Overture dosyasında konum özeti bulunamadı; içe aktarma durduruldu.');
  return groups;
}

const clean = (v: unknown, max = 300) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);

function pickSocial(list: unknown, host: RegExp) {
  if (!Array.isArray(list)) return null;
  for (const s of list) {
    const m = typeof s === 'string' ? s.match(host) : null;
    if (m) return m[1];
  }
  return null;
}

function safeWebsite(list: unknown) {
  if (!Array.isArray(list)) return null;
  for (const raw of list) {
    if (typeof raw !== 'string') continue;
    try {
      const u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
      if ((u.protocol === 'http:' || u.protocol === 'https:') && !/(^|\.)(facebook|instagram)\.com$/i.test(u.hostname)) return u.toString().slice(0, 300);
    } catch {
      /* geç */
    }
  }
  return null;
}

export type PoiRow = {
  id: string; name: string; category: string | null; cat_text: string; phone: string | null; website: string | null;
  instagram: string | null; facebook: string | null; email: string | null; address: string | null; locality: string | null;
  lat: number; lng: number; confidence: number | null; sources: string | null;
};

export function mapOvertureRow(r: Row, bbox: Bbox): PoiRow | null {
  const name = clean(r.names?.primary, 200);
  const b = r.bbox;
  if (!name || !b || typeof b.xmin !== 'number') return null;
  const lng = (b.xmin + b.xmax) / 2;
  const lat = (b.ymin + b.ymax) / 2;
  if (lng < bbox.xmin || lng > bbox.xmax || lat < bbox.ymin || lat > bbox.ymax) return null;
  if (r.operating_status && r.operating_status !== 'open') return null;
  if (typeof r.confidence === 'number' && r.confidence < 0.5) return null;
  const hierarchy: string[] = Array.isArray(r.taxonomy?.hierarchy) ? r.taxonomy.hierarchy.filter((x: unknown) => typeof x === 'string') : [];
  const primaryCat = clean(r.taxonomy?.primary, 80) ?? clean(r.basic_category, 80);
  const catText = [r.basic_category, r.taxonomy?.primary, ...hierarchy, ...(Array.isArray(r.taxonomy?.alternates) ? r.taxonomy.alternates : [])]
    .filter((x) => typeof x === 'string')
    .join(' ')
    .toLowerCase()
    .slice(0, 400);
  const addr = Array.isArray(r.addresses) ? r.addresses[0] : null;
  const email = Array.isArray(r.emails) ? r.emails.find((e: unknown) => typeof e === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) : null;
  const sources = Array.isArray(r.sources) ? [...new Set(r.sources.map((s: Row) => s?.dataset).filter((d: unknown) => typeof d === 'string'))].join(',') : null;
  return {
    id: String(r.id).slice(0, 80),
    name,
    category: primaryCat ? primaryCat.replace(/_/g, ' ') : null,
    cat_text: catText,
    phone: Array.isArray(r.phones) ? clean(r.phones.find((p: unknown) => typeof p === 'string'), 40) : null,
    website: safeWebsite(r.websites),
    instagram: pickSocial(r.socials, /instagram\.com\/([A-Za-z0-9._]{1,30})/i) ?? pickSocial(r.websites, /instagram\.com\/([A-Za-z0-9._]{1,30})/i),
    facebook: pickSocial(r.socials, /facebook\.com\/(?:pages\/)?([^/?#\s]{1,100})/i),
    email: email ? String(email).toLowerCase().slice(0, 160) : null,
    address: clean(addr?.freeform, 300),
    locality: clean(addr?.locality, 80),
    lat,
    lng,
    confidence: typeof r.confidence === 'number' ? r.confidence : null,
    sources: sources ? sources.slice(0, 200) : null,
  };
}

const COLUMNS = ['id', 'names', 'confidence', 'websites', 'emails', 'socials', 'phones', 'addresses', 'sources', 'operating_status', 'basic_category', 'taxonomy', 'bbox'];

async function insertPois(env: EnvSource, rows: PoiRow[], release: string) {
  let added = 0;
  for (let i = 0; i < rows.length; i += 400) {
    const chunk = rows.slice(i, i + 400);
    const col = <K extends keyof PoiRow>(k: K) => chunk.map((r) => r[k]);
    const res = await runQuery(
      env,
      `INSERT INTO hunter_poi (id, name, category, cat_text, phone, website, instagram, facebook, email, address, locality, lat, lng, confidence, sources, release)
       SELECT *, $16::text FROM unnest($1::text[], $2::text[], $3::text[], $4::text[], $5::text[], $6::text[], $7::text[], $8::text[], $9::text[], $10::text[], $11::text[], $12::float8[], $13::float8[], $14::real[], $15::text[])
       ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, category = EXCLUDED.category, cat_text = EXCLUDED.cat_text, phone = EXCLUDED.phone,
         website = EXCLUDED.website, instagram = EXCLUDED.instagram, facebook = EXCLUDED.facebook, email = EXCLUDED.email, address = EXCLUDED.address,
         locality = EXCLUDED.locality, lat = EXCLUDED.lat, lng = EXCLUDED.lng, confidence = EXCLUDED.confidence, sources = EXCLUDED.sources,
         release = EXCLUDED.release, updated_at = NOW()
       RETURNING (xmax = 0) AS inserted`,
      [col('id'), col('name'), col('category'), col('cat_text'), col('phone'), col('website'), col('instagram'), col('facebook'), col('email'), col('address'), col('locality'), col('lat'), col('lng'), col('confidence'), col('sources'), release],
    );
    added += res.filter((r) => r.inserted).length;
  }
  return added;
}

export function parseBbox(input: unknown): Bbox {
  const b = (input ?? {}) as Partial<Bbox>;
  const box = {
    xmin: Number(b.xmin ?? DEFAULT_BBOX.xmin),
    ymin: Number(b.ymin ?? DEFAULT_BBOX.ymin),
    xmax: Number(b.xmax ?? DEFAULT_BBOX.xmax),
    ymax: Number(b.ymax ?? DEFAULT_BBOX.ymax),
  };
  if (![box.xmin, box.ymin, box.xmax, box.ymax].every(Number.isFinite) || box.xmin >= box.xmax || box.ymin >= box.ymax) {
    throw new Error('Geçersiz bölge');
  }
  if (box.xmin < -180 || box.xmax > 180 || box.ymin < -90 || box.ymax > 90) throw new Error('Geçersiz bölge');
  if ((box.xmax - box.xmin) * (box.ymax - box.ymin) > MAX_AREA_DEG2) throw new Error('Bölge çok büyük; bir ilçe ve çevresi kadar seçin.');
  return box;
}

/** İçe aktarmayı başlatır: dosyaları ve okunacak satır gruplarını bulur, iş kaydı açar. */
export async function startOvertureImport(env: EnvSource, bboxInput: unknown) {
  await ensureOvertureSchema(env);
  const bbox = parseBbox(bboxInput);
  const { release, files } = await findOvertureFiles(bbox);
  const plan: { url: string; size: number; start: number; end: number }[] = [];
  for (const f of files) {
    const meta = await parquetMetadataAsync(rangeBuffer(f.url, f.size));
    for (const g of matchingGroups(meta, bbox)) plan.push({ url: f.url, size: f.size, ...g });
  }
  if (plan.length > 60) throw new Error('Bu bölge çok fazla veri bölümüne denk geliyor; daha küçük bir alan seçin.');
  await runQuery(env, `UPDATE hunter_poi_imports SET status = 'iptal', updated_at = NOW() WHERE status = 'calisiyor'`);
  const rows = await runQuery(
    env,
    `INSERT INTO hunter_poi_imports (release, file_url, bbox, groups) VALUES ($1, $2, $3::jsonb, $4::jsonb) RETURNING id`,
    [release, files.map((f) => f.url).join(' '), JSON.stringify(bbox), JSON.stringify(plan)],
  );
  return { importId: Number(rows[0].id), release, steps: plan.length };
}

/** Bir satır grubunu okuyup veritabanına yazar. Panel bunu adım adım çağırır (her çağrı kısa sürer). */
export async function stepOvertureImport(env: EnvSource, importId: number) {
  await ensureOvertureSchema(env);
  const jobs = await runQuery(env, 'SELECT * FROM hunter_poi_imports WHERE id = $1', [importId]);
  const job = jobs[0];
  if (!job) throw new Error('İçe aktarma bulunamadı');
  const plan = job.groups as { url: string; size: number; start: number; end: number }[];
  if (job.status !== 'calisiyor' || job.done >= plan.length) {
    return { done: Number(job.done), steps: plan.length, added: Number(job.rows_added), finished: true, status: job.status };
  }
  const g = plan[job.done];
  const url = allowedDataUrl(g.url);
  if (!url) throw new Error('Geçersiz veri adresi');
  try {
    const file = rangeBuffer(url, Number(g.size));
    const metadata = await parquetMetadataAsync(file);
    const raw = (await parquetReadObjects({ file, metadata, columns: COLUMNS, rowStart: g.start, rowEnd: g.end, compressors })) as Row[];
    const bbox = job.bbox as Bbox;
    const mapped = raw.map((r) => mapOvertureRow(r, bbox)).filter((r): r is PoiRow => r !== null);
    const added = await insertPois(env, mapped, String(job.release));
    const next = Number(job.done) + 1;
    const finished = next >= plan.length;
    await runQuery(
      env,
      `UPDATE hunter_poi_imports SET done = $2, rows_added = rows_added + $3, status = $4, updated_at = NOW() WHERE id = $1`,
      [importId, next, added, finished ? 'bitti' : 'calisiyor'],
    );
    return { done: next, steps: plan.length, added: Number(job.rows_added) + added, finished, status: finished ? 'bitti' : 'calisiyor' };
  } catch (err) {
    const message = err instanceof Error ? err.message.slice(0, 300) : 'Bilinmeyen hata';
    await runQuery(env, `UPDATE hunter_poi_imports SET error = $2, updated_at = NOW() WHERE id = $1`, [importId, message]);
    throw err;
  }
}

export async function overtureStatus(env: EnvSource) {
  await ensureOvertureSchema(env);
  const count = await runQuery(env, 'SELECT COUNT(*)::int AS n, COUNT(phone)::int AS phone, COUNT(website)::int AS website, COUNT(instagram)::int AS instagram, MAX(release) AS release FROM hunter_poi');
  const last = await runQuery(env, 'SELECT id, release, done, jsonb_array_length(groups) AS steps, rows_added, status, error, updated_at FROM hunter_poi_imports ORDER BY id DESC LIMIT 1');
  const c = count[0] ?? {};
  return {
    total: Number(c.n ?? 0),
    withPhone: Number(c.phone ?? 0),
    withWebsite: Number(c.website ?? 0),
    withInstagram: Number(c.instagram ?? 0),
    release: c.release ?? null,
    lastImport: last[0] ?? null,
    attribution: OVERTURE_ATTRIBUTION,
  };
}

// Sektör sözcüğünü Overture kategori adlarıyla (İngilizce, alt çizgili) eşleştirmek için düzenli ifade parçaları.
// Her parça bir kategori sözcüğünün başında aranır; "(\\b)" yerine "[ _]" sınırı kullanılır.
// Sonunda [ _]|$ olanlar tam sözcüktür (ör. "bar", "barber" ile karışmasın diye).
const END = '([ _]|$)';
const CATEGORY_STEMS: Record<string, string[]> = {
  'Kuaför': ['hair', 'barber'],
  'Güzellik salonu': ['beauty', 'nail', 'skin_care', 'cosmetic', `spa${END}`, 'day_spa', 'waxing', 'makeup', 'eyelash', 'eyebrow'],
  'Kafe': ['cafe', 'coffee', 'tea_room'],
  'Restoran': ['restaurant', 'kebab', 'pizza', 'burger', 'diner', 'bistro', 'steakhouse', 'seafood'],
  'Bar': [`bar${END}`, `pub${END}`, 'night_club', 'lounge', 'brewery', 'winery'],
  'Diş kliniği': ['dentist', 'dental', 'orthodont'],
  'Klinik': ['clinic', 'doctor', 'physician', 'medical_center', 'physical_therap', 'dermatolog', 'psycholog'],
  'Veteriner': ['veterinar', 'pet_', `pet${END}`, 'animal_hospital'],
  'Eczane': ['pharmac', 'drugstore'],
  'Spor salonu': ['gym', 'fitness', 'yoga', 'pilates', 'martial_arts', 'boxing', 'dance_studio'],
  'Emlak ofisi': ['real_estate'],
  'Hukuk bürosu': ['lawyer', 'legal_', 'attorney', 'law_firm'],
  'Muhasebe': ['accountant', 'accounting', 'tax_', 'bookkeep'],
  'Giyim mağazası': ['clothing', 'fashion', 'boutique', 'apparel', 'shoe_store', 'bridal'],
  'Çiçekçi': ['florist', 'flower'],
  'Fotoğraf stüdyosu': ['photograph', 'photo_'],
  'Oto servis': ['auto_', 'automotive', 'car_repair', 'car_wash', 'car_dealer', 'tire', 'motorcycle'],
  'Eğitim kursu': ['school', 'education', 'tutor', 'language_', 'college', 'training', 'test_prep'],
  'Fırın / pastane': ['bakery', 'pastry', 'dessert', 'patisserie', 'confection', 'cake'],
  'Optik': ['optician', 'optical', 'eyewear', 'optometr'],
  'Kuyumcu': ['jewel'],
  'Otel': ['hotel', 'hostel', 'guest_house', 'accommodation', 'bed_and_breakfast'],
  'Dövme stüdyosu': ['tattoo', 'piercing'],
  'Terzi': ['tailor', 'sewing', 'alteration'],
  'Mobilya': ['furniture', 'interior_design', 'home_decor'],
  'Market': ['grocery', 'supermarket', 'convenience'],
};

const PLACE_WORDS = new Set(['istanbul', 'beşiktaş', 'besiktas', 'levent', 'etiler', 'ortaköy', 'ortakoy', 'bebek', 'arnavutköy', 'ulus', 'balmumcu', 'dikilitaş', 'gayrettepe', 'yıldız', 'abbasağa', 'akat', 'kuruçeşme', 'şişli', 'sarıyer']);

export type OverturePlace = PlaceResult & { instagram: string | null; email: string | null; source: 'overture' };

/** İçe aktarılmış Overture verisinde, merkez çevresinde arar. Hiçbir dış istek yapmaz. */
export async function searchOverture(env: EnvSource, input: { query: string; lat: number; lng: number; radiusM: number; limit: number }) {
  await ensureOvertureSchema(env);
  const sector = sectorFor(input.query);
  const stems = sector ? CATEGORY_STEMS[sector.label] : undefined;
  const values: unknown[] = [input.lat, input.lng, Math.min(Math.max(input.radiusM, 100), 20000)];
  let match: string;
  if (stems?.length) {
    values.push(stems.map((s) => `(^|[ _])${s}`));
    match = `cat_text ~ ANY($4::text[])`;
  } else {
    const word = input.query
      .toLocaleLowerCase('tr')
      .split(/[\s,]+/u)
      .filter((t) => t && !PLACE_WORDS.has(t))
      .join(' ')
      .slice(0, 60);
    if (!word) throw new Error('Arama için bir sektör ya da işletme adı yazın.');
    values.push(`%${word.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
    match = `(name ILIKE $4 OR cat_text ILIKE $4)`;
  }
  values.push(Math.min(Math.max(input.limit, 1), 200));
  // Yaklaşık mesafe (metre); küçük alanlarda yeterince doğru.
  const rows = await runQuery(
    env,
    `SELECT * FROM (
       SELECT *, 111320 * sqrt(power(lat - $1, 2) + power((lng - $2) * cos(radians($1)), 2)) AS dist
       FROM hunter_poi
       WHERE lat BETWEEN $1 - ($3 / 111320.0) AND $1 + ($3 / 111320.0)
         AND lng BETWEEN $2 - ($3 / (111320.0 * cos(radians($1)))) AND $2 + ($3 / (111320.0 * cos(radians($1))))
         AND ${match}
     ) t WHERE dist <= $3
     ORDER BY (phone IS NOT NULL OR instagram IS NOT NULL) DESC, confidence DESC NULLS LAST, dist ASC
     LIMIT $5`,
    values,
  );
  const results: OverturePlace[] = rows.map((r) => ({
    placeId: `ovt:${r.id}`,
    name: r.name,
    category: sector?.label ?? r.category,
    primaryType: r.category,
    types: r.category ? [String(r.category)] : [],
    address: r.address,
    district: r.locality,
    lat: Number(r.lat),
    lng: Number(r.lng),
    phone: r.phone,
    website: r.website,
    googleMapsUri: `https://www.google.com/maps/search/?api=1&query=${Number(r.lat)},${Number(r.lng)}`,
    rating: null,
    reviewCount: null,
    businessStatus: null,
    priceLevel: null,
    instagram: r.instagram,
    email: r.email,
    source: 'overture',
  }));
  return { results };
}
