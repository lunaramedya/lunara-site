// Instagram Graph API "Business Discovery": kendi Lunara Medya işletme hesabınızla başka
// işletme/üretici hesaplarının herkese açık sayılarını resmi yoldan okur. Kazıma yok.
// Gereken: META_IG_USER_ID (Lunara'nın IG işletme hesabı id'si) ve META_ACCESS_TOKEN.

type EnvSource = Record<string, string | undefined>;

export type InstagramStats = {
  username: string;
  name: string | null;
  followers: number | null;
  mediaCount: number | null;
  biography: string | null;
  website: string | null;
  lastPostAt: string | null;
  postsLast30Days: number;
  avgLikes: number | null;
  avgComments: number | null;
  engagementRate: number | null; // yüzde
  checkedAt: string;
  source: 'business_discovery' | 'manuel';
};

export function isInstagramConfigured(env: EnvSource) {
  return Boolean(env.META_IG_USER_ID?.trim() && env.META_ACCESS_TOKEN?.trim());
}

export function cleanHandle(value: string | null | undefined) {
  if (!value) return null;
  const handle = value.trim().replace(/^@/, '').replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').split(/[/?#]/)[0].toLowerCase();
  return /^[a-z0-9._]{2,30}$/.test(handle) ? handle : null;
}

export async function fetchInstagramStats(env: EnvSource, handleInput: string): Promise<InstagramStats> {
  const handle = cleanHandle(handleInput);
  if (!handle) {
    throw new Error('Geçersiz Instagram kullanıcı adı');
  }
  if (!isInstagramConfigured(env)) {
    throw new Error('Instagram bağlantısı yapılandırılmamış (META_IG_USER_ID, META_ACCESS_TOKEN).');
  }
  const version = env.META_GRAPH_VERSION?.trim() || 'v21.0';
  const fields = `business_discovery.username(${handle}){username,name,biography,website,followers_count,media_count,media.limit(20){timestamp,like_count,comments_count}}`;
  const url = `https://graph.facebook.com/${version}/${encodeURIComponent(env.META_IG_USER_ID!.trim())}?fields=${encodeURIComponent(fields)}`;
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${env.META_ACCESS_TOKEN!.trim()}` },
    signal: AbortSignal.timeout(12000),
  });
  const data = (await response.json().catch(() => null)) as any;
  if (!response.ok || !data?.business_discovery) {
    const message = data?.error?.message ?? 'Hesap bulunamadı. Kişisel hesaplar bu yolla okunamaz.';
    throw new Error(String(message).slice(0, 240));
  }
  const bd = data.business_discovery;
  const media: { timestamp: string; like_count?: number; comments_count?: number }[] = bd.media?.data ?? [];
  const now = Date.now();
  const last30 = media.filter((m) => now - Date.parse(m.timestamp) < 30 * 864e5).length;
  const likes = media.map((m) => m.like_count).filter((n): n is number => typeof n === 'number');
  const comments = media.map((m) => m.comments_count).filter((n): n is number => typeof n === 'number');
  const avg = (list: number[]) => (list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : null);
  const avgLikes = avg(likes);
  const avgComments = avg(comments);
  const followers = typeof bd.followers_count === 'number' ? bd.followers_count : null;
  return {
    username: bd.username ?? handle,
    name: bd.name ?? null,
    followers,
    mediaCount: typeof bd.media_count === 'number' ? bd.media_count : null,
    biography: bd.biography ?? null,
    website: bd.website ?? null,
    lastPostAt: media[0]?.timestamp ?? null,
    postsLast30Days: last30,
    avgLikes,
    avgComments,
    engagementRate:
      followers && avgLikes !== null ? Math.round((((avgLikes ?? 0) + (avgComments ?? 0)) / followers) * 1000) / 10 : null,
    checkedAt: new Date().toISOString(),
    source: 'business_discovery',
  };
}
