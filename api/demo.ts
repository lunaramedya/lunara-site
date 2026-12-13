// Herkese açık demo sayfası: /d/<token> ve fotoğrafları /d/<token>/foto/<n>
// Token tahmin edilemez; sayfa arama motorlarına kapalıdır.
import { runQuery as dbQuery } from '../server/db.js';
import { getHeader, getQuery, sendHtml, type ApiRequest, type ApiResponse } from '../server/http.js';
import { defaultDemoConfig, renderDemoHtml, type DemoConfig } from '../server/hunter/demo.js';
import { imageSize, isSafeSvg, type DemoAssets } from '../server/hunter/assets.js';
import { fetchPlacePhoto, type PlaceDetails } from '../server/hunter/places.js';
import { safeFetchBuffer } from '../server/hunter/safe-fetch.js';
import { QuotaExceededError } from '../server/hunter/quota.js';
import { ensureHunterSchema } from '../server/hunter/schema.js';
import { recordDemoView } from '../server/hunter/service.js';
import { demoAssetsFor } from '../server/hunter/media.js';
import { getHunterSettings } from '../server/hunter/settings.js';

const runQuery = (env: Record<string, string | undefined>, sql: string, values: unknown[] = []) => dbQuery(env, sql, values) as Promise<Record<string, any>[]>;

function notFound(res: ApiResponse) {
  sendHtml(
    res,
    404,
    `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bulunamadı</title><body style="font-family:system-ui;padding:40px;text-align:center"><h1>Bu önizleme bulunamadı</h1><p>Bağlantının süresi dolmuş ya da kaldırılmış olabilir.</p><p><a href="/">Lunara Medya</a></p></body>`,
  );
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.status(405).end();
    return;
  }
  const q = getQuery(req);
  const token = q.get('t') ?? '';
  if (!/^[A-Za-z0-9_-]{16,40}$/.test(token)) {
    notFound(res);
    return;
  }
  try {
    await ensureHunterSchema(process.env);
    const rows = await runQuery(process.env, 'SELECT * FROM hunter_businesses WHERE demo_token = $1 AND opted_out = false LIMIT 1', [token]);
    const b = rows[0];
    if (!b) {
      notFound(res);
      return;
    }
    const details = (b.details ?? null) as PlaceDetails | null;

    const assets = (await demoAssetsFor(process.env, runQuery, b)) as DemoAssets | null;
    const asset = q.get('asset');
    if (asset !== null) {
      // İşletmenin kendi sitesindeki logo/fotoğraf, adresi gizli kalacak ve güvenli kontrol edilecek şekilde aktarılır.
      const img = asset === 'logo' ? assets?.logo : assets?.photos?.[Number(asset)];
      if (!img || (asset !== 'logo' && !Number.isInteger(Number(asset)))) {
        res.status(404).end();
        return;
      }
      if (img.url.startsWith('media:')) {
        // Panelden yüklenen ya da Instagram API'sinden indirilen görsel veritabanından verilir.
        const mediaId = Number(img.url.slice(6));
        const m = Number.isInteger(mediaId)
          ? await runQuery(process.env, `SELECT mime, encode(bytes, 'base64') AS b64 FROM hunter_media WHERE id = $1 AND business_id = $2`, [mediaId, b.id])
          : [];
        const allowed = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
        if (!m[0] || !allowed.includes(String(m[0].mime))) {
          res.status(404).end();
          return;
        }
        res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800');
        res.setHeader('X-Robots-Tag', 'noindex');
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Content-Type', String(m[0].mime));
        res.status(200).send(Buffer.from(String(m[0].b64), 'base64'));
        return;
      }
      let got;
      try {
        got = await safeFetchBuffer(img.url);
      } catch {
        res.status(404).end();
        return;
      }
      if (got.status !== 200 || got.truncated) {
        res.status(404).end();
        return;
      }
      const head = got.buffer.subarray(0, 512).toString('utf8').trimStart().toLowerCase();
      const looksSvg = head.startsWith('<svg') || (head.startsWith('<?xml') && head.includes('<svg'));
      res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=604800');
      res.setHeader('X-Robots-Tag', 'noindex');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      if (looksSvg) {
        const text = got.buffer.toString('utf8');
        if (!isSafeSvg(text)) {
          res.status(404).end();
          return;
        }
        res.setHeader('Content-Type', 'image/svg+xml');
        res.setHeader('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; sandbox");
        res.status(200).send(Buffer.from(text, 'utf8'));
        return;
      }
      const size = imageSize(got.buffer);
      const types: Record<string, string> = { png: 'image/png', jpeg: 'image/jpeg', gif: 'image/gif', webp: 'image/webp' };
      const type = size ? types[size.type] ?? (size.type.startsWith('image/') ? size.type : null) : null;
      if (!type || type === 'image/svg+xml') {
        res.status(404).end();
        return;
      }
      res.setHeader('Content-Type', type);
      res.status(200).send(got.buffer);
      return;
    }

    const photo = q.get('photo');
    if (photo !== null) {
      const index = Number(photo);
      const ref = details?.photos?.[index];
      if (!Number.isInteger(index) || !ref) {
        res.status(404).end();
        return;
      }
      // Genişlik sabit basamaklara yuvarlanır; böylece her farklı "w" değeri yeni bir ücretli Google isteği doğurmaz.
      const requested = Number(q.get('w') ?? 1200);
      const width = [400, 800, 1200, 1600].find((step) => step >= (Number.isFinite(requested) ? requested : 1200)) ?? 1600;
      let photoData: { type: string; buffer: Buffer };
      try {
        photoData = await fetchPlacePhoto(process.env, ref.name, width);
      } catch (err) {
        if (!(err instanceof QuotaExceededError)) throw err;
        // Aylık ücretsiz fotoğraf kotası doldu: Google'a gidilmez, yerine sade bir görsel döner.
        res.setHeader('Content-Type', 'image/svg+xml');
        res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=3600');
        res.setHeader('X-Robots-Tag', 'noindex');
        res.status(200).send(
          '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" viewBox="0 0 1200 800"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b1020"/><stop offset="1" stop-color="#1c2a4a"/></linearGradient></defs><rect width="1200" height="800" fill="url(#g)"/></svg>',
        );
        return;
      }
      const { type, buffer } = photoData;
      res.setHeader('Content-Type', type);
      res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=86400');
      res.setHeader('X-Robots-Tag', 'noindex');
      res.status(200).send(buffer);
      return;
    }

    const settings = await getHunterSettings(process.env);
    const business = {
      name: b.name,
      category: b.category,
      address: b.address,
      district: b.district,
      phone: b.phone,
      googleMapsUri: b.google_maps_uri,
      rating: b.rating === null ? null : Number(b.rating),
      reviewCount: b.review_count,
      instagram: b.instagram,
      lat: b.lat,
      lng: b.lng,
      source: b.source,
    };
    const config = (b.demo_config ?? defaultDemoConfig(business, b.types ?? [], assets?.themeColor ?? null)) as DemoConfig;
    const html = renderDemoHtml({
      business,
      details,
      config,
      token,
      agency: { brandName: settings.agency.brandName, website: settings.agency.website, phone: settings.agency.phone, email: settings.agency.email },
      assets,
      types: b.types ?? [],
    });
    if (q.get('onizleme') !== '1') {
      await recordDemoView(process.env, token, String(getHeader(req, 'user-agent') ?? '')).catch(() => undefined);
    }
    sendHtml(res, 200, html, {
      'Cache-Control': 'private, no-store',
      'Content-Security-Policy':
        "default-src 'none'; img-src 'self' data: https://images.unsplash.com; font-src 'self'; style-src 'unsafe-inline'; frame-src https://maps.google.com https://www.google.com; base-uri 'none'; form-action 'none'",
    });
  } catch {
    sendHtml(res, 500, '<!doctype html><meta charset="utf-8"><p style="font-family:system-ui;padding:40px">Önizleme şu an açılamadı. Lütfen biraz sonra tekrar deneyin.</p>');
  }
}
