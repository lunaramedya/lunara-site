import { getContent, setContent } from '../db.js';

type EnvSource = Record<string, string | undefined>;

export type HunterPackage = {
  id: string;
  name: string;
  setupFee: number;
  monthlyFee: number;
  description: string;
};

export type HunterSettings = {
  agency: {
    brandName: string;
    legalName: string; // ticari unvan
    mersisNo: string;
    taxOffice: string;
    taxNo: string;
    address: string;
    phone: string;
    email: string;
    website: string;
    instagram: string;
    senderName: string;
    iysRegistered: boolean;
    iysBrandCode: string;
  };
  outreach: {
    dailyTarget: number;
    explorationRate: number; // 0-1, kalibrasyon için diğer kanala gönderilen pay
    followUpDays: number[];
    emailSignature: string;
    tone: 'samimi' | 'resmi';
  };
  discovery: {
    defaultCenter: { lat: number; lng: number; label: string };
    defaultRadiusM: number;
    dailyPlacesLimit: number;
    dailyAuditLimit: number;
  };
  packages: HunterPackage[];
  ai: {
    enabled: boolean;
    dailyLimit: number;
  };
  notify: {
    demoViewEmail: boolean;
  };
};

export const defaultHunterSettings: HunterSettings = {
  agency: {
    brandName: 'Lunara Medya',
    legalName: '',
    mersisNo: '',
    taxOffice: '',
    taxNo: '',
    address: 'İstanbul',
    phone: '0546 628 71 11',
    email: 'lunaramedya@gmail.com',
    website: 'https://www.lunaramedya.com',
    instagram: 'lunaramedya',
    senderName: '',
    iysRegistered: false,
    iysBrandCode: '',
  },
  outreach: {
    dailyTarget: 30,
    explorationRate: 0.2,
    followUpDays: [3, 7],
    emailSignature: '',
    tone: 'samimi',
  },
  discovery: {
    defaultCenter: { lat: 41.0438, lng: 29.0094, label: 'Beşiktaş' },
    defaultRadiusM: 2500,
    dailyPlacesLimit: 300,
    dailyAuditLimit: 400,
  },
  packages: [
    { id: 'web', name: 'Web sitesi', setupFee: 15000, monthlyFee: 2000, description: 'Kurulum, alan adı bağlantısı, Google haritalar ve WhatsApp butonu, aylık bakım' },
    { id: 'ads', name: 'Reklam yönetimi', setupFee: 0, monthlyFee: 20000, description: 'Meta ve Google reklam kurulumu, aylık yönetim ve rapor' },
    { id: 'web-ads', name: 'Web sitesi + reklam', setupFee: 10000, monthlyFee: 25000, description: 'Site, reklam yönetimi ve aylık içerik desteği' },
  ],
  ai: {
    enabled: true,
    dailyLimit: 200,
  },
  notify: {
    demoViewEmail: true,
  },
};

function merge<T>(base: T, override: unknown): T {
  if (Array.isArray(base)) {
    return (Array.isArray(override) ? override : base) as T;
  }
  if (base && typeof base === 'object') {
    const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
    if (override && typeof override === 'object') {
      for (const [key, value] of Object.entries(override as Record<string, unknown>)) {
        if (key in out) {
          out[key] = merge(out[key], value);
        }
      }
    }
    return out as T;
  }
  if (override === undefined || override === null) {
    return base;
  }
  if (typeof base === 'number') {
    const n = Number(override);
    return (Number.isFinite(n) ? n : base) as T;
  }
  if (typeof base === 'boolean') {
    return Boolean(override) as T;
  }
  return String(override).slice(0, 2000) as T;
}

export async function getHunterSettings(env: EnvSource): Promise<HunterSettings> {
  let stored = await getContent(env, 'hunter_settings');
  if (typeof stored === 'string') {
    try {
      stored = JSON.parse(stored);
    } catch {
      stored = null;
    }
  }
  return merge(defaultHunterSettings, stored);
}

export async function saveHunterSettings(env: EnvSource, value: unknown) {
  const merged = merge(defaultHunterSettings, value);
  merged.outreach.explorationRate = Math.min(Math.max(merged.outreach.explorationRate, 0), 0.5);
  merged.packages = (merged.packages ?? []).slice(0, 12).map((pkg, index) => ({
    id: String(pkg.id || `paket-${index + 1}`).slice(0, 40),
    name: String(pkg.name || 'Paket').slice(0, 80),
    setupFee: Math.max(0, Math.round(Number(pkg.setupFee) || 0)),
    monthlyFee: Math.max(0, Math.round(Number(pkg.monthlyFee) || 0)),
    description: String(pkg.description || '').slice(0, 400),
  }));
  await setContent(env, 'hunter_settings', JSON.stringify(merged), 'admin');
  return merged;
}

/** Ticari e-posta göndermeden önce eksik olan yasal bilgiler. */
export function complianceGaps(settings: HunterSettings) {
  const gaps: string[] = [];
  if (!settings.agency.legalName.trim()) gaps.push('Ticari unvan');
  if (!settings.agency.mersisNo.trim() && !settings.agency.taxNo.trim()) gaps.push('MERSİS veya vergi no');
  if (!settings.agency.address.trim()) gaps.push('Adres');
  if (!settings.agency.iysRegistered) gaps.push('İYS kaydı');
  return gaps;
}
