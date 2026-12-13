import { useEffect, useState } from 'react';
import type { Status } from '../AdminApp';
import { api } from '../api';
import { Badge, Btn, Card, Field, Notice, Select, TextArea, TextInput } from '../ui';

export type HunterSettings = {
  agency: {
    brandName: string;
    legalName: string;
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
  outreach: { dailyTarget: number; explorationRate: number; followUpDays: number[]; emailSignature: string; tone: 'samimi' | 'resmi' };
  discovery: { defaultCenter: { lat: number; lng: number; label: string }; defaultRadiusM: number; dailyPlacesLimit: number; dailyAuditLimit: number };
  packages: Array<{ id: string; name: string; setupFee: number; monthlyFee: number; description: string }>;
  ai: { enabled: boolean; dailyLimit: number };
  notify?: { demoViewEmail: boolean };
};

const ENV_ROWS: Array<{ key: keyof Status['config']; name: string; what: string }> = [
  { key: 'places', name: 'GOOGLE_PLACES_API_KEY', what: 'Google Haritalar araması, fotoğraf ve yorumlar' },
  { key: 'instagram', name: 'META_IG_USER_ID + META_ACCESS_TOKEN', what: 'Instagram takipçi ve gönderi verisi (isteğe bağlı)' },
  { key: 'ai', name: 'GEMINI_API_KEY', what: 'Kişiye özel taslakları yapay zekâ ile yazma (ücretsiz anahtar, isteğe bağlı)' },
  { key: 'passwordHashed', name: 'ADMIN_PASSWORD_HASH', what: 'Şifrenin açık metin yerine özet olarak saklanması (önerilir)' },
];

export function SettingsView({ status, onSaved, onAuthError }: { status: Status | null; onSaved: () => void; onAuthError: (e: unknown) => void }) {
  const [s, setS] = useState<HunterSettings | null>(status?.settings ?? null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'good' | 'bad'; text: string } | null>(null);
  useEffect(() => {
    if (status?.settings) setS(status.settings);
  }, [status?.settings]);
  if (!s || !status) return <p className="text-sm text-[var(--color-muted)]">Yükleniyor…</p>;

  const agency = (key: keyof HunterSettings['agency'], value: string | boolean) => setS({ ...s, agency: { ...s.agency, [key]: value } });

  const save = async () => {
    setSaving(true);
    setMsg(null);
    try {
      await api.post('saveSettings', { settings: s });
      setMsg({ tone: 'good', text: 'Ayarlar kaydedildi' });
      onSaved();
    } catch (err) {
      onAuthError(err);
      setMsg({ tone: 'bad', text: err instanceof Error ? err.message : 'Kaydedilemedi' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <Card id="bolum-baglantilar" title="Bağlantılar">
        <ul className="space-y-2 text-sm">
          {ENV_ROWS.map((row) => (
            <li key={row.key} className="flex flex-wrap items-center justify-between gap-2">
              <span>
                <code className="text-xs text-[var(--color-primary)]">{row.name}</code>
                <span className="ml-2 text-[var(--color-muted)]">{row.what}</span>
              </span>
              {status.config[row.key] ? <Badge tone="good">tanımlı</Badge> : <Badge tone="warn">eksik</Badge>}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-[var(--color-muted)]">
          Anahtarlar buraya yazılmaz. Vercel’de proje ayarlarında Environment Variables bölümüne eklenir; panel yalnızca tanımlı olup olmadığını gösterir.
        </p>
        <p className="mt-2 text-xs text-[var(--color-muted)]">
          Gemini anahtarı Google AI Studio’dan kart bilgisi istemeden alınır ve ücretsiz kotayla çalışır. Ödeme hesabı bağlamayın; bağlanmadığı sürece ücret çıkmaz. Anahtar yoksa ya da kota dolarsa taslaklar şablonla yazılmaya devam eder.
        </p>
        <div className="mt-4 space-y-2 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={s.ai.enabled} onChange={(e) => setS({ ...s, ai: { ...s.ai, enabled: e.target.checked } })} /> Anahtar tanımlıysa taslakları yapay zekâ ile yaz
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={s.notify?.demoViewEmail ?? true}
              onChange={(e) => setS({ ...s, notify: { demoViewEmail: e.target.checked } })}
            />{' '}
            Bir işletme demosunu açınca ekibe e-posta gönder (SMTP ayarlıysa)
          </label>
        </div>
      </Card>

      <Card id="bolum-sirket" title="Şirket ve yasal bilgiler" action={status.complianceGaps.length ? <Badge tone="warn">{status.complianceGaps.length} eksik</Badge> : <Badge tone="good">tamam</Badge>}>
        <Notice tone="info">
          Esnaf ve şirketlere ticari e-posta göndermek için önceden izin gerekmez, ama İYS kaydı, ticari unvan, MERSİS veya vergi numarası ve her iletide “ret” yolu zorunludur. Şirket kurulunca bu alanları doldurun.
        </Notice>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="Marka adı"><TextInput value={s.agency.brandName} onChange={(e) => agency('brandName', e.target.value)} /></Field>
          <Field label="Ticari unvan"><TextInput value={s.agency.legalName} onChange={(e) => agency('legalName', e.target.value)} placeholder="Şirket kurulunca" /></Field>
          <Field label="MERSİS no"><TextInput value={s.agency.mersisNo} onChange={(e) => agency('mersisNo', e.target.value)} /></Field>
          <Field label="Vergi dairesi / no">
            <div className="grid grid-cols-2 gap-2">
              <TextInput value={s.agency.taxOffice} onChange={(e) => agency('taxOffice', e.target.value)} placeholder="Daire" />
              <TextInput value={s.agency.taxNo} onChange={(e) => agency('taxNo', e.target.value)} placeholder="No" />
            </div>
          </Field>
          <Field label="Adres"><TextInput value={s.agency.address} onChange={(e) => agency('address', e.target.value)} /></Field>
          <Field label="Telefon"><TextInput value={s.agency.phone} onChange={(e) => agency('phone', e.target.value)} /></Field>
          <Field label="E-posta"><TextInput value={s.agency.email} onChange={(e) => agency('email', e.target.value)} /></Field>
          <Field label="Web sitesi" hint="Demo ve ret linkleri bu adresle üretilir."><TextInput value={s.agency.website} onChange={(e) => agency('website', e.target.value)} /></Field>
          <Field label="Instagram"><TextInput value={s.agency.instagram} onChange={(e) => agency('instagram', e.target.value)} /></Field>
          <Field label="Mesajlarda imza adı" hint="Boş kalırsa “Lunara Medya ekibi” yazar."><TextInput value={s.agency.senderName} onChange={(e) => agency('senderName', e.target.value)} /></Field>
          <Field label="İYS marka kodu"><TextInput value={s.agency.iysBrandCode} onChange={(e) => agency('iysBrandCode', e.target.value)} /></Field>
          <label className="mt-6 inline-flex items-center gap-2 text-sm">
            <input type="checkbox" checked={s.agency.iysRegistered} onChange={(e) => agency('iysRegistered', e.target.checked)} /> İYS kaydımız yapıldı
          </label>
        </div>
      </Card>

      <Card id="bolum-gonderim" title="Gönderim düzeni">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Günlük hedef (ilk mesaj + takip)">
            <TextInput type="number" value={s.outreach.dailyTarget} onChange={(e) => setS({ ...s, outreach: { ...s.outreach, dailyTarget: Number(e.target.value) } })} />
          </Field>
          <Field label="Deneme payı (%)" hint="Kanal kuralını sınamak için diğer kanala ayrılan pay. %15-25 önerilir.">
            <TextInput
              type="number"
              min={0}
              max={50}
              value={Math.round(s.outreach.explorationRate * 100)}
              onChange={(e) => setS({ ...s, outreach: { ...s.outreach, explorationRate: Number(e.target.value) / 100 } })}
            />
          </Field>
          <Field label="Takip günleri" hint="İlk mesajdan ve 1. hatırlatmadan kaç gün sonra.">
            <TextInput
              value={s.outreach.followUpDays.join(', ')}
              onChange={(e) =>
                setS({ ...s, outreach: { ...s.outreach, followUpDays: e.target.value.split(',').map((x) => Number(x.trim())).filter((x) => Number.isFinite(x) && x > 0).slice(0, 3) } })
              }
            />
          </Field>
          <Field label="Ton">
            <Select value={s.outreach.tone} onChange={(e) => setS({ ...s, outreach: { ...s.outreach, tone: e.target.value as 'samimi' | 'resmi' } })}>
              <option value="samimi">Samimi (sen dili değil, sıcak siz)</option>
              <option value="resmi">Resmi</option>
            </Select>
          </Field>
          <Field label="E-posta imzası (isteğe bağlı)">
            <TextArea className="min-h-[70px]" value={s.outreach.emailSignature} onChange={(e) => setS({ ...s, outreach: { ...s.outreach, emailSignature: e.target.value } })} />
          </Field>
        </div>
      </Card>

      <Card id="bolum-arama" title="Arama ve sınırlar">
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Varsayılan bölge adı"><TextInput value={s.discovery.defaultCenter.label} onChange={(e) => setS({ ...s, discovery: { ...s.discovery, defaultCenter: { ...s.discovery.defaultCenter, label: e.target.value } } })} /></Field>
          <Field label="Merkez enlem"><TextInput type="number" step="0.0001" value={s.discovery.defaultCenter.lat} onChange={(e) => setS({ ...s, discovery: { ...s.discovery, defaultCenter: { ...s.discovery.defaultCenter, lat: Number(e.target.value) } } })} /></Field>
          <Field label="Merkez boylam"><TextInput type="number" step="0.0001" value={s.discovery.defaultCenter.lng} onChange={(e) => setS({ ...s, discovery: { ...s.discovery, defaultCenter: { ...s.discovery.defaultCenter, lng: Number(e.target.value) } } })} /></Field>
          <Field label="Varsayılan yarıçap (m)"><TextInput type="number" value={s.discovery.defaultRadiusM} onChange={(e) => setS({ ...s, discovery: { ...s.discovery, defaultRadiusM: Number(e.target.value) } })} /></Field>
          <Field label="Günlük Google isteği sınırı" hint="Faturanın sürpriz büyümesini engeller."><TextInput type="number" value={s.discovery.dailyPlacesLimit} onChange={(e) => setS({ ...s, discovery: { ...s.discovery, dailyPlacesLimit: Number(e.target.value) } })} /></Field>
          <Field label="Günlük site incelemesi sınırı"><TextInput type="number" value={s.discovery.dailyAuditLimit} onChange={(e) => setS({ ...s, discovery: { ...s.discovery, dailyAuditLimit: Number(e.target.value) } })} /></Field>
          <Field label="Günlük yapay zekâ taslak sınırı"><TextInput type="number" value={s.ai.dailyLimit} onChange={(e) => setS({ ...s, ai: { ...s.ai, dailyLimit: Number(e.target.value) } })} /></Field>
        </div>
      </Card>

      <Card
        id="bolum-paketler"
        title="Paketler"
        action={
          <Btn small onClick={() => setS({ ...s, packages: [...s.packages, { id: `paket-${s.packages.length + 1}`, name: 'Yeni paket', setupFee: 0, monthlyFee: 0, description: '' }] })}>
            Paket ekle
          </Btn>
        }
      >
        <div className="space-y-3">
          {s.packages.map((p, i) => (
            <div key={i} className="grid gap-2 rounded-[16px] bg-white/3 p-3 sm:grid-cols-6">
              <TextInput className="sm:col-span-2" value={p.name} onChange={(e) => setS({ ...s, packages: s.packages.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} />
              <TextInput type="number" value={p.setupFee} onChange={(e) => setS({ ...s, packages: s.packages.map((x, j) => (j === i ? { ...x, setupFee: Number(e.target.value) } : x)) })} title="Kurulum TL" />
              <TextInput type="number" value={p.monthlyFee} onChange={(e) => setS({ ...s, packages: s.packages.map((x, j) => (j === i ? { ...x, monthlyFee: Number(e.target.value) } : x)) })} title="Aylık TL" />
              <TextInput className="sm:col-span-2" value={p.description} placeholder="Kapsam" onChange={(e) => setS({ ...s, packages: s.packages.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)) })} />
              <div className="sm:col-span-6 flex justify-between text-[11px] text-[var(--color-muted)]">
                <span>Sırasıyla: ad, kurulum TL, aylık TL, kapsam</span>
                <button className="text-[var(--color-danger)]" onClick={() => setS({ ...s, packages: s.packages.filter((_, j) => j !== i) })}>
                  Kaldır
                </button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
      <div className="sticky bottom-4 flex justify-end">
        <Btn tone="primary" disabled={saving} onClick={save}>
          {saving ? 'Kaydediliyor…' : 'Ayarları kaydet'}
        </Btn>
      </div>
    </div>
  );
}
