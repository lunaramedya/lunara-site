// OpenStreetMap (Overpass API) ile ücretsiz işletme arama. Anahtar ve ücret yok.
// Veri © OpenStreetMap katkıcıları, ODbL lisansı: https://www.openstreetmap.org/copyright
// Kullanım kuralları: https://dev.overpass-api.de/overpass-doc/en/preface/commons.html
// Google kadar eksiksiz değildir; özellikle telefon ve web sitesi alanları seyrek olabilir.
import type { PlaceResult } from './places.js';

type EnvSource = Record<string, string | undefined>;
type OsmElement = { type: 'node' | 'way' | 'relation'; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> };

// Türkçe sektör sözcüğü → OSM etiketleri. Eşleşme yoksa ada göre aranır.
const SECTORS: { words: string[]; label: string; tags: [string, string][] }[] = [
  { words: ['kuaför', 'kuafor', 'berber', 'saç'], label: 'Kuaför', tags: [['shop', 'hairdresser']] },
  { words: ['güzellik', 'guzellik', 'tırnak', 'tirnak', 'nail', 'cilt', 'epilasyon', 'makyaj'], label: 'Güzellik salonu', tags: [['shop', 'beauty'], ['shop', 'cosmetics']] },
  { words: ['kafe', 'cafe', 'kahve'], label: 'Kafe', tags: [['amenity', 'cafe']] },
  { words: ['restoran', 'restaurant', 'lokanta', 'yemek'], label: 'Restoran', tags: [['amenity', 'restaurant'], ['amenity', 'fast_food']] },
  { words: ['bar', 'pub'], label: 'Bar', tags: [['amenity', 'bar'], ['amenity', 'pub']] },
  { words: ['diş', 'dis', 'dental'], label: 'Diş kliniği', tags: [['amenity', 'dentist'], ['healthcare', 'dentist']] },
  { words: ['klinik', 'doktor', 'muayenehane', 'fizik'], label: 'Klinik', tags: [['amenity', 'clinic'], ['amenity', 'doctors'], ['healthcare', 'physiotherapist']] },
  { words: ['veteriner', 'pet'], label: 'Veteriner', tags: [['amenity', 'veterinary'], ['shop', 'pet']] },
  { words: ['eczane'], label: 'Eczane', tags: [['amenity', 'pharmacy']] },
  { words: ['pilates', 'yoga', 'spor', 'fitness', 'gym'], label: 'Spor salonu', tags: [['leisure', 'fitness_centre'], ['leisure', 'sports_centre']] },
  { words: ['emlak'], label: 'Emlak ofisi', tags: [['office', 'estate_agent']] },
  { words: ['avukat', 'hukuk'], label: 'Hukuk bürosu', tags: [['office', 'lawyer']] },
  { words: ['muhasebe', 'mali müşavir', 'smmm'], label: 'Muhasebe', tags: [['office', 'accountant'], ['office', 'tax_advisor']] },
  { words: ['butik', 'giyim', 'moda'], label: 'Giyim mağazası', tags: [['shop', 'clothes'], ['shop', 'boutique']] },
  { words: ['çiçek', 'cicek'], label: 'Çiçekçi', tags: [['shop', 'florist']] },
  { words: ['fotoğraf', 'fotograf', 'stüdyo'], label: 'Fotoğraf stüdyosu', tags: [['shop', 'photo'], ['craft', 'photographer']] },
  { words: ['oto', 'servis', 'tamir'], label: 'Oto servis', tags: [['shop', 'car_repair'], ['shop', 'car']] },
  { words: ['kurs', 'eğitim', 'egitim', 'dershane', 'okul'], label: 'Eğitim kursu', tags: [['amenity', 'language_school'], ['amenity', 'driving_school'], ['office', 'educational_institution'], ['amenity', 'prep_school']] },
  { words: ['fırın', 'firin', 'pastane', 'tatlı'], label: 'Fırın / pastane', tags: [['shop', 'bakery'], ['shop', 'pastry'], ['shop', 'confectionery']] },
  { words: ['optik', 'gözlük'], label: 'Optik', tags: [['shop', 'optician']] },
  { words: ['kuyumcu'], label: 'Kuyumcu', tags: [['shop', 'jewelry']] },
  { words: ['otel', 'pansiyon'], label: 'Otel', tags: [['tourism', 'hotel'], ['tourism', 'guest_house']] },
  { words: ['dövme', 'dovme', 'tattoo'], label: 'Dövme stüdyosu', tags: [['shop', 'tattoo']] },
  { words: ['terzi'], label: 'Terzi', tags: [['craft', 'tailor'], ['shop', 'tailor']] },
  { words: ['mobilya'], label: 'Mobilya', tags: [['shop', 'furniture']] },
  { words: ['market', 'bakkal'], label: 'Market', tags: [['shop', 'convenience'], ['shop', 'supermarket']] },
];

const PLACE_WORDS = new Set(['istanbul', 'beşiktaş', 'besiktas', 'levent', 'etiler', 'ortaköy', 'ortakoy', 'bebek', 'arnavutköy', 'ulus', 'balmumcu', 'dikilitaş', 'gayrettepe', 'yıldız', 'abbasağa', 'akat', 'kuruçeşme', 'şişli', 'sarıyer', 'kadıköy', 'üsküdar']);

function tokens(query: string) {
  return query.toLocaleLowerCase('tr').split(/[\s,]+/u).filter(Boolean);
}

function escapeRegex(value: string) {
  return value.replace(/[\\^$.|?*+()[\]{}"]/g, '\\$&');
}

export function sectorFor(query: string) {
  const q = query.toLocaleLowerCase('tr');
  const t = tokens(query);
  return SECTORS.find((s) => s.words.some((w) => (w.includes(' ') ? q.includes(w) : t.some((tok) => tok.startsWith(w))))) ?? null;
}

function buildQuery(input: { query: string; lat: number; lng: number; radiusM: number; limit: number }) {
  const around = `(around:${Math.round(input.radiusM)},${input.lat.toFixed(6)},${input.lng.toFixed(6)})`;
  const sector = sectorFor(input.query);
  let selectors: string[];
  if (sector) {
    selectors = sector.tags.map(([k, v]) => `nwr${around}["name"]["${k}"="${v}"];`);
  } else {
    const word = tokens(input.query).filter((t) => !PLACE_WORDS.has(t)).join(' ').slice(0, 60);
    if (!word) throw new Error('Arama için bir sektör ya da işletme adı yazın.');
    const re = escapeRegex(word);
    selectors = ['shop', 'amenity', 'craft', 'office', 'leisure', 'healthcare', 'tourism'].map((k) => `nwr${around}["name"~"${re}",i]["${k}"];`);
  }
  return `[out:json][timeout:20];(${selectors.join('')});out center tags ${Math.min(Math.max(input.limit, 1), 200)};`;
}

function firstTag(tags: Record<string, string>, keys: string[]) {
  for (const k of keys) {
    const v = tags[k]?.trim();
    if (v) return v.split(';')[0].trim();
  }
  return null;
}

function cleanWebsite(value: string | null) {
  if (!value) return null;
  const withScheme = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.toString().slice(0, 300);
  } catch {
    return null;
  }
}

function instagramOf(tags: Record<string, string>) {
  const raw = firstTag(tags, ['contact:instagram', 'instagram']);
  if (!raw) return null;
  const m = raw.match(/instagram\.com\/([A-Za-z0-9._]{1,30})/i);
  const handle = (m ? m[1] : raw).replace(/^@/, '').trim();
  return /^[A-Za-z0-9._]{1,30}$/.test(handle) ? handle : null;
}

export type OsmPlace = PlaceResult & { instagram: string | null; email: string | null; source: 'osm' };

function mapElement(el: OsmElement, fallbackLabel: string | null): OsmPlace | null {
  const tags = el.tags ?? {};
  const name = tags.name?.trim();
  if (!name) return null;
  const lat = el.lat ?? el.center?.lat ?? null;
  const lng = el.lon ?? el.center?.lon ?? null;
  const street = [tags['addr:street'], tags['addr:housenumber']].filter(Boolean).join(' ');
  const district = tags['addr:district'] ?? tags['addr:city:district'] ?? null;
  const address = [street, tags['addr:suburb'] ?? tags['addr:neighbourhood'], district, tags['addr:city']].filter(Boolean).join(', ') || null;
  const kind = tags.shop ?? tags.amenity ?? tags.craft ?? tags.office ?? tags.leisure ?? tags.healthcare ?? tags.tourism ?? null;
  const email = firstTag(tags, ['contact:email', 'email']);
  return {
    placeId: `osm:${el.type}/${el.id}`,
    name: name.slice(0, 200),
    category: fallbackLabel ?? kind,
    primaryType: kind,
    types: kind ? [kind] : [],
    address,
    district,
    lat,
    lng,
    phone: firstTag(tags, ['contact:phone', 'phone', 'contact:mobile', 'mobile']),
    website: cleanWebsite(firstTag(tags, ['contact:website', 'website'])),
    // Ücretsiz Google Haritalar bağlantısı (Maps URLs, API değil): demo sayfasındaki "yol tarifi" için.
    googleMapsUri: lat !== null && lng !== null ? `https://www.google.com/maps/search/?api=1&query=${lat},${lng}` : null,
    rating: null,
    reviewCount: null,
    businessStatus: tags['disused:shop'] || tags['disused:amenity'] ? 'CLOSED_PERMANENTLY' : null,
    priceLevel: null,
    instagram: instagramOf(tags),
    email: email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email.toLowerCase().slice(0, 160) : null,
    source: 'osm',
  };
}

export async function searchOsm(env: EnvSource, input: { query: string; lat: number; lng: number; radiusM: number; limit?: number }) {
  const limit = input.limit ?? 60;
  const sector = sectorFor(input.query);
  const body = new URLSearchParams({ data: buildQuery({ ...input, radiusM: Math.min(Math.max(input.radiusM, 100), 10000), limit }) });
  const endpoint = env.OVERPASS_URL?.trim() || 'https://overpass-api.de/api/interpreter';
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'LunaraMedyaPanel/1.0 (+https://www.lunaramedya.com)' },
    body,
    signal: AbortSignal.timeout(25000),
  });
  if (response.status === 429 || response.status === 504) {
    throw new Error('OpenStreetMap sunucusu şu an yoğun. Bir dakika sonra tekrar deneyin.');
  }
  if (!response.ok) {
    throw new Error(`OpenStreetMap araması başarısız (${response.status}).`);
  }
  const data = (await response.json().catch(() => null)) as { elements?: OsmElement[] } | null;
  const seen = new Set<string>();
  const results: OsmPlace[] = [];
  for (const el of data?.elements ?? []) {
    const place = mapElement(el, sector?.label ?? null);
    if (!place || seen.has(place.placeId)) continue;
    seen.add(place.placeId);
    results.push(place);
  }
  return { results };
}
