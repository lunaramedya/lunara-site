// Demo görselleri: işletmenin sitesinden bulunanlar (demo_assets) ile panelden yüklenen ya da
// Instagram'ın resmi API'sinden indirilenleri (hunter_media) tek listede birleştirir.
// Öncelik: yüklenen > site > Instagram (logo); yüklenen > Instagram > site (fotoğraf).
import type { DemoAssets, DemoImage } from './assets.js';

type EnvSource = Record<string, string | undefined>;
type Row = Record<string, any>;
type Query = (env: EnvSource, sql: string, params?: unknown[]) => Promise<Row[]>;

export async function mediaRows(env: EnvSource, query: Query, businessId: number) {
  try {
    return await query(
      env,
      `SELECT id, kind, source, mime, w, h, link, position, created_at FROM hunter_media WHERE business_id = $1 ORDER BY position ASC, id ASC LIMIT 40`,
      [businessId],
    );
  } catch {
    return [];
  }
}

const asImage = (r: Row): DemoImage => ({ url: `media:${r.id}`, w: Number(r.w) || 0, h: Number(r.h) || 0, type: String(r.mime), source: r.source, link: r.link ?? null });

export function combineAssets(site: DemoAssets | null, rows: Row[]): DemoAssets | null {
  if (!rows.length) return site;
  const base: DemoAssets = site ?? { fetchedAt: new Date().toISOString(), site: null, logo: null, photos: [], themeColor: null, error: null };
  const up = (kind: string, source: string) => rows.filter((r) => r.kind === kind && r.source === source).map(asImage);
  const sitePhotos = (base.photos ?? []).map((p) => ({ ...p, source: p.source ?? ('site' as const) }));
  const siteLogo = base.logo ? { ...base.logo, source: base.logo.source ?? ('site' as const) } : null;
  const logo = up('logo', 'yukleme')[0] ?? siteLogo ?? up('logo', 'instagram')[0] ?? null;
  const photos = [...up('photo', 'yukleme'), ...up('photo', 'instagram'), ...sitePhotos].slice(0, 14);
  return { ...base, logo, photos };
}

export async function demoAssetsFor(env: EnvSource, query: Query, b: Row) {
  const rows = await mediaRows(env, query, Number(b.id));
  return combineAssets((b.demo_assets ?? null) as DemoAssets | null, rows);
}
