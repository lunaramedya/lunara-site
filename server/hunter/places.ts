// Google Places API (New) — resmi API, kazıma yok.
// https://developers.google.com/maps/documentation/places/web-service/text-search
// Her istek önce quota.ts'ten yer ayırır; aylık ücretsiz kota dolunca istek yapılmaz.
import { QuotaExceededError, reservePlaces } from './quota.js';

type EnvSource = Record<string, string | undefined>;

const SEARCH_FIELDS = [
  'places.id',
  'places.displayName',
  'places.formattedAddress',
  'places.addressComponents',
  'places.location',
  'places.types',
  'places.primaryType',
  'places.primaryTypeDisplayName',
  'places.nationalPhoneNumber',
  'places.internationalPhoneNumber',
  'places.websiteUri',
  'places.googleMapsUri',
  'places.rating',
  'places.userRatingCount',
  'places.businessStatus',
  'places.priceLevel',
  'nextPageToken',
].join(',');

const DETAIL_FIELDS = [
  'id',
  'displayName',
  'formattedAddress',
  'location',
  'primaryTypeDisplayName',
  'nationalPhoneNumber',
  'internationalPhoneNumber',
  'websiteUri',
  'googleMapsUri',
  'rating',
  'userRatingCount',
  'regularOpeningHours',
  'editorialSummary',
  'photos',
  'reviews',
].join(',');

export type PlaceResult = {
  placeId: string;
  name: string;
  category: string | null;
  primaryType: string | null;
  types: string[];
  address: string | null;
  district: string | null;
  lat: number | null;
  lng: number | null;
  phone: string | null;
  website: string | null;
  googleMapsUri: string | null;
  rating: number | null;
  reviewCount: number | null;
  businessStatus: string | null;
  priceLevel: string | null;
};

export type PlaceDetails = {
  summary: string | null;
  hours: string[];
  photos: { name: string; width: number; height: number; attributions: { displayName: string; uri?: string }[] }[];
  reviews: { author: string; authorUri?: string; rating: number; text: string; relativeTime: string; publishTime?: string }[];
};

function apiKey(env: EnvSource) {
  const key = env.GOOGLE_PLACES_API_KEY?.trim();
  if (!key) {
    throw new Error('GOOGLE_PLACES_API_KEY tanımlı değil. Vercel ortam değişkenlerine ekleyin.');
  }
  return key;
}

export function isPlacesConfigured(env: EnvSource) {
  return Boolean(env.GOOGLE_PLACES_API_KEY?.trim());
}

type RawPlace = Record<string, any>;

function districtOf(place: RawPlace): string | null {
  const components: RawPlace[] = place.addressComponents ?? [];
  const pick = (type: string) => components.find((c) => (c.types ?? []).includes(type))?.longText ?? null;
  return pick('administrative_area_level_2') ?? pick('sublocality_level_1') ?? pick('locality');
}

function mapPlace(place: RawPlace): PlaceResult {
  return {
    placeId: String(place.id),
    name: String(place.displayName?.text ?? 'İsimsiz işletme'),
    category: place.primaryTypeDisplayName?.text ?? null,
    primaryType: place.primaryType ?? null,
    types: Array.isArray(place.types) ? place.types : [],
    address: place.formattedAddress ?? null,
    district: districtOf(place),
    lat: place.location?.latitude ?? null,
    lng: place.location?.longitude ?? null,
    phone: place.nationalPhoneNumber ?? place.internationalPhoneNumber ?? null,
    website: place.websiteUri ?? null,
    googleMapsUri: place.googleMapsUri ?? null,
    rating: typeof place.rating === 'number' ? place.rating : null,
    reviewCount: typeof place.userRatingCount === 'number' ? place.userRatingCount : null,
    businessStatus: place.businessStatus ?? null,
    priceLevel: place.priceLevel ?? null,
  };
}

async function googleFetch(env: EnvSource, url: string, init: RequestInit & { fieldMask: string }) {
  const response = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': apiKey(env),
      'X-Goog-FieldMask': init.fieldMask,
      ...(init.headers ?? {}),
    },
    signal: AbortSignal.timeout(15000),
  });
  const data = (await response.json().catch(() => null)) as RawPlace | null;
  if (!response.ok) {
    const message = data?.error?.message ?? `Google Places hatası (${response.status})`;
    throw new Error(String(message).slice(0, 300));
  }
  return data ?? {};
}

export async function searchPlaces(
  env: EnvSource,
  input: { query: string; lat?: number; lng?: number; radiusM?: number; pages?: number },
) {
  const results: PlaceResult[] = [];
  let pageToken: string | undefined;
  const pages = Math.min(Math.max(input.pages ?? 1, 1), 3);
  let requests = 0;

  for (let page = 0; page < pages; page += 1) {
    const body: Record<string, unknown> = {
      textQuery: input.query,
      languageCode: 'tr',
      regionCode: 'TR',
      pageSize: 20,
    };
    if (typeof input.lat === 'number' && typeof input.lng === 'number') {
      body.locationBias = {
        circle: {
          center: { latitude: input.lat, longitude: input.lng },
          radius: Math.min(Math.max(input.radiusM ?? 2500, 100), 50000),
        },
      };
    }
    if (pageToken) {
      body.pageToken = pageToken;
    }
    try {
      await reservePlaces(env, 'text_search_enterprise', 1);
    } catch (err) {
      // İlk sayfa bile ayrılamadıysa çağırana bildir; sonraki sayfalarda eldekiyle dön.
      if (err instanceof QuotaExceededError && page > 0) {
        return { results, requests, capped: true };
      }
      throw err;
    }
    const data = await googleFetch(env, 'https://places.googleapis.com/v1/places:searchText', {
      method: 'POST',
      body: JSON.stringify(body),
      fieldMask: SEARCH_FIELDS,
    });
    requests += 1;
    for (const place of data.places ?? []) {
      results.push(mapPlace(place));
    }
    pageToken = data.nextPageToken;
    if (!pageToken) {
      break;
    }
  }

  return { results, requests, capped: false };
}

export async function getPlaceDetails(env: EnvSource, placeId: string): Promise<{ place: PlaceResult; details: PlaceDetails }> {
  if (!/^[A-Za-z0-9_-]{10,300}$/.test(placeId)) {
    throw new Error('Geçersiz place_id');
  }
  await reservePlaces(env, 'place_details_atmosphere', 1);
  const data = await googleFetch(env, `https://places.googleapis.com/v1/places/${placeId}?languageCode=tr&regionCode=TR`, {
    method: 'GET',
    fieldMask: DETAIL_FIELDS,
  });
  const details: PlaceDetails = {
    summary: data.editorialSummary?.text ?? null,
    hours: data.regularOpeningHours?.weekdayDescriptions ?? [],
    photos: (data.photos ?? []).slice(0, 8).map((photo: RawPlace) => ({
      name: String(photo.name),
      width: Number(photo.widthPx ?? 0),
      height: Number(photo.heightPx ?? 0),
      attributions: (photo.authorAttributions ?? []).map((a: RawPlace) => ({ displayName: String(a.displayName ?? ''), uri: a.uri })),
    })),
    reviews: (data.reviews ?? []).slice(0, 5).map((review: RawPlace) => ({
      author: String(review.authorAttribution?.displayName ?? 'Google kullanıcısı'),
      authorUri: review.authorAttribution?.uri,
      rating: Number(review.rating ?? 0),
      text: String(review.text?.text ?? review.originalText?.text ?? ''),
      relativeTime: String(review.relativePublishTimeDescription ?? ''),
      publishTime: review.publishTime,
    })),
  };
  return { place: mapPlace({ ...data, id: data.id ?? placeId }), details };
}

/** Fotoğraf baytlarını getirir; anahtar tarayıcıya hiç gitmez. */
export async function fetchPlacePhoto(env: EnvSource, photoName: string, maxWidth = 1200) {
  if (!/^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/.test(photoName)) {
    throw new Error('Geçersiz fotoğraf');
  }
  await reservePlaces(env, 'place_photos', 1);
  const url = `https://places.googleapis.com/v1/${photoName}/media?maxWidthPx=${Math.min(Math.max(maxWidth, 200), 1600)}`;
  const response = await fetch(url, {
    headers: { 'X-Goog-Api-Key': apiKey(env) },
    redirect: 'follow',
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    throw new Error(`Fotoğraf alınamadı (${response.status})`);
  }
  const type = response.headers.get('content-type') ?? 'image/jpeg';
  if (!type.startsWith('image/')) {
    throw new Error('Fotoğraf türü beklenmedik');
  }
  const buffer = Buffer.from(await response.arrayBuffer());
  return { type, buffer };
}
