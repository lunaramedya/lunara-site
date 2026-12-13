// Admin paneli için küçük istemci. Oturum, tarayıcının sayfa betiklerinin okuyamadığı bir çerezde
// (HttpOnly) tutulur; sunucu her istekte doğrular.
const OLD_KEY = 'lunara_admin_token';

export class AuthError extends Error {}

// Eski sürümün tarayıcıda bıraktığı belirteci temizle.
try {
  window.localStorage.removeItem(OLD_KEY);
} catch {
  /* gizli sekme */
}

export async function login(password: string) {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.ok) throw new Error(data.message ?? 'Giriş başarısız.');
  return data as { expiresAt: string };
}

export async function logout() {
  await fetch('/api/admin/login', { method: 'DELETE', credentials: 'same-origin' }).catch(() => undefined);
}

async function call<T>(method: 'GET' | 'POST', action: string, payload?: Record<string, unknown>): Promise<T> {
  let url = `/api/admin/hunter?action=${encodeURIComponent(action)}`;
  if (method === 'GET' && payload) {
    for (const [k, v] of Object.entries(payload)) {
      if (v !== undefined && v !== null && v !== '') url += `&${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`;
    }
  }
  const res = await fetch(url, {
    method,
    credentials: 'same-origin',
    headers: method === 'POST' ? { 'Content-Type': 'application/json' } : {},
    body: method === 'POST' ? JSON.stringify(payload ?? {}) : undefined,
  });
  const data = await res.json().catch(() => ({ ok: false, message: 'Sunucudan yanıt okunamadı.' }));
  if (res.status === 401) {
    throw new AuthError(data.message ?? 'Oturum süresi doldu');
  }
  if (!res.ok || !data.ok) throw new Error(data.message ?? 'İşlem başarısız.');
  return data as T;
}

/** Güvenli bağlantı: yalnızca http(s) adreslerini bağlantı yapar, diğerlerinde undefined döner. */
export function safeHref(value: string | null | undefined) {
  if (!value) return undefined;
  try {
    const url = new URL(value.trim());
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

export const api = {
  get: <T,>(action: string, params?: Record<string, unknown>) => call<T>('GET', action, params),
  post: <T,>(action: string, body?: Record<string, unknown>) => call<T>('POST', action, body),
};

export type Business = {
  id: number;
  place_id: string | null;
  name: string;
  category: string | null;
  types: string[] | null;
  address: string | null;
  district: string | null;
  phone: string | null;
  website: string | null;
  instagram: string | null;
  email: string | null;
  rating: string | number | null;
  review_count: number | null;
  google_maps_uri: string | null;
  business_status: string | null;
  score: number | null;
  score_reasons: Array<{ label: string; points: number; kind: 'firsat' | 'guc' | 'eksi' | 'bilgi' }> | null;
  channel: 'instagram' | 'email' | 'yuz_yuze' | null;
  channel_reason: string | null;
  channel_explore: boolean | null;
  stage: string;
  notes: string | null;
  next_follow_up: string | null;
  audit: Audit | null;
  audited_at: string | null;
  ig_stats: IgStats | null;
  contacts: { emails?: string[]; phones?: string[]; socials?: Record<string, string[]> } | null;
  details: { photos?: unknown[]; reviews?: Array<{ author: string; rating: number; text: string }>; summary?: string | null; hours?: string[] } | null;
  demo_token: string | null;
  demo_config: DemoConfig | null;
  deep_search?: DeepResult | null;
  deep_searched_at?: string | null;
  demo_views: number | null;
  demo_last_viewed_at: string | null;
  opted_out: boolean;
  merged_into?: number | null;
  package_id: string | null;
  setup_fee: number | null;
  monthly_fee: number | null;
  created_at: string;
};

export type Audit = {
  checkedAt: string;
  url: string;
  finalUrl: string | null;
  reachable: boolean;
  status: number | null;
  elapsedMs: number | null;
  title: string | null;
  description: string | null;
  platform: string | null;
  copyrightYear: number | null;
  error: string | null;
  checks: Array<{ id: string; label: string; ok: boolean | null; weight: number; evidence: string }>;
};

export type IgStats = {
  username: string;
  followers: number | null;
  mediaCount: number | null;
  postsLast30Days: number;
  avgLikes: number | null;
  engagementRate: number | null;
  lastPostAt: string | null;
  source: string;
  checkedAt: string;
};

export type DeepResult = {
  checkedAt: string;
  findings: { field: string; value: string; source: string; verified: boolean; note?: string }[];
  instagramGuesses: string[];
  websiteGuesses: { host: string; status: string }[];
  media: { logo: number; photos: number; videos: number; source: string | null };
  instagramApi: boolean;
  log: string[];
};

export type DemoConfig = {
  style?: 'editoryal' | 'cesur' | 'zarif' | 'klasik';
  family: 'yeme_icme' | 'guzellik' | 'saglik' | 'hizmet' | 'magaza';
  primary: string;
  accent: string;
  headline: string;
  subheadline: string;
  services: string[];
  cta: 'ara' | 'whatsapp' | 'yol';
};

export type Outreach = {
  id: number;
  business_id: number;
  channel: 'instagram' | 'email' | 'yuz_yuze';
  chosen_by: string;
  step: number;
  subject: string | null;
  body: string;
  status: 'taslak' | 'gonderildi';
  sent_at: string | null;
  outcome: string | null;
  created_at: string;
};

export const STAGE_LABELS: Record<string, string> = {
  yeni: 'Yeni',
  incelendi: 'İncelendi',
  demo_hazir: 'Demo hazır',
  iletildi: 'Mesaj atıldı',
  yanit: 'Yanıt geldi',
  gorusme: 'Görüşme',
  teklif: 'Teklif verildi',
  kazanildi: 'Kazanıldı',
  kaybedildi: 'Kaybedildi',
  ret: 'İstemiyor',
};

export const CHANNEL_LABELS: Record<string, string> = {
  instagram: 'Instagram DM',
  email: 'E-posta',
  yuz_yuze: 'Yüz yüze',
};

export const OUTCOME_LABELS: Record<string, string> = {
  yanit_yok: 'Yanıt yok',
  yanit: 'Yanıt geldi',
  olumsuz: 'Olumsuz',
  gorusme: 'Görüşme ayarlandı',
  kazanildi: 'Kazanıldı',
  ret: 'Bir daha yazmayın dedi',
};

export const tl = (n: number | null | undefined) =>
  n === null || n === undefined ? '-' : `${new Intl.NumberFormat('tr-TR').format(n)} TL`;

export const dateTr = (value: string | null | undefined, withTime = false) => {
  if (!value) return '-';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('tr-TR', withTime ? { dateStyle: 'short', timeStyle: 'short', timeZone: 'Europe/Istanbul' } : { dateStyle: 'medium', timeZone: 'Europe/Istanbul' });
};

/** Tüm işletmeleri CSV olarak indirir (Excel Türkçe karakterleri doğru açsın diye BOM ile). */
export async function downloadCsv() {
  const r = await api.get<{ csv: string }>('exportCsv');
  const blob = new Blob([`\uFEFF${r.csv}`], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `lunara-isletmeler-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
