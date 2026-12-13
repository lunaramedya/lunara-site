import crypto from 'crypto';
import { runQuery as dbQuery } from '../db.js';
import { auditWebsite, type WebsiteAudit } from './audit.js';
import { decideChannel, pickEmail, type Channel } from './channel.js';
import { collectDemoAssets, type DemoAssets } from './assets.js';
import { defaultDemoConfig, type DemoConfig, type DemoFamily } from './demo.js';
import { cleanHandle, fetchInstagramStats, isInstagramConfigured, type InstagramStats } from './instagram.js';
import { buildDraft, isAiConfigured } from './messages.js';
import { getPlaceDetails, isPlacesConfigured, searchPlaces, type PlaceDetails, type PlaceResult } from './places.js';
import { countUsage, ensureHunterSchema } from './schema.js';
import { searchOsm, type OsmPlace } from './osm.js';
import { overtureStatus, searchOverture, startOvertureImport, stepOvertureImport, type OverturePlace } from './overture.js';
import { placesLeft, placesQuotaStatus, QuotaExceededError } from './quota.js';
import { scoreBusiness } from './score.js';
import { complianceGaps, getHunterSettings, saveHunterSettings, type HunterSettings } from './settings.js';

type EnvSource = Record<string, string | undefined>;
type Row = Record<string, any>;

const runQuery = (env: EnvSource, sql: string, values: unknown[] = []) => dbQuery(env, sql, values) as Promise<Row[]>;

export const STAGES = ['yeni', 'incelendi', 'demo_hazir', 'iletildi', 'yanit', 'gorusme', 'teklif', 'kazanildi', 'kaybedildi', 'ret'] as const;
export const OUTCOMES = ['yanit_yok', 'yanit', 'olumsuz', 'gorusme', 'kazanildi', 'ret'] as const;

const token = () => crypto.randomBytes(18).toString('base64url');

function publicBase(settings: HunterSettings) {
  try {
    return new URL(settings.agency.website).origin;
  } catch {
    return 'https://www.lunaramedya.com';
  }
}

function asInt(value: unknown, fallback: number | null = null) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n) : fallback;
}

/** Elle girilen web sitesini http(s) adresine çevirir; başka şemaları (javascript: vb.) kabul etmez. */
function websiteUrl(value: unknown) {
  const raw = str(value, 300);
  if (!raw) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(raw) ? raw : `https://${raw}`;
  try {
    const url = new URL(withScheme);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('x');
    return url.toString().slice(0, 300);
  } catch {
    throw new Error('Web sitesi geçerli bir adres olmalı (örn. ornek.com).');
  }
}

function str(value: unknown, max = 500) {
  if (value === undefined || value === null) return null;
  const s = String(value).trim().slice(0, max);
  return s.length ? s : null;
}

async function logActivity(env: EnvSource, businessId: number | null, kind: string, detail: unknown = null) {
  await runQuery(env, 'INSERT INTO hunter_activity (business_id, kind, detail) VALUES ($1, $2, $3::jsonb)', [
    businessId,
    kind,
    JSON.stringify(detail),
  ]);
}

/** Toplu işlemlerde aynı "geri al" kaydını paylaşmak için panelin gönderdiği kimlik; yoksa yenisi üretilir. */
function batchIdFrom(value: unknown) {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{8,40}$/.test(value) ? value : crypto.randomBytes(9).toString('base64url');
}

/** Aşama değişikliğini geri alınabilsin diye kaydeder. Hiçbir veri silinmez; geri alma yalnızca aşamayı eski haline döndürür. */
async function recordStage(env: EnvSource, batchId: string, action: string, businessId: number, from: string | null | undefined, to: string) {
  if (!from || from === to) return false;
  await runQuery(env, 'INSERT INTO hunter_stage_changes (batch_id, business_id, action, from_stage, to_stage) VALUES ($1, $2, $3, $4, $5)', [
    batchId,
    businessId,
    action,
    from,
    to,
  ]);
  return true;
}

const UNDO_LABELS: Record<string, string> = {
  inceleme: 'Site incelemesi',
  asama: 'Aşama değişikliği',
  demo: 'Demo oluşturma',
  gonderildi: 'Gönderildi işareti',
  sonuc: 'Mesaj sonucu',
  yeniye_don: 'Yeni’ye döndürme',
};

async function isSuppressed(env: EnvSource, b: Row) {
  if (b.opted_out) return true;
  const rows = await runQuery(
    env,
    `SELECT 1 FROM hunter_suppression
     WHERE (business_id = $1)
        OR ($2::text IS NOT NULL AND place_id = $2)
        OR ($3::text IS NOT NULL AND lower(email) = lower($3))
        OR ($4::text IS NOT NULL AND lower(instagram) = lower($4))
     LIMIT 1`,
    [b.id, b.place_id ?? null, b.email ?? null, b.instagram ?? null],
  );
  return rows.length > 0;
}

export async function getBusiness(env: EnvSource, id: number) {
  const rows = await runQuery(env, 'SELECT * FROM hunter_businesses WHERE id = $1', [id]);
  if (!rows[0]) throw new Error('İşletme bulunamadı');
  return rows[0];
}

async function rescore(env: EnvSource, id: number, settings?: HunterSettings) {
  const s = settings ?? (await getHunterSettings(env));
  const b = await getBusiness(env, id);
  const { score, reasons } = scoreBusiness({
    website: b.website,
    websiteKnown: (b.source !== 'osm' && b.source !== 'overture') || Boolean(b.website),
    rating: b.rating === null ? null : Number(b.rating),
    reviewCount: b.review_count,
    businessStatus: b.business_status,
    instagram: b.instagram,
    audit: b.audit as WebsiteAudit | null,
    ig: b.ig_stats as InstagramStats | null,
    optedOut: b.opted_out,
  });
  const decision = decideChannel({
    email: b.email,
    instagram: b.instagram,
    ig: b.ig_stats,
    category: b.category,
    explorationRate: s.outreach.explorationRate,
    seed: String(b.place_id ?? b.id),
  });
  await runQuery(
    env,
    `UPDATE hunter_businesses SET score = $2, score_reasons = $3::jsonb, channel = $4, channel_reason = $5, channel_explore = $6, updated_at = NOW() WHERE id = $1`,
    [id, score, JSON.stringify(reasons), decision.channel, decision.reason, decision.explore],
  );
}

const isGooglePlaceId = (placeId: unknown) => typeof placeId === 'string' && placeId.length > 0 && !placeId.startsWith('osm:') && !placeId.startsWith('ovt:');

async function upsertPlace(env: EnvSource, p: PlaceResult | OsmPlace | OverturePlace, searchId: number | null) {
  const source = 'source' in p ? p.source : 'google_places';
  const extra = 'source' in p ? p : null;
  const rows = await runQuery(
    env,
    `INSERT INTO hunter_businesses (place_id, name, category, primary_type, types, address, district, lat, lng, phone, website, google_maps_uri, rating, review_count, business_status, price_level, search_id, optout_token, source, instagram, email)
     VALUES ($1,$2,$3,$4,$5::jsonb,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21)
     ON CONFLICT (place_id) DO UPDATE SET
       name = EXCLUDED.name, category = EXCLUDED.category, primary_type = EXCLUDED.primary_type, types = EXCLUDED.types,
       address = COALESCE(EXCLUDED.address, hunter_businesses.address), district = COALESCE(EXCLUDED.district, hunter_businesses.district),
       lat = EXCLUDED.lat, lng = EXCLUDED.lng,
       phone = COALESCE(EXCLUDED.phone, hunter_businesses.phone), website = COALESCE(EXCLUDED.website, hunter_businesses.website),
       google_maps_uri = EXCLUDED.google_maps_uri, rating = COALESCE(EXCLUDED.rating, hunter_businesses.rating),
       review_count = COALESCE(EXCLUDED.review_count, hunter_businesses.review_count),
       business_status = COALESCE(EXCLUDED.business_status, hunter_businesses.business_status), price_level = EXCLUDED.price_level,
       instagram = COALESCE(hunter_businesses.instagram, EXCLUDED.instagram), email = COALESCE(hunter_businesses.email, EXCLUDED.email),
       updated_at = NOW()
     RETURNING id, (xmax = 0) AS inserted`,
    [
      p.placeId, p.name, p.category, p.primaryType, JSON.stringify(p.types), p.address, p.district, p.lat, p.lng, p.phone,
      p.website, p.googleMapsUri, p.rating, p.reviewCount, p.businessStatus, p.priceLevel, searchId, token(),
      source, extra?.instagram ?? null, extra?.email ?? null,
    ],
  );
  return { id: Number(rows[0].id), inserted: Boolean(rows[0].inserted) };
}

export const actions = {
  async status(env: EnvSource) {
    const settings = await getHunterSettings(env);
    const usage = await runQuery(env, `SELECT kind, count FROM hunter_usage WHERE day = (NOW() AT TIME ZONE 'Europe/Istanbul')::date`);
    return {
      config: {
        places: isPlacesConfigured(env),
        instagram: isInstagramConfigured(env),
        ai: isAiConfigured(env),
        passwordHashed: Boolean(env.ADMIN_PASSWORD_HASH?.trim()),
      },
      settings,
      complianceGaps: complianceGaps(settings),
      usage: Object.fromEntries(usage.map((u) => [u.kind, Number(u.count)])),
      quota: await placesQuotaStatus(env),
      stages: STAGES,
      outcomes: OUTCOMES,
    };
  },

  async overture(env: EnvSource) {
    return { overture: await overtureStatus(env) };
  },

  async overtureStart(env: EnvSource, body: Row) {
    const result = await startOvertureImport(env, body.bbox);
    await logActivity(env, null, 'overture_aktarim', { release: result.release, adim: result.steps });
    return result;
  },

  async overtureStep(env: EnvSource, body: Row) {
    const importId = asInt(body.importId, 0) ?? 0;
    if (!importId) throw new Error('İçe aktarma numarası eksik');
    return stepOvertureImport(env, importId);
  },

  async saveSettings(env: EnvSource, body: Row) {
    const settings = await saveHunterSettings(env, body.settings);
    await logActivity(env, null, 'ayarlar', null);
    return { settings, complianceGaps: complianceGaps(settings) };
  },

  async search(env: EnvSource, body: Row) {
    const settings = await getHunterSettings(env);
    const query = str(body.query, 200);
    if (!query) throw new Error('Arama metni zorunlu (örn. "Beşiktaş kuaför").');
    const pages = Math.min(Math.max(asInt(body.pages, 1) ?? 1, 1), 3);
    const lat = typeof body.lat === 'number' ? body.lat : settings.discovery.defaultCenter.lat;
    const lng = typeof body.lng === 'number' ? body.lng : settings.discovery.defaultCenter.lng;
    const radiusM = asInt(body.radiusM, settings.discovery.defaultRadiusM) ?? settings.discovery.defaultRadiusM;
    // Kaynak: "overture" (içe aktarılmış ücretsiz veri), "google" (aylık ücretsiz kota içinde),
    // "osm" (tamamen ücretsiz, canlı sorgu) ya da "otomatik" (önce Overture, sonra Google kotası, sonra OSM).
    const wanted = body.source === 'google' || body.source === 'osm' || body.source === 'overture' ? body.source : 'otomatik';
    let source: 'google' | 'osm' | 'overture' = 'osm';
    let note: string | null = null;
    let results: (PlaceResult | OsmPlace | OverturePlace)[] = [];
    const limit = pages * 20;
    if (wanted === 'overture' || wanted === 'otomatik') {
      const ovt = await overtureStatus(env);
      if (ovt.total > 0) {
        results = (await searchOverture(env, { query: str(body.sector, 120) ?? query, lat, lng, radiusM, limit })).results;
        source = 'overture';
        if (!results.length && wanted === 'otomatik') note = 'İçe aktarılan Overture verisinde sonuç çıkmadı; diğer kaynaklar denendi.';
      } else if (wanted === 'overture') {
        throw new Error('Overture verisi henüz içe aktarılmadı. Önce "Ücretsiz veriyi içe aktar" düğmesine basın.');
      }
    }
    if (!(source === 'overture' && (results.length || wanted === 'overture'))) {
      source = 'osm';
      if (wanted === 'google' || wanted === 'otomatik') {
        if (!isPlacesConfigured(env)) {
          if (wanted === 'google') throw new Error('Google anahtarı tanımlı değil. Ücretsiz Overture ya da OpenStreetMap kaynağını seçebilirsiniz.');
          note = note ?? 'Google anahtarı tanımlı olmadığı için ücretsiz OpenStreetMap kullanıldı.';
        } else if ((await placesLeft(env, 'text_search_enterprise')) <= 0) {
          if (wanted === 'google') throw new QuotaExceededError('text_search_enterprise', 0);
          note = 'Bu ayın ücretsiz Google kotası doldu; ücret çıkmaması için OpenStreetMap kullanıldı.';
        } else {
          source = 'google';
        }
      }
      if (source === 'google') {
        await countUsage(env, 'places_arama', pages, settings.discovery.dailyPlacesLimit);
        try {
          const r = await searchPlaces(env, { query, lat, lng, radiusM, pages });
          results = r.results;
          if (r.capped) note = 'Aylık ücretsiz Google kotası arama sırasında doldu; kalan sayfalar çekilmedi.';
        } catch (err) {
          if (!(err instanceof QuotaExceededError) || wanted === 'google') throw err;
          source = 'osm';
          note = 'Bu ayın ücretsiz Google kotası doldu; ücret çıkmaması için OpenStreetMap kullanıldı.';
        }
      }
      if (source === 'osm') {
        results = (await searchOsm(env, { query, lat, lng, radiusM, limit })).results;
      }
    }
    const areaLabel = str(body.area, 80);
    if (source !== 'google' && areaLabel) {
      results = results.map((p) => (p.district ? p : { ...p, district: areaLabel }));
    }
    const searchRows = await runQuery(
      env,
      'INSERT INTO hunter_searches (query, area, center_lat, center_lng, radius_m, found) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id',
      [source === 'osm' ? `${query} (OSM)` : source === 'overture' ? `${query} (Overture)` : query, str(body.area, 120), lat, lng, radiusM, results.length],
    );
    const searchId = Number(searchRows[0].id);
    let added = 0;
    const ids: number[] = [];
    for (const place of results) {
      const r = await upsertPlace(env, place, searchId);
      ids.push(r.id);
      if (r.inserted) {
        added += 1;
        await rescore(env, r.id, settings);
      }
    }
    await runQuery(env, 'UPDATE hunter_searches SET added = $2 WHERE id = $1', [searchId, added]);
    await logActivity(env, null, 'arama', { query, found: results.length, added, kaynak: source });
    return { found: results.length, added, ids, searchId, source, note };
  },

  async add(env: EnvSource, body: Row) {
    const name = str(body.name, 200);
    if (!name) throw new Error('İşletme adı zorunlu');
    const rows = await runQuery(
      env,
      `INSERT INTO hunter_businesses (source, name, category, address, district, phone, website, instagram, email, optout_token)
       VALUES ('manuel',$1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
      [name, str(body.category, 120), str(body.address, 300), str(body.district, 80), str(body.phone, 40), websiteUrl(body.website), cleanHandle(str(body.instagram, 80)), str(body.email, 160)?.toLowerCase() ?? null, token()],
    );
    const id = Number(rows[0].id);
    await rescore(env, id);
    await logActivity(env, id, 'eklendi', { kaynak: 'manuel' });
    return { id };
  },

  async list(env: EnvSource, q: URLSearchParams) {
    const where: string[] = [];
    const values: unknown[] = [];
    const add = (sql: string, value: unknown) => {
      values.push(value);
      where.push(sql.replace('?', `$${values.length}`));
    };
    if (q.get('stage')) add('stage = ?', q.get('stage'));
    if (q.get('channel')) add('channel = ?', q.get('channel'));
    if (q.get('district')) add('district ILIKE ?', `%${q.get('district')}%`);
    if (q.get('q')) add('(name ILIKE ? OR category ILIKE $X OR address ILIKE $X)'.replace(/\$X/g, `$${values.length + 1}`), `%${q.get('q')}%`);
    if (q.get('minScore') && asInt(q.get('minScore')) !== null) add('score >= ?', asInt(q.get('minScore')));
    if (q.get('website') === 'yok') where.push('website IS NULL');
    if (q.get('website') === 'var') where.push('website IS NOT NULL');
    if (q.get('followUp') === 'bugun') where.push(`next_follow_up <= (NOW() AT TIME ZONE 'Europe/Istanbul')::date`);
    if (q.get('hideClosed') !== '0') where.push(`stage NOT IN ('kaybedildi','ret')`);
    const sorts: Record<string, string> = {
      skor: 'score DESC NULLS LAST, review_count DESC NULLS LAST',
      yeni: 'created_at DESC',
      yorum: 'review_count DESC NULLS LAST',
      takip: 'next_follow_up ASC NULLS LAST',
      ad: 'name ASC',
    };
    const order = sorts[q.get('sort') ?? 'skor'] ?? sorts.skor;
    const limit = Math.min(Math.max(asInt(q.get('limit'), 50) ?? 50, 1), 200);
    const offset = Math.max(asInt(q.get('offset'), 0) ?? 0, 0);
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const items = await runQuery(
      env,
      `SELECT id, name, category, district, phone, website, instagram, email, rating, review_count, score, channel, channel_explore, stage,
              next_follow_up, demo_token, demo_views, opted_out, audited_at, created_at, updated_at
       FROM hunter_businesses ${whereSql} ORDER BY ${order} LIMIT ${limit} OFFSET ${offset}`,
      values,
    );
    const total = await runQuery(env, `SELECT COUNT(*)::int AS n FROM hunter_businesses ${whereSql}`, values);
    return { items, total: Number(total[0]?.n ?? 0) };
  },

  async get(env: EnvSource, q: URLSearchParams) {
    const id = asInt(q.get('id'));
    if (!id) throw new Error('id zorunlu');
    const business = await getBusiness(env, id);
    const outreach = await runQuery(env, 'SELECT * FROM hunter_outreach WHERE business_id = $1 ORDER BY created_at DESC LIMIT 50', [id]);
    const activity = await runQuery(env, 'SELECT * FROM hunter_activity WHERE business_id = $1 ORDER BY created_at DESC LIMIT 50', [id]);
    const settings = await getHunterSettings(env);
    const base = publicBase(settings);
    return {
      business,
      outreach,
      activity,
      demoUrl: business.demo_token ? `${base}/d/${business.demo_token}` : null,
      optOutUrl: business.optout_token ? `${base}/ret/${business.optout_token}` : null,
      suppressed: await isSuppressed(env, business),
    };
  },

  async update(env: EnvSource, body: Row) {
    const id = asInt(body.id);
    if (!id) throw new Error('id zorunlu');
    const fields: Record<string, unknown> = {};
    let previousStage: string | null = null;
    if (body.stage !== undefined) {
      if (!STAGES.includes(body.stage)) throw new Error('Geçersiz aşama');
      fields.stage = body.stage;
      previousStage = (await getBusiness(env, id)).stage;
    }
    if (body.notes !== undefined) fields.notes = String(body.notes).slice(0, 10000);
    if (body.nextFollowUp !== undefined) fields.next_follow_up = body.nextFollowUp ? String(body.nextFollowUp).slice(0, 10) : null;
    if (body.instagram !== undefined) fields.instagram = cleanHandle(body.instagram);
    if (body.email !== undefined) fields.email = str(body.email, 160)?.toLowerCase() ?? null;
    if (body.website !== undefined) fields.website = websiteUrl(body.website);
    if (body.phone !== undefined) fields.phone = str(body.phone, 40);
    if (body.packageId !== undefined) fields.package_id = str(body.packageId, 40);
    if (body.setupFee !== undefined) fields.setup_fee = asInt(body.setupFee);
    if (body.monthlyFee !== undefined) fields.monthly_fee = asInt(body.monthlyFee);
    if (body.tags !== undefined) fields.tags = JSON.stringify((Array.isArray(body.tags) ? body.tags : []).map((t: unknown) => String(t).slice(0, 30)).slice(0, 10));
    if (body.channel !== undefined) {
      if (!['instagram', 'email', 'yuz_yuze'].includes(body.channel)) throw new Error('Geçersiz kanal');
      fields.channel = body.channel;
      fields.channel_reason = 'Elle seçildi';
      fields.channel_explore = false;
    }
    const keys = Object.keys(fields);
    if (!keys.length) return { ok: true };
    const sets = keys.map((k, i) => `${k} = $${i + 2}${k === 'tags' ? '::jsonb' : ''}`).join(', ');
    await runQuery(env, `UPDATE hunter_businesses SET ${sets}, updated_at = NOW() WHERE id = $1`, [id, ...keys.map((k) => fields[k])]);
    if (['instagram', 'email', 'website'].some((k) => k in fields) && !('channel' in fields)) {
      await rescore(env, id);
    }
    await logActivity(env, id, 'guncellendi', { alanlar: keys });
    const batchId = batchIdFrom(body.batchId);
    const undoable = 'stage' in fields ? await recordStage(env, batchId, 'asama', id, previousStage, String(fields.stage)) : false;
    return { ok: true, undo: undoable ? { batchId, count: 1 } : null };
  },

  async audit(env: EnvSource, body: Row) {
    const settings = await getHunterSettings(env);
    const ids: number[] = (Array.isArray(body.ids) ? body.ids : [body.id]).map((v: unknown) => asInt(v)).filter((v: number | null): v is number => Boolean(v)).slice(0, 8);
    const batchId = batchIdFrom(body.batchId);
    let moved = 0;
    const results: Row[] = [];
    for (const id of ids) {
      const b = await getBusiness(env, id);
      if (b.stage === 'yeni' && (await recordStage(env, batchId, 'inceleme', id, 'yeni', 'incelendi'))) moved += 1;
      if (!b.website) {
        await runQuery(env, `UPDATE hunter_businesses SET audited_at = NOW(), audit = NULL, stage = CASE WHEN stage = 'yeni' THEN 'incelendi' ELSE stage END WHERE id = $1`, [id]);
        await rescore(env, id, settings);
        await logActivity(env, id, 'site_incelendi', { site: false });
        results.push({ id, ok: true, website: false });
        continue;
      }
      await countUsage(env, 'site_inceleme', 1, settings.discovery.dailyAuditLimit);
      const audit = await auditWebsite(b.website);
      const email = b.email ?? pickEmail(audit.emails);
      const instagram = b.instagram ?? cleanHandle(audit.socials.instagram[0]);
      await runQuery(
        env,
        `UPDATE hunter_businesses SET audit = $2::jsonb, audited_at = NOW(), email = $3, instagram = $4,
           contacts = $5::jsonb, stage = CASE WHEN stage = 'yeni' THEN 'incelendi' ELSE stage END, updated_at = NOW() WHERE id = $1`,
        [id, JSON.stringify(audit), email, instagram, JSON.stringify({ emails: audit.emails, phones: audit.phones, socials: audit.socials })],
      );
      await rescore(env, id, settings);
      await logActivity(env, id, 'site_incelendi', { ulasilabilir: audit.reachable, hata: audit.error });
      results.push({ id, ok: true, reachable: audit.reachable });
    }
    return { results, undo: moved ? { batchId, count: moved } : null };
  },

  async instagram(env: EnvSource, body: Row) {
    const id = asInt(body.id);
    if (!id) throw new Error('id zorunlu');
    const b = await getBusiness(env, id);
    let stats: InstagramStats;
    if (body.manual) {
      const handle = cleanHandle(body.manual.username ?? b.instagram);
      if (!handle) throw new Error('Instagram kullanıcı adı girin');
      stats = {
        username: handle,
        name: null,
        followers: asInt(body.manual.followers),
        mediaCount: asInt(body.manual.mediaCount),
        biography: null,
        website: null,
        lastPostAt: body.manual.lastPostAt ? String(body.manual.lastPostAt) : null,
        postsLast30Days: asInt(body.manual.postsLast30Days, 0) ?? 0,
        avgLikes: asInt(body.manual.avgLikes),
        avgComments: null,
        engagementRate: null,
        checkedAt: new Date().toISOString(),
        source: 'manuel',
      };
      if (stats.followers && stats.avgLikes !== null) {
        stats.engagementRate = Math.round(((stats.avgLikes ?? 0) / stats.followers) * 1000) / 10;
      }
    } else {
      if (!b.instagram) throw new Error('Önce Instagram kullanıcı adını girin veya siteyi inceleyin.');
      stats = await fetchInstagramStats(env, b.instagram);
    }
    await runQuery(env, 'UPDATE hunter_businesses SET ig_stats = $2::jsonb, ig_checked_at = NOW(), instagram = $3, updated_at = NOW() WHERE id = $1', [
      id,
      JSON.stringify(stats),
      stats.username,
    ]);
    await rescore(env, id);
    await logActivity(env, id, 'instagram', { kaynak: stats.source });
    return { stats };
  },

  async details(env: EnvSource, body: Row) {
    const id = asInt(body.id);
    if (!id) throw new Error('id zorunlu');
    const b = await getBusiness(env, id);
    if (!isGooglePlaceId(b.place_id)) throw new Error('Bu işletme Google’dan gelmedi; ayrıntı çekilemez.');
    const settings = await getHunterSettings(env);
    await countUsage(env, 'places_ayrinti', 1, settings.discovery.dailyPlacesLimit);
    const { details } = await getPlaceDetails(env, b.place_id);
    await runQuery(env, 'UPDATE hunter_businesses SET details = $2::jsonb, details_fetched_at = NOW(), updated_at = NOW() WHERE id = $1', [id, JSON.stringify(details)]);
    return { details };
  },

  async demo(env: EnvSource, body: Row) {
    const id = asInt(body.id);
    if (!id) throw new Error('id zorunlu');
    let b = await getBusiness(env, id);
    if (isGooglePlaceId(b.place_id) && (!b.details || body.refresh)) {
      try {
        await actions.details(env, { id });
        b = await getBusiness(env, id);
      } catch (err) {
        // Kota dolduysa demo fotoğrafsız ve yorumsuz hazırlanır; ücretli istek yapılmaz.
        if (!(err instanceof QuotaExceededError)) throw err;
      }
    }
    // İşletmenin kendi sitesinden logo, fotoğraf ve marka rengi toplanır (ücretsiz, yalnızca herkese açık sayfa).
    let assets = (b.demo_assets ?? null) as DemoAssets | null;
    if (b.website && (!assets || body.refresh)) {
      try {
        assets = await collectDemoAssets(b.website);
      } catch {
        assets = { fetchedAt: new Date().toISOString(), site: b.website, logo: null, photos: [], themeColor: null, error: 'site okunamadı' };
      }
      await runQuery(env, 'UPDATE hunter_businesses SET demo_assets = $2::jsonb WHERE id = $1', [id, JSON.stringify(assets)]);
    }
    const base = defaultDemoConfig(
      { name: b.name, category: b.category, address: b.address, district: b.district, phone: b.phone, googleMapsUri: b.google_maps_uri, rating: b.rating, reviewCount: b.review_count, instagram: b.instagram, lat: b.lat, lng: b.lng },
      b.types ?? [],
      assets?.themeColor ?? null,
    );
    const incoming = (body.config ?? {}) as Partial<DemoConfig>;
    const current = (b.demo_config ?? base) as DemoConfig;
    const config: DemoConfig = {
      family: (['yeme_icme', 'guzellik', 'saglik', 'hizmet', 'magaza'].includes(String(incoming.family)) ? incoming.family : current.family) as DemoFamily,
      primary: str(incoming.primary, 7) ?? current.primary,
      accent: str(incoming.accent, 7) ?? current.accent,
      headline: str(incoming.headline, 120) ?? current.headline,
      subheadline: str(incoming.subheadline, 300) ?? current.subheadline,
      services: Array.isArray(incoming.services) ? incoming.services.map((s) => String(s).slice(0, 60)).filter(Boolean).slice(0, 8) : current.services,
      cta: (['ara', 'whatsapp', 'yol'].includes(String(incoming.cta)) ? incoming.cta : current.cta) as DemoConfig['cta'],
    };
    const demoToken = b.demo_token ?? token();
    const batchId = batchIdFrom(body.batchId);
    const undoable = ['yeni', 'incelendi'].includes(b.stage) ? await recordStage(env, batchId, 'demo', id, b.stage, 'demo_hazir') : false;
    await runQuery(
      env,
      `UPDATE hunter_businesses SET demo_token = $2, demo_config = $3::jsonb, demo_created_at = COALESCE(demo_created_at, NOW()),
         stage = CASE WHEN stage IN ('yeni','incelendi') THEN 'demo_hazir' ELSE stage END, updated_at = NOW() WHERE id = $1`,
      [id, demoToken, JSON.stringify(config)],
    );
    await logActivity(env, id, 'demo', { yeni: !b.demo_token });
    const settings = await getHunterSettings(env);
    return { token: demoToken, url: `${publicBase(settings)}/d/${demoToken}`, config, undo: undoable ? { batchId, count: 1 } : null };
  },

  async draft(env: EnvSource, body: Row) {
    const id = asInt(body.id);
    if (!id) throw new Error('id zorunlu');
    const b = await getBusiness(env, id);
    if (await isSuppressed(env, b)) {
      throw new Error('Bu işletme iletişim istemedi (ret listesinde). Mesaj hazırlanmaz.');
    }
    const settings = await getHunterSettings(env);
    const channel = (body.channel ?? b.channel ?? 'instagram') as Channel;
    if (!['instagram', 'email', 'yuz_yuze'].includes(channel)) throw new Error('Geçersiz kanal');
    if (channel === 'email' && !b.email) throw new Error('Bu işletmenin e-posta adresi yok.');
    if (channel === 'instagram' && !b.instagram) throw new Error('Bu işletmenin Instagram hesabı yok.');
    const step = Math.min(Math.max(asInt(body.step, 1) ?? 1, 1), 3);
    const base = publicBase(settings);
    if (body.useAi) {
      await countUsage(env, 'ai_taslak', 1, settings.ai.dailyLimit);
    }
    const details = b.details as PlaceDetails | null;
    const best = details?.reviews?.find((r) => r.rating >= 5 && r.text.length > 40)?.text ?? null;
    const draft = await buildDraft(env, {
      channel,
      step,
      settings,
      useAi: Boolean(body.useAi),
      facts: {
        businessName: b.name,
        category: b.category,
        district: b.district,
        rating: b.rating === null ? null : Number(b.rating),
        reviewCount: b.review_count,
        website: b.website,
        audit: b.audit,
        ig: b.ig_stats,
        instagram: b.instagram,
        demoUrl: b.demo_token ? `${base}/d/${b.demo_token}` : null,
        optOutUrl: b.optout_token ? `${base}/ret/${b.optout_token}` : null,
        bestReview: best,
      },
    });
    const warnings = [...draft.warnings];
    if (channel === 'email') {
      const gaps = complianceGaps(settings);
      if (gaps.length) warnings.push(`Ticari e-posta göndermeden önce Ayarlar’da tamamlayın: ${gaps.join(', ')}.`);
    }
    if (!b.demo_token) warnings.push('Demo site henüz yok; önce demo oluşturursanız mesaja link eklenir.');
    const chosenBy = body.channel && body.channel !== b.channel ? 'elle' : b.channel_explore ? 'kesif' : 'kural';
    const rows = await runQuery(
      env,
      `INSERT INTO hunter_outreach (business_id, channel, chosen_by, step, subject, body) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [id, channel, chosenBy, step, draft.subject, draft.body],
    );
    await logActivity(env, id, 'taslak', { kanal: channel, adim: step, ai: draft.aiUsed });
    return { outreach: rows[0], aiUsed: draft.aiUsed, warnings };
  },

  async outreachUpdate(env: EnvSource, body: Row) {
    const id = asInt(body.id);
    if (!id) throw new Error('id zorunlu');
    const rows = await runQuery(env, 'SELECT * FROM hunter_outreach WHERE id = $1', [id]);
    const o = rows[0];
    if (!o) throw new Error('Taslak bulunamadı');
    if (body.subject !== undefined || body.body !== undefined) {
      await runQuery(env, 'UPDATE hunter_outreach SET subject = COALESCE($2, subject), body = COALESCE($3, body) WHERE id = $1', [
        id,
        body.subject === undefined ? null : String(body.subject).slice(0, 200),
        body.body === undefined ? null : String(body.body).slice(0, 5000),
      ]);
    }
    const batchId = batchIdFrom(body.batchId);
    let undoable = false;
    if (body.markSent) {
      const b = await getBusiness(env, Number(o.business_id));
      if (['yeni', 'incelendi', 'demo_hazir'].includes(b.stage) && !(await isSuppressed(env, b))) {
        undoable = await recordStage(env, batchId, 'gonderildi', Number(o.business_id), b.stage, 'iletildi');
      }
      if (await isSuppressed(env, b)) throw new Error('İşletme ret listesinde; gönderildi olarak işaretlenemez.');
      const settings = await getHunterSettings(env);
      const followDays = settings.outreach.followUpDays[o.step - 1];
      await runQuery(env, `UPDATE hunter_outreach SET status = 'gonderildi', sent_at = NOW(), sent_by = $2 WHERE id = $1`, [id, str(body.sentBy, 60)]);
      await runQuery(
        env,
        `UPDATE hunter_businesses SET stage = CASE WHEN stage IN ('yeni','incelendi','demo_hazir') THEN 'iletildi' ELSE stage END,
           next_follow_up = ${followDays ? `((NOW() AT TIME ZONE 'Europe/Istanbul')::date + ${Number(followDays)})` : 'NULL'}, updated_at = NOW() WHERE id = $1`,
        [o.business_id],
      );
      await logActivity(env, Number(o.business_id), 'gonderildi', { kanal: o.channel, adim: o.step });
    }
    if (body.outcome !== undefined) {
      if (!OUTCOMES.includes(body.outcome)) throw new Error('Geçersiz sonuç');
      await runQuery(env, 'UPDATE hunter_outreach SET outcome = $2, outcome_at = NOW() WHERE id = $1', [id, body.outcome]);
      const stageFor: Record<string, string | null> = { yanit: 'yanit', olumsuz: 'kaybedildi', gorusme: 'gorusme', kazanildi: 'kazanildi', ret: 'ret', yanit_yok: null };
      const stage = stageFor[body.outcome];
      if (stage) {
        if (body.outcome !== 'ret') {
          const before = await getBusiness(env, Number(o.business_id));
          undoable = (await recordStage(env, batchId, 'sonuc', Number(o.business_id), before.stage, stage)) || undoable;
        }
        await runQuery(env, `UPDATE hunter_businesses SET stage = $2, next_follow_up = CASE WHEN $2 IN ('kaybedildi','ret','kazanildi') THEN NULL ELSE next_follow_up END, updated_at = NOW() WHERE id = $1`, [o.business_id, stage]);
      }
      if (body.outcome === 'ret') {
        await actions.suppress(env, { businessId: o.business_id, reason: 'mesaja ret yanıtı' });
      }
      await logActivity(env, Number(o.business_id), 'sonuc', { sonuc: body.outcome });
    }
    if (body.delete && o.status === 'taslak') {
      await runQuery(env, 'DELETE FROM hunter_outreach WHERE id = $1', [id]);
    }
    return { ok: true, undo: undoable ? { batchId, count: 1 } : null };
  },

  /** Bir işlemle değişen aşamaları geri alır. İşletme o arada başka bir aşamaya geçtiyse dokunulmaz. */
  async undo(env: EnvSource, body: Row) {
    const batchId = typeof body.batchId === 'string' && /^[A-Za-z0-9_-]{8,40}$/.test(body.batchId) ? body.batchId : null;
    if (!batchId) throw new Error('Geri alınacak işlem bulunamadı');
    const rows = await runQuery(env, 'SELECT * FROM hunter_stage_changes WHERE batch_id = $1 AND undone_at IS NULL ORDER BY id DESC', [batchId]);
    if (!rows.length) throw new Error('Bu işlem zaten geri alınmış ya da bulunamadı');
    let restored = 0;
    let skipped = 0;
    for (const r of rows) {
      const updated = await runQuery(
        env,
        'UPDATE hunter_businesses SET stage = $2, updated_at = NOW() WHERE id = $1 AND stage = $3 AND opted_out = false RETURNING id',
        [r.business_id, r.from_stage, r.to_stage],
      );
      if (updated.length) {
        restored += 1;
        await logActivity(env, Number(r.business_id), 'geri_alindi', { islem: r.action, eski: r.from_stage, yeni: r.to_stage });
      } else {
        skipped += 1;
      }
    }
    await runQuery(env, 'UPDATE hunter_stage_changes SET undone_at = NOW() WHERE batch_id = $1 AND undone_at IS NULL', [batchId]);
    return { restored, skipped };
  },

  /** Son 7 günün geri alınabilir işlemleri (en yeniler önce). */
  async recentChanges(env: EnvSource) {
    const rows = await runQuery(
      env,
      `SELECT c.batch_id, MIN(c.action) AS action, COUNT(*)::int AS count, MIN(c.created_at) AS created_at, MAX(c.undone_at) AS undone_at,
              (ARRAY_AGG(b.name ORDER BY c.id))[1:3] AS names
         FROM hunter_stage_changes c JOIN hunter_businesses b ON b.id = c.business_id
        WHERE c.created_at > NOW() - interval '7 days'
        GROUP BY c.batch_id ORDER BY MIN(c.created_at) DESC LIMIT 15`,
    );
    return { items: rows.map((r) => ({ ...r, label: UNDO_LABELS[r.action] ?? r.action })) };
  },

  /**
   * Bu özellikten önce yanlışlıkla incelemeye alınmış olabilecek işletmeler: aşaması "İncelendi", incelenme zamanı var,
   * demosu ve mesajı yok, aşaması elle değiştirilmemiş. İnceleme otomatik olarak yalnızca "Yeni"den geçirdiği için
   * bunların önceki aşaması "Yeni"dir.
   */
  async auditRecoveryCandidates(env: EnvSource) {
    const rows = await runQuery(
      env,
      `SELECT b.id, b.name, b.category, b.district, b.website, b.audited_at
         FROM hunter_businesses b
        WHERE b.stage = 'incelendi' AND b.audited_at IS NOT NULL AND b.demo_token IS NULL AND b.opted_out = false
          AND NOT EXISTS (SELECT 1 FROM hunter_outreach o WHERE o.business_id = b.id)
          AND NOT EXISTS (SELECT 1 FROM hunter_stage_changes c WHERE c.business_id = b.id)
          AND NOT EXISTS (SELECT 1 FROM hunter_activity a WHERE a.business_id = b.id AND a.kind = 'guncellendi' AND a.detail -> 'alanlar' @> '["stage"]'::jsonb)
        ORDER BY b.audited_at DESC LIMIT 300`,
    );
    return { items: rows };
  },

  /** Seçilen işletmeleri "İncelendi"den "Yeni"ye döndürür. İnceleme bulguları silinmez; bu işlem de geri alınabilir. */
  async restoreToNew(env: EnvSource, body: Row) {
    const ids: number[] = (Array.isArray(body.ids) ? body.ids : []).map((v: unknown) => asInt(v)).filter((v: number | null): v is number => Boolean(v)).slice(0, 300);
    if (!ids.length) throw new Error('İşletme seçin');
    const batchId = batchIdFrom(body.batchId);
    let restored = 0;
    for (const id of ids) {
      const updated = await runQuery(env, `UPDATE hunter_businesses SET stage = 'yeni', updated_at = NOW() WHERE id = $1 AND stage = 'incelendi' RETURNING id`, [id]);
      if (!updated.length) continue;
      await recordStage(env, batchId, 'yeniye_don', id, 'incelendi', 'yeni');
      await logActivity(env, id, 'yeniye_donduruldu', null);
      restored += 1;
    }
    return { restored, undo: restored ? { batchId, count: restored } : null };
  },

  async suppress(env: EnvSource, body: Row) {
    const businessId = asInt(body.businessId);
    let b: Row | null = null;
    if (businessId) b = await getBusiness(env, businessId);
    await runQuery(env, 'INSERT INTO hunter_suppression (business_id, email, instagram, phone, place_id, reason) VALUES ($1,$2,$3,$4,$5,$6)', [
      businessId,
      str(body.email, 160) ?? b?.email ?? null,
      cleanHandle(body.instagram) ?? b?.instagram ?? null,
      str(body.phone, 40) ?? b?.phone ?? null,
      b?.place_id ?? null,
      str(body.reason, 200) ?? 'ret',
    ]);
    if (businessId) {
      await runQuery(env, `UPDATE hunter_businesses SET opted_out = true, opted_out_at = NOW(), stage = 'ret', next_follow_up = NULL, updated_at = NOW() WHERE id = $1`, [businessId]);
      await runQuery(env, `DELETE FROM hunter_outreach WHERE business_id = $1 AND status = 'taslak'`, [businessId]);
      await rescore(env, businessId);
      await logActivity(env, businessId, 'ret', { neden: str(body.reason, 200) });
    }
    return { ok: true };
  },

  async suppressionList(env: EnvSource) {
    return { items: await runQuery(env, 'SELECT s.*, b.name FROM hunter_suppression s LEFT JOIN hunter_businesses b ON b.id = s.business_id ORDER BY s.created_at DESC LIMIT 500') };
  },

  async remove(env: EnvSource, body: Row) {
    const id = asInt(body.id);
    if (!id) throw new Error('id zorunlu');
    await runQuery(env, 'DELETE FROM hunter_businesses WHERE id = $1', [id]);
    return { ok: true };
  },

  async dashboard(env: EnvSource) {
    const settings = await getHunterSettings(env);
    const today = `(NOW() AT TIME ZONE 'Europe/Istanbul')::date`;
    const [stages, sentToday, sentWeek, follow, demos, channelStats, totals, recent, revenue] = await Promise.all([
      runQuery(env, 'SELECT stage, COUNT(*)::int AS n FROM hunter_businesses GROUP BY stage'),
      runQuery(env, `SELECT channel, COUNT(*)::int AS n FROM hunter_outreach WHERE status = 'gonderildi' AND (sent_at AT TIME ZONE 'Europe/Istanbul')::date = ${today} GROUP BY channel`),
      runQuery(env, `SELECT (sent_at AT TIME ZONE 'Europe/Istanbul')::date AS day, COUNT(*)::int AS n FROM hunter_outreach WHERE status = 'gonderildi' AND sent_at > NOW() - interval '14 days' GROUP BY 1 ORDER BY 1`),
      runQuery(env, `SELECT id, name, stage, next_follow_up FROM hunter_businesses WHERE next_follow_up <= ${today} AND stage NOT IN ('kazanildi','kaybedildi','ret') ORDER BY next_follow_up LIMIT 30`),
      runQuery(env, `SELECT id, name, demo_views, demo_last_viewed_at FROM hunter_businesses WHERE demo_last_viewed_at > NOW() - interval '7 days' ORDER BY demo_last_viewed_at DESC LIMIT 20`),
      runQuery(
        env,
        `SELECT channel, chosen_by,
                COUNT(*)::int AS gonderilen,
                COUNT(*) FILTER (WHERE outcome IN ('yanit','olumsuz','gorusme','kazanildi','ret'))::int AS yanit,
                COUNT(*) FILTER (WHERE outcome IN ('gorusme','kazanildi'))::int AS gorusme,
                COUNT(*) FILTER (WHERE outcome = 'kazanildi')::int AS kazanilan
         FROM hunter_outreach WHERE status = 'gonderildi' AND step = 1 GROUP BY channel, chosen_by ORDER BY channel, chosen_by`,
      ),
      runQuery(env, `SELECT COUNT(*)::int AS isletme, COUNT(*) FILTER (WHERE website IS NULL)::int AS sitesiz, COUNT(*) FILTER (WHERE demo_token IS NOT NULL)::int AS demolu FROM hunter_businesses`),
      runQuery(env, `SELECT a.kind, a.detail, a.created_at, b.name, b.id AS business_id FROM hunter_activity a LEFT JOIN hunter_businesses b ON b.id = a.business_id ORDER BY a.created_at DESC LIMIT 25`),
      runQuery(env, `SELECT COALESCE(SUM(setup_fee),0)::int AS kurulum, COALESCE(SUM(monthly_fee),0)::int AS aylik, COUNT(*)::int AS musteri FROM hunter_businesses WHERE stage = 'kazanildi'`),
    ]);
    return {
      dailyTarget: settings.outreach.dailyTarget,
      stages: Object.fromEntries(stages.map((s) => [s.stage, Number(s.n)])),
      sentToday: Object.fromEntries(sentToday.map((s) => [s.channel, Number(s.n)])),
      sentDaily: sentWeek,
      followUps: follow,
      demoViews: demos,
      channelStats,
      totals: totals[0] ?? {},
      revenue: revenue[0] ?? {},
      recent,
      complianceGaps: complianceGaps(settings),
    };
  },

  async searches(env: EnvSource) {
    return { items: await runQuery(env, 'SELECT * FROM hunter_searches ORDER BY created_at DESC LIMIT 50') };
  },

  async exportCsv(env: EnvSource) {
    const rows = await runQuery(env, 'SELECT id, name, category, district, address, phone, website, instagram, email, rating, review_count, score, channel, stage, next_follow_up, setup_fee, monthly_fee, created_at FROM hunter_businesses ORDER BY score DESC NULLS LAST');
    const cols = rows.length ? Object.keys(rows[0]) : ['id'];
    const esc = (v: unknown) => {
      const s = v === null || v === undefined ? '' : v instanceof Date ? v.toISOString() : String(v);
      const safe = /^[=+\-@]/.test(s) ? `'${s}` : s; // CSV formül enjeksiyonunu engelle
      return /[",\n;]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
    };
    return { csv: [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n') };
  },
};

export async function prepare(env: EnvSource) {
  await ensureHunterSchema(env);
}

export async function recordDemoView(env: EnvSource, demoToken: string) {
  await runQuery(env, 'UPDATE hunter_businesses SET demo_views = demo_views + 1, demo_last_viewed_at = NOW() WHERE demo_token = $1', [demoToken]);
}
