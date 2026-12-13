// Google Places için aylık KESİN sınır. Amaç: hiçbir ay ücretsiz kotanın dışına çıkmamak.
//
// - Google her SKU için aylık ücretsiz kullanım tanır (Text Search Enterprise, Place Details
//   Enterprise + Atmosphere ve Place Photos için 1.000'er istek). Kaynak:
//   https://developers.google.com/maps/billing/pricing
// - Sayaç Google'ın fatura ayına göre (Pasifik saati) tutulur. Böylece ay başında Türkiye saati
//   Google'dan 10-11 saat önce yeni aya geçtiğinde sayaç erken sıfırlanmaz.
// - Her istekten ÖNCE yer ayrılır; ayrılamazsa istek hiç yapılmaz. Hata olsa da geri verilmez.
// - Veritabanına ulaşılamazsa istek yapılmaz (güvenli tarafta kalır).
// - Sınırlar kodda sabittir; ortam değişkeniyle yalnızca DÜŞÜRÜLEBİLİR, yükseltilemez.
import { runQuery as dbQuery } from '../db.js';

type EnvSource = Record<string, string | undefined>;
type Row = Record<string, any>;
const runQuery = (env: EnvSource, sql: string, values: unknown[] = []) => dbQuery(env, sql, values) as Promise<Row[]>;

export type PlacesSku = 'text_search_enterprise' | 'place_details_atmosphere' | 'place_photos';

export const PLACES_SKUS: Record<PlacesSku, { label: string; freeMonthly: number; hardCap: number; env: string }> = {
  // %20 pay bırakılır: aynı faturaya bağlı başka bir proje ya da sayılamayan bir istek olsa bile kota aşılmaz.
  text_search_enterprise: { label: 'Google arama sayfası', freeMonthly: 1000, hardCap: 800, env: 'PLACES_CAP_SEARCH' },
  place_details_atmosphere: { label: 'Google işletme ayrıntısı', freeMonthly: 1000, hardCap: 800, env: 'PLACES_CAP_DETAILS' },
  place_photos: { label: 'Google fotoğraf', freeMonthly: 1000, hardCap: 800, env: 'PLACES_CAP_PHOTOS' },
};

export class QuotaExceededError extends Error {
  constructor(public sku: PlacesSku, public cap: number) {
    super(`Bu ayın ücretsiz Google kotası doldu (${PLACES_SKUS[sku].label}: ${cap}). Ücret çıkmaması için istek yapılmadı.`);
    this.name = 'QuotaExceededError';
  }
}

export function capFor(env: EnvSource, sku: PlacesSku) {
  const def = PLACES_SKUS[sku];
  const raw = Number(env[def.env]);
  if (Number.isFinite(raw) && raw >= 0) {
    return Math.min(Math.floor(raw), def.hardCap);
  }
  return def.hardCap;
}

const MONTH_SQL = `to_char(NOW() AT TIME ZONE 'America/Los_Angeles', 'YYYY-MM')`;

let tableReady = false;
async function ensureTable(env: EnvSource) {
  if (tableReady) return;
  await runQuery(
    env,
    `CREATE TABLE IF NOT EXISTS hunter_api_month (
      month TEXT NOT NULL,
      sku TEXT NOT NULL,
      count INTEGER NOT NULL DEFAULT 0,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (month, sku)
    )`,
  );
  tableReady = true;
}

/**
 * Google isteğinden önce çağrılır. Sınır içindeyse sayacı artırır, değilse QuotaExceededError atar.
 * Tek SQL ifadesiyle yapılır; aynı anda gelen istekler sınırı birlikte aşamaz.
 */
export async function reservePlaces(env: EnvSource, sku: PlacesSku, amount = 1) {
  const cap = capFor(env, sku);
  if (amount <= 0) return;
  if (amount > cap) throw new QuotaExceededError(sku, cap);
  await ensureTable(env);
  const rows = await runQuery(
    env,
    `INSERT INTO hunter_api_month (month, sku, count) VALUES (${MONTH_SQL}, $1, $2)
     ON CONFLICT (month, sku) DO UPDATE SET count = hunter_api_month.count + EXCLUDED.count, updated_at = NOW()
       WHERE hunter_api_month.count + EXCLUDED.count <= $3
     RETURNING count`,
    [sku, amount, cap],
  );
  if (!rows.length) {
    throw new QuotaExceededError(sku, cap);
  }
}

export async function placesQuotaStatus(env: EnvSource) {
  await ensureTable(env);
  const rows = await runQuery(env, `SELECT ${MONTH_SQL} AS month, sku, count FROM hunter_api_month WHERE month = ${MONTH_SQL}`);
  const monthRows = await runQuery(env, `SELECT ${MONTH_SQL} AS month`);
  const used = Object.fromEntries(rows.map((r) => [r.sku, Number(r.count)]));
  return {
    month: String(monthRows[0]?.month ?? ''),
    skus: (Object.keys(PLACES_SKUS) as PlacesSku[]).map((sku) => {
      const cap = capFor(env, sku);
      const u = used[sku] ?? 0;
      return { sku, label: PLACES_SKUS[sku].label, used: u, cap, freeMonthly: PLACES_SKUS[sku].freeMonthly, left: Math.max(cap - u, 0) };
    }),
  };
}

export async function placesLeft(env: EnvSource, sku: PlacesSku) {
  const status = await placesQuotaStatus(env);
  return status.skus.find((s) => s.sku === sku)?.left ?? 0;
}
