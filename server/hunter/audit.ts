// Tek sayfa, kanıtlı web sitesi incelemesi. Her bulgu sayfadan alınmış bir kanıtla gelir.
import { safeFetch } from './safe-fetch.js';

export type AuditCheck = {
  id: string;
  label: string;
  ok: boolean | null; // null = ölçülemedi
  evidence: string;
  weight: number; // fırsat puanına katkı (ok=false ise)
};

export type WebsiteAudit = {
  checkedAt: string;
  url: string;
  finalUrl: string | null;
  reachable: boolean;
  status: number | null;
  elapsedMs: number | null;
  bytes: number | null;
  title: string | null;
  description: string | null;
  platform: string | null;
  copyrightYear: number | null;
  checks: AuditCheck[];
  emails: string[];
  phones: string[];
  socials: { instagram: string[]; facebook: string[]; tiktok: string[]; youtube: string[]; linkedin: string[]; whatsapp: string[] };
  error: string | null;
};

const SOCIAL_PATTERNS: Record<keyof WebsiteAudit['socials'], RegExp> = {
  instagram: /https?:\/\/(?:www\.)?instagram\.com\/([A-Za-z0-9._]{2,30})\/?/gi,
  facebook: /https?:\/\/(?:www\.|m\.)?facebook\.com\/([A-Za-z0-9.\-]{2,80})\/?/gi,
  tiktok: /https?:\/\/(?:www\.)?tiktok\.com\/@([A-Za-z0-9._]{2,30})/gi,
  youtube: /https?:\/\/(?:www\.)?youtube\.com\/(?:@|c\/|channel\/|user\/)([A-Za-z0-9_\-]{2,80})/gi,
  linkedin: /https?:\/\/(?:[a-z]{2}\.)?linkedin\.com\/(?:company|in)\/([A-Za-z0-9_\-]{2,80})/gi,
  whatsapp: /https?:\/\/(?:wa\.me|api\.whatsapp\.com\/send\?phone=)\/?(\+?\d{8,15})/gi,
};

const IG_RESERVED = new Set(['p', 'reel', 'reels', 'explore', 'stories', 'accounts', 'tv', 'sharer', 'share']);

function uniq(values: string[]) {
  return [...new Set(values.map((v) => v.trim()).filter(Boolean))];
}

function firstMatch(re: RegExp, text: string) {
  const match = re.exec(text);
  return match?.[1]?.replace(/\s+/g, ' ').trim() ?? null;
}

function decodeEntities(value: string) {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ');
}

function detectPlatform(html: string, headers: Record<string, string>) {
  const h = html.toLowerCase();
  if (h.includes('wix.com') || h.includes('wixstatic')) return 'Wix';
  if (h.includes('wp-content') || h.includes('wp-includes')) return 'WordPress';
  if (h.includes('cdn.shopify') || h.includes('shopify.theme')) return 'Shopify';
  if (h.includes('ticimax')) return 'Ticimax';
  if (h.includes('ideasoft')) return 'IdeaSoft';
  if (h.includes('squarespace')) return 'Squarespace';
  if (h.includes('tsoft') || h.includes('t-soft')) return 'T-Soft';
  if (h.includes('webflow')) return 'Webflow';
  if (h.includes('/_next/')) return 'Next.js';
  if (h.includes('joomla')) return 'Joomla';
  const powered = headers['x-powered-by'];
  return powered ? powered.slice(0, 40) : null;
}

function extractEmails(html: string, siteHost: string) {
  const found = uniq(
    (decodeEntities(html).match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) ?? [])
      .map((e) => e.toLowerCase())
      .filter((e) => !/\.(png|jpe?g|gif|webp|svg|css|js)$/.test(e))
      .filter((e) => !/(sentry|wixpress|example\.|domain\.com|@2x|u003e)/.test(e)),
  );
  const host = siteHost.replace(/^www\./, '');
  // Önce sitenin kendi alan adındaki adresler, sonra diğerleri.
  return found.sort((a, b) => Number(b.endsWith(host)) - Number(a.endsWith(host))).slice(0, 8);
}

function extractPhones(html: string) {
  return uniq((html.match(/tel:([+\d\s()-]{7,20})/gi) ?? []).map((t) => t.slice(4).replace(/[^\d+]/g, ''))).slice(0, 5);
}

export async function auditWebsite(url: string): Promise<WebsiteAudit> {
  const base: WebsiteAudit = {
    checkedAt: new Date().toISOString(),
    url,
    finalUrl: null,
    reachable: false,
    status: null,
    elapsedMs: null,
    bytes: null,
    title: null,
    description: null,
    platform: null,
    copyrightYear: null,
    checks: [],
    emails: [],
    phones: [],
    socials: { instagram: [], facebook: [], tiktok: [], youtube: [], linkedin: [], whatsapp: [] },
    error: null,
  };

  let response;
  try {
    response = await safeFetch(url);
  } catch (error) {
    base.error = error instanceof Error ? error.message : 'Site açılmadı';
    base.checks.push({ id: 'reachable', label: 'Site açılıyor', ok: false, evidence: base.error, weight: 35 });
    return base;
  }

  const html = response.body;
  const lower = html.toLowerCase();
  const final = new URL(response.finalUrl);
  base.finalUrl = response.finalUrl;
  base.status = response.status;
  base.elapsedMs = response.elapsedMs;
  base.bytes = response.bytes;
  base.reachable = response.status >= 200 && response.status < 400 && html.length > 200;
  base.title = firstMatch(/<title[^>]*>([\s\S]{0,300}?)<\/title>/i, html);
  base.description =
    firstMatch(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']{0,400})["']/i, html) ??
    firstMatch(/<meta[^>]+content=["']([^"']{0,400})["'][^>]+name=["']description["']/i, html);
  base.title = base.title ? decodeEntities(base.title) : null;
  base.description = base.description ? decodeEntities(base.description) : null;
  base.platform = detectPlatform(html, response.headers);

  const years = [...html.matchAll(/(?:©|&copy;|copyright)\s*(?:\d{4}\s*[-–]\s*)?(20\d{2})/gi)].map((m) => Number(m[1]));
  base.copyrightYear = years.length ? Math.max(...years) : null;

  for (const key of Object.keys(SOCIAL_PATTERNS) as (keyof WebsiteAudit['socials'])[]) {
    const re = new RegExp(SOCIAL_PATTERNS[key].source, 'gi');
    const values = [...html.matchAll(re)].map((m) => m[1]);
    base.socials[key] = uniq(key === 'instagram' ? values.map((v) => v.toLowerCase()).filter((v) => !IG_RESERVED.has(v)) : values).slice(0, 3);
  }
  base.emails = extractEmails(html, final.hostname);
  base.phones = extractPhones(html);

  const currentYear = new Date().getFullYear();
  const imgTags = html.match(/<img\b[^>]*>/gi) ?? [];
  const imgsWithAlt = imgTags.filter((tag) => /\balt=["'][^"']+["']/i.test(tag)).length;
  const hasForm = /<form\b/i.test(html);

  const push = (check: AuditCheck) => base.checks.push(check);

  push({
    id: 'reachable',
    label: 'Site açılıyor',
    ok: base.reachable,
    evidence: `HTTP ${response.status}, ${response.elapsedMs} ms`,
    weight: 35,
  });
  if (!base.reachable) {
    return base;
  }
  push({
    id: 'https',
    label: 'Güvenli bağlantı (https)',
    ok: final.protocol === 'https:',
    evidence: final.protocol === 'https:' ? 'https ile açıldı' : `${final.origin} https değil`,
    weight: 10,
  });
  push({
    id: 'speed',
    label: 'İlk yanıt hızlı',
    ok: response.elapsedMs < 2500,
    evidence: `${response.elapsedMs} ms (sunucu + indirme)`,
    weight: 6,
  });
  push({
    id: 'mobile',
    label: 'Mobil uyumlu görünüm',
    ok: /<meta[^>]+name=["']viewport["']/i.test(html),
    evidence: /<meta[^>]+name=["']viewport["']/i.test(html) ? 'viewport etiketi var' : 'viewport etiketi yok, telefonda küçük görünebilir',
    weight: 14,
  });
  push({
    id: 'title',
    label: 'Sayfa başlığı',
    ok: Boolean(base.title && base.title.length >= 10),
    evidence: base.title ? `"${base.title.slice(0, 80)}"` : 'Başlık yok',
    weight: 4,
  });
  push({
    id: 'description',
    label: 'Google açıklaması (meta description)',
    ok: Boolean(base.description && base.description.length >= 50),
    evidence: base.description ? `${base.description.length} karakter` : 'Açıklama yok, Google kendi seçiyor',
    weight: 5,
  });
  push({
    id: 'h1',
    label: 'Ana başlık (H1)',
    ok: /<h1\b/i.test(html),
    evidence: /<h1\b/i.test(html) ? 'H1 var' : 'H1 yok',
    weight: 3,
  });
  push({
    id: 'og',
    label: 'Paylaşım önizlemesi (Open Graph)',
    ok: /property=["']og:(title|image)["']/i.test(html),
    evidence: /property=["']og:image["']/i.test(html) ? 'og:image var' : 'WhatsApp/Instagram paylaşımında görsel çıkmayabilir',
    weight: 3,
  });
  const tracking = {
    ga: /gtag\(|googletagmanager\.com|google-analytics\.com/i.test(html),
    pixel: /fbq\(|connect\.facebook\.net/i.test(html),
    tiktok: /analytics\.tiktok\.com|ttq\./i.test(html),
  };
  push({
    id: 'analytics',
    label: 'Ziyaretçi ölçümü (Google Analytics / Etiket Yöneticisi)',
    ok: tracking.ga,
    evidence: tracking.ga ? 'Google ölçüm kodu var' : 'Google ölçüm kodu bulunamadı',
    weight: 5,
  });
  push({
    id: 'pixel',
    label: 'Reklam pikseli (Meta / TikTok)',
    ok: tracking.pixel || tracking.tiktok,
    evidence: tracking.pixel ? 'Meta pikseli var' : tracking.tiktok ? 'TikTok pikseli var' : 'Reklam pikseli yok, reklam ölçülemez',
    weight: 6,
  });
  const hasWhatsapp = base.socials.whatsapp.length > 0 || lower.includes('wa.me') || lower.includes('whatsapp');
  push({
    id: 'whatsapp',
    label: 'WhatsApp ile hızlı iletişim',
    ok: hasWhatsapp,
    evidence: hasWhatsapp ? 'WhatsApp bağlantısı var' : 'WhatsApp butonu yok',
    weight: 5,
  });
  push({
    id: 'contact',
    label: 'Tıklanınca arayan telefon veya form',
    ok: base.phones.length > 0 || hasForm,
    evidence: base.phones.length ? `tel: bağlantısı var` : hasForm ? 'Form var' : 'Ne tıklanabilir telefon ne form var',
    weight: 5,
  });
  push({
    id: 'social',
    label: 'Sosyal medya bağlantısı',
    ok: base.socials.instagram.length > 0 || base.socials.facebook.length > 0 || base.socials.tiktok.length > 0,
    evidence: base.socials.instagram.length ? `@${base.socials.instagram[0]}` : 'Siteden sosyal hesaba bağlantı yok',
    weight: 3,
  });
  push({
    id: 'fresh',
    label: 'Güncel görünüyor',
    ok: base.copyrightYear === null ? null : base.copyrightYear >= currentYear - 1,
    evidence: base.copyrightYear === null ? 'Telif yılı bulunamadı' : `Altbilgide © ${base.copyrightYear}`,
    weight: 6,
  });
  push({
    id: 'alt',
    label: 'Görsel açıklamaları (alt)',
    ok: imgTags.length === 0 ? null : imgsWithAlt / imgTags.length >= 0.6,
    evidence: imgTags.length ? `${imgsWithAlt}/${imgTags.length} görselde alt metni var` : 'Görsel bulunamadı',
    weight: 2,
  });
  push({
    id: 'size',
    label: 'Sayfa boyutu makul',
    ok: response.bytes < 900_000,
    evidence: `${Math.round(response.bytes / 1024)} KB HTML${response.truncated ? ' (kesildi)' : ''}`,
    weight: 2,
  });
  return base;
}
