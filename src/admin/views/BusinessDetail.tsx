import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Copy, ExternalLink, Mail, MapPin, MessageCircle, Phone, RefreshCw, Sparkles } from 'lucide-react';
import type { Status } from '../AdminApp';
import { CHANNEL_LABELS, OUTCOME_LABELS, STAGE_LABELS, api, dateTr, safeHref, tl, type Business, type DemoConfig, type Outreach } from '../api';
import { Badge, Btn, Card, Empty, Field, Notice, ScorePill, Select, TextArea, TextInput } from '../ui';
import { UndoNotice, type UndoInfo } from './UndoTools';
import { DeepSearchCard, MediaCard } from './DeepSearch';

type Detail = {
  business: Business;
  outreach: Outreach[];
  activity: Array<{ id: number; kind: string; detail: Record<string, unknown> | null; created_at: string }>;
  demoUrl: string | null;
  optOutUrl: string | null;
  suppressed: boolean;
};

const STYLE_LABELS: Record<NonNullable<DemoConfig['style']>, string> = {
  editoryal: 'Editoryal (tam ekran fotoğraf, dergi yazısı)',
  cesur: 'Cesur (koyu zemin, dev yazı, dönen rozet)',
  zarif: 'Zarif (krem zemin, kemer çerçeveler)',
  klasik: 'Klasik (önceki tasarım)',
};

function styleFor(c: DemoConfig): NonNullable<DemoConfig['style']> {
  if (c.style) return c.style;
  if (c.family === 'guzellik') return 'zarif';
  if (c.family === 'yeme_icme' || c.family === 'magaza') return 'editoryal';
  return 'cesur';
}

const FAMILY_LABELS: Record<DemoConfig['family'], string> = {
  yeme_icme: 'Yeme içme',
  guzellik: 'Güzellik / bakım',
  saglik: 'Sağlık',
  hizmet: 'Hizmet',
  magaza: 'Mağaza',
};

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function useAction(onAuthError: (e: unknown) => void, reload: () => Promise<void>) {
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: 'good' | 'bad' | 'warn'; text: string } | null>(null);
  const [undo, setUndo] = useState<UndoInfo | null>(null);
  const run = useCallback(
    async (key: string, fn: () => Promise<unknown>, success?: string) => {
      setBusy(key);
      setMessage(null);
      setUndo(null);
      try {
        const result = (await fn()) as { undo?: UndoInfo | null } | undefined;
        if (result?.undo) setUndo({ ...result.undo, label: success ?? 'İşlem yapıldı' });
        await reload();
        if (success) setMessage({ tone: 'good', text: success });
      } catch (err) {
        onAuthError(err);
        setMessage({ tone: 'bad', text: err instanceof Error ? err.message : 'İşlem başarısız' });
      } finally {
        setBusy(null);
      }
    },
    [onAuthError, reload],
  );
  return { busy, message, setMessage, run, undo, setUndo };
}

export function BusinessDetail({ id, status, onBack, onAuthError }: { id: number; status: Status | null; onBack: () => void; onAuthError: (e: unknown) => void }) {
  const [data, setData] = useState<Detail | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setData(await api.get<Detail>('get', { id }));
    } catch (err) {
      onAuthError(err);
      setError(err instanceof Error ? err.message : 'Okunamadı');
    }
  }, [id, onAuthError]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const { busy, message, setMessage, run, undo, setUndo } = useAction(onAuthError, reload);

  if (error) return <Notice tone="bad">{error}</Notice>;
  if (!data) return <p className="text-sm text-[var(--color-muted)]">Yükleniyor…</p>;

  const b = data.business;
  const reasons = b.score_reasons ?? [];

  return (
    <div className="space-y-5">
      <button onClick={onBack} className="inline-flex items-center gap-2 text-sm text-[var(--color-muted)] hover:text-[var(--color-ink)]">
        <ArrowLeft className="h-4 w-4" /> Listeye dön
      </button>

      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold">{b.name}</h2>
            <p className="mt-1 text-sm text-[var(--color-muted)]">{[b.category, b.district, b.address].filter(Boolean).join(' · ')}</p>
            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              {b.rating ? <Badge tone="info">{Number(b.rating).toFixed(1)}★ · {b.review_count ?? 0} yorum</Badge> : null}
              {b.phone ? (
                <a className="inline-flex items-center gap-1 rounded-full bg-white/6 px-2.5 py-0.5 hover:bg-white/10" href={`tel:${b.phone.replace(/[^\d+]/g, '')}`}>
                  <Phone className="h-3 w-3" /> {b.phone}
                </a>
              ) : null}
              {safeHref(b.google_maps_uri) ? (
                <a className="inline-flex items-center gap-1 rounded-full bg-white/6 px-2.5 py-0.5 hover:bg-white/10" href={safeHref(b.google_maps_uri)} target="_blank" rel="noreferrer">
                  <MapPin className="h-3 w-3" /> Haritada aç
                </a>
              ) : null}
              {safeHref(b.website) ? (
                <a className="inline-flex items-center gap-1 rounded-full bg-white/6 px-2.5 py-0.5 hover:bg-white/10" href={safeHref(b.website)} target="_blank" rel="noreferrer">
                  <ExternalLink className="h-3 w-3" /> Web sitesi
                </a>
              ) : (
                <Badge tone="warn">Web sitesi yok</Badge>
              )}
              {b.instagram ? (
                <a className="inline-flex items-center gap-1 rounded-full bg-white/6 px-2.5 py-0.5 hover:bg-white/10" href={`https://www.instagram.com/${b.instagram}/`} target="_blank" rel="noreferrer">
                  @{b.instagram}
                </a>
              ) : null}
              {b.email ? <Badge>{b.email}</Badge> : null}
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <div className="flex items-center gap-2 text-sm">
              Fırsat puanı <ScorePill score={b.score} />
            </div>
            <Select
              value={b.stage}
              onChange={(e) => run('stage', () => api.post('update', { id, stage: e.target.value }), 'Aşama güncellendi')}
              className="w-44"
            >
              {Object.entries(STAGE_LABELS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
          </div>
        </div>
        {b.merged_into ? (
          <div className="mt-4">
            <Notice tone="warn">
              Bu kayıt başka bir kayıtla birleştirildi ve listede gizli.{' '}
              <button className="underline" onClick={() => { window.location.hash = `#/admin/isletmeler/${b.merged_into}`; }}>
                Ana kayda git
              </button>
              . Birleştirmeyi İşletmeler sayfasındaki “Çift kayıtlar” kartından geri alabilirsiniz.
            </Notice>
          </div>
        ) : null}
        {data.suppressed ? (
          <div className="mt-4">
            <Notice tone="bad">Bu işletme ileti almak istemediğini bildirdi. Mesaj hazırlanmaz, gönderildi işaretlenemez.</Notice>
          </div>
        ) : null}
        {message ? (
          <div className="mt-4">
            <Notice tone={message.tone}>{message.text}</Notice>
          </div>
        ) : null}
        {undo ? (
          <div className="mt-3">
            <UndoNotice
              undo={undo}
              onAuthError={onAuthError}
              onDone={async () => {
                setUndo(null);
                setMessage(null);
                await reload();
              }}
            />
          </div>
        ) : null}
      </Card>

      <div className="grid gap-5 lg:grid-cols-5">
        <div className="space-y-5 lg:col-span-3">
          <Card title="Neden bu işletme?">
            {reasons.length ? (
              <ul className="space-y-1.5 text-sm">
                {reasons.map((r, i) => (
                  <li key={i} className="flex items-start justify-between gap-3">
                    <span className={r.kind === 'firsat' ? '' : 'text-[var(--color-muted)]'}>{r.label}</span>
                    {r.points ? <Badge tone={r.kind === 'firsat' ? 'warn' : r.kind === 'eksi' ? 'bad' : 'neutral'}>{r.points > 0 ? `+${r.points}` : r.points}</Badge> : null}
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>Puan nedenleri, site incelemesinden sonra netleşir.</Empty>
            )}
            <div className="mt-4 flex flex-wrap gap-2">
              <Btn small disabled={!!busy || !b.website} onClick={() => run('audit', () => api.post('audit', { id }), 'Site incelendi')}>
                <RefreshCw className="h-3.5 w-3.5" /> {busy === 'audit' ? 'İnceleniyor…' : b.audited_at ? 'Siteyi yeniden incele' : 'Siteyi incele'}
              </Btn>
              {b.place_id ? (
                <Btn small disabled={!!busy} onClick={() => run('details', () => api.post('details', { id }), 'Google ayrıntıları alındı')}>
                  {busy === 'details' ? 'Alınıyor…' : 'Google ayrıntılarını al'}
                </Btn>
              ) : null}
            </div>
          </Card>

          <AuditCard business={b} />
          <InstagramCard business={b} status={status} busy={busy} run={run} />
          <DeepSearchCard business={b} busy={busy} run={run} />
          <MediaCard business={b} busy={busy} run={run} />
          <DemoCard business={b} demoUrl={data.demoUrl} busy={busy} run={run} setMessage={setMessage} />
          <MessagesCard data={data} busy={busy} run={run} setMessage={setMessage} />
        </div>

        <div className="space-y-5 lg:col-span-2">
          <ChannelCard business={b} busy={busy} run={run} />
          <CrmCard business={b} status={status} busy={busy} run={run} />
          <ContactsCard business={b} run={run} />
          <Card title="Geçmiş">
            {data.activity.length ? (
              <ul className="space-y-1 text-xs text-[var(--color-muted)]">
                {data.activity.map((a) => (
                  <li key={a.id} className="flex justify-between gap-3">
                    <span>{a.kind.replace(/_/g, ' ')}</span>
                    <span>{dateTr(a.created_at, true)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>Henüz işlem yok.</Empty>
            )}
          </Card>
          <Card title="Diğer">
            <div className="flex flex-wrap gap-2">
              {!b.opted_out ? (
                <Btn
                  small
                  tone="danger"
                  onClick={() => {
                    if (window.confirm(`${b.name} ret listesine alınsın mı? Bir daha mesaj hazırlanmaz.`)) {
                      void run('suppress', () => api.post('suppress', { businessId: id, reason: 'elle eklendi' }), 'Ret listesine alındı');
                    }
                  }}
                >
                  İletişim istemiyor
                </Btn>
              ) : null}
              <Btn
                small
                tone="danger"
                onClick={async () => {
                  if (window.confirm(`${b.name} ve tüm geçmişi silinsin mi? Bu geri alınamaz.`)) {
                    try {
                      await api.post('remove', { id });
                      window.location.hash = '#/admin/isletmeler';
                    } catch (err) {
                      onAuthError(err);
                    }
                  }
                }}
              >
                Kaydı sil
              </Btn>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

type RunFn = (key: string, fn: () => Promise<unknown>, success?: string) => Promise<void>;

function AuditCard({ business: b }: { business: Business }) {
  const a = b.audit;
  if (!b.website) {
    return (
      <Card title="Web sitesi">
        <Notice tone="warn">Bu işletmenin Google’da kayıtlı web sitesi yok. En güçlü teklif: hazır demo site.</Notice>
      </Card>
    );
  }
  if (!a) {
    return (
      <Card title="Web sitesi incelemesi">
        <Empty>Henüz incelenmedi. “Siteyi incele” ile ana sayfa kontrol edilir.</Empty>
      </Card>
    );
  }
  return (
    <Card
      title="Web sitesi incelemesi"
      action={<span className="text-xs text-[var(--color-muted)]">{dateTr(a.checkedAt, true)}</span>}
    >
      {!a.reachable ? <Notice tone="bad">Site açılmadı: {a.error ?? 'yanıt yok'}</Notice> : null}
      <div className="mb-3 flex flex-wrap gap-2 text-xs">
        {a.platform ? <Badge>{a.platform}</Badge> : null}
        {a.elapsedMs ? <Badge>{(a.elapsedMs / 1000).toFixed(1)} sn</Badge> : null}
        {a.copyrightYear ? <Badge tone={a.copyrightYear < new Date().getFullYear() - 1 ? 'warn' : 'neutral'}>© {a.copyrightYear}</Badge> : null}
      </div>
      <ul className="space-y-1.5 text-sm">
        {a.checks.map((c) => (
          <li key={c.id} className="flex items-start gap-2">
            <span className={c.ok === true ? 'text-emerald-300' : c.ok === false ? 'text-amber-300' : 'text-[var(--color-muted)]'}>{c.ok === true ? '✓' : c.ok === false ? '✗' : '?'}</span>
            <span className="flex-1">
              {c.label}
              {c.evidence ? <span className="block text-xs text-[var(--color-muted)]">{c.evidence}</span> : null}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function InstagramCard({ business: b, status, busy, run }: { business: Business; status: Status | null; busy: string | null; run: RunFn }) {
  const [handle, setHandle] = useState(b.instagram ?? '');
  const [manual, setManual] = useState({ followers: '', postsLast30Days: '', avgLikes: '', lastPostAt: '' });
  const ig = b.ig_stats;
  const apiReady = status?.config.instagram ?? false;
  return (
    <Card title="Instagram">
      <div className="flex flex-wrap items-end gap-2">
        <Field label="Kullanıcı adı">
          <TextInput value={handle} onChange={(e) => setHandle(e.target.value)} placeholder="ornekkuafor" />
        </Field>
        <Btn small disabled={!!busy || handle === (b.instagram ?? '')} onClick={() => run('ig-handle', () => api.post('update', { id: b.id, instagram: handle }), 'Kaydedildi')}>
          Kaydet
        </Btn>
        {apiReady ? (
          <Btn small disabled={!!busy || !b.instagram} onClick={() => run('ig', () => api.post('instagram', { id: b.id }), 'Instagram verisi alındı')}>
            {busy === 'ig' ? 'Alınıyor…' : 'Verileri al (resmi API)'}
          </Btn>
        ) : null}
      </div>
      {ig ? (
        <div className="mt-4 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
          <div><div className="text-xs text-[var(--color-muted)]">Takipçi</div>{ig.followers ?? '-'}</div>
          <div><div className="text-xs text-[var(--color-muted)]">Son 30 gün gönderi</div>{ig.postsLast30Days}</div>
          <div><div className="text-xs text-[var(--color-muted)]">Ort. beğeni</div>{ig.avgLikes ?? '-'}</div>
          <div><div className="text-xs text-[var(--color-muted)]">Etkileşim</div>{ig.engagementRate !== null ? `%${ig.engagementRate}` : '-'}</div>
          <div className="col-span-full text-xs text-[var(--color-muted)]">
            Kaynak: {ig.source === 'manuel' ? 'elle girildi' : 'Instagram API'} · {dateTr(ig.checkedAt, true)}
          </div>
        </div>
      ) : null}
      {!apiReady ? (
        <details className="mt-4 text-sm">
          <summary className="cursor-pointer text-[var(--color-muted)]">Profile bakıp elle girin (API bağlanana kadar)</summary>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Field label="Takipçi"><TextInput type="number" value={manual.followers} onChange={(e) => setManual({ ...manual, followers: e.target.value })} /></Field>
            <Field label="Son 30 günde gönderi"><TextInput type="number" value={manual.postsLast30Days} onChange={(e) => setManual({ ...manual, postsLast30Days: e.target.value })} /></Field>
            <Field label="Ortalama beğeni"><TextInput type="number" value={manual.avgLikes} onChange={(e) => setManual({ ...manual, avgLikes: e.target.value })} /></Field>
            <Field label="Son gönderi tarihi"><TextInput type="date" value={manual.lastPostAt} onChange={(e) => setManual({ ...manual, lastPostAt: e.target.value })} /></Field>
          </div>
          <Btn small className="mt-3" disabled={!!busy || !handle} onClick={() => run('ig-manual', () => api.post('instagram', { id: b.id, manual: { username: handle, ...manual } }), 'Kaydedildi')}>
            Kaydet
          </Btn>
        </details>
      ) : null}
    </Card>
  );
}

function DemoCard({ business: b, demoUrl, busy, run, setMessage }: { business: Business; demoUrl: string | null; busy: string | null; run: RunFn; setMessage: (m: { tone: 'good' | 'bad' | 'warn'; text: string } | null) => void }) {
  const [config, setConfig] = useState<DemoConfig | null>(b.demo_config);
  useEffect(() => setConfig(b.demo_config), [b.demo_config]);
  const localUrl = b.demo_token ? `/d/${b.demo_token}?onizleme=1` : null;
  return (
    <Card
      title="Demo site"
      action={b.demo_token ? <span className="text-xs text-[var(--color-muted)]">{b.demo_views ?? 0} görüntülenme{b.demo_last_viewed_at ? ` · son ${dateTr(b.demo_last_viewed_at, true)}` : ''}</span> : null}
    >
      {!b.demo_token ? (
        <>
          <p className="text-sm text-[var(--color-muted)]">
            İşletmenin kendi logosu, sitesindeki ve Google’daki fotoğrafları, adresi, saatleri ve iyi yorumlarıyla tek sayfalık bir önizleme site hazırlanır. Kendi fotoğrafı azsa sektöre uygun temsili görsel eklenir ve altında belirtilir. Sayfa arama motorlarına kapalıdır ve üstünde “önizleme” yazar.
          </p>
          <Btn tone="primary" className="mt-3" disabled={!!busy} onClick={() => run('demo', () => api.post('demo', { id: b.id }), 'Demo hazır')}>
            <Sparkles className="h-4 w-4" /> {busy === 'demo' ? 'Hazırlanıyor…' : 'Demo oluştur'}
          </Btn>
        </>
      ) : config ? (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            {localUrl ? (
              <a href={localUrl} target="_blank" rel="noreferrer">
                <Btn small tone="primary" type="button">
                  <ExternalLink className="h-3.5 w-3.5" /> Önizle
                </Btn>
              </a>
            ) : null}
            {demoUrl ? (
              <Btn small onClick={async () => setMessage((await copy(demoUrl)) ? { tone: 'good', text: 'Demo linki kopyalandı' } : { tone: 'warn', text: demoUrl })}>
                <Copy className="h-3.5 w-3.5" /> Linki kopyala
              </Btn>
            ) : null}
            <Btn small disabled={!!busy} onClick={() => run('demo-refresh', () => api.post('demo', { id: b.id, refresh: true }), 'Logo, fotoğraf ve yorumlar yenilendi')}>
              Logo/fotoğrafları yenile
            </Btn>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Tasarım">
              <Select value={styleFor(config)} onChange={(e) => setConfig({ ...config, style: e.target.value as DemoConfig['style'] })}>
                {Object.entries(STYLE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Sektör şablonu">
              <Select value={config.family} onChange={(e) => setConfig({ ...config, family: e.target.value as DemoConfig['family'] })}>
                {Object.entries(FAMILY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Ana buton">
              <Select value={config.cta} onChange={(e) => setConfig({ ...config, cta: e.target.value as DemoConfig['cta'] })}>
                <option value="whatsapp">WhatsApp</option>
                <option value="ara">Telefonla ara</option>
                <option value="yol">Yol tarifi</option>
              </Select>
            </Field>
            <Field label="Başlık">
              <TextInput value={config.headline} onChange={(e) => setConfig({ ...config, headline: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Field label="Ana renk">
                <input type="color" className="h-10 w-full rounded-[12px] bg-transparent" value={config.primary} onChange={(e) => setConfig({ ...config, primary: e.target.value })} />
              </Field>
              <Field label="Vurgu rengi">
                <input type="color" className="h-10 w-full rounded-[12px] bg-transparent" value={config.accent} onChange={(e) => setConfig({ ...config, accent: e.target.value })} />
              </Field>
            </div>
          </div>
          <Field label="Alt başlık">
            <TextArea className="min-h-[70px]" value={config.subheadline} onChange={(e) => setConfig({ ...config, subheadline: e.target.value })} />
          </Field>
          <Field label="Hizmetler (virgülle)">
            <TextInput value={config.services.join(', ')} onChange={(e) => setConfig({ ...config, services: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })} />
          </Field>
          <Btn small disabled={!!busy} onClick={() => run('demo-save', () => api.post('demo', { id: b.id, config }), 'Demo güncellendi')}>
            Değişiklikleri kaydet
          </Btn>
        </div>
      ) : null}
    </Card>
  );
}

function igLink(handle: string | null) {
  return handle ? `https://ig.me/m/${encodeURIComponent(handle)}` : null;
}

function MessagesCard({ data, busy, run, setMessage }: { data: Detail; busy: string | null; run: RunFn; setMessage: (m: { tone: 'good' | 'bad' | 'warn'; text: string } | null) => void }) {
  const b = data.business;
  const [channel, setChannel] = useState<string>(b.channel ?? 'instagram');
  const [step, setStep] = useState(1);
  const [useAi, setUseAi] = useState(false);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [edits, setEdits] = useState<Record<number, { subject?: string | null; body?: string }>>({});
  useEffect(() => setChannel(b.channel ?? 'instagram'), [b.channel]);
  const sentSteps = data.outreach.filter((o) => o.status === 'gonderildi').map((o) => o.step);
  useEffect(() => {
    const next = sentSteps.length ? Math.min(3, Math.max(...sentSteps) + 1) : 1;
    setStep(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.outreach.length]);

  return (
    <Card title="Kişiye özel mesaj">
      <div className="flex flex-wrap items-end gap-2">
        <Field label="Kanal">
          <Select value={channel} onChange={(e) => setChannel(e.target.value)} className="w-40">
            {Object.entries(CHANNEL_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Adım">
          <Select value={step} onChange={(e) => setStep(Number(e.target.value))} className="w-36">
            <option value={1}>İlk mesaj</option>
            <option value={2}>1. hatırlatma</option>
            <option value={3}>Son mesaj</option>
          </Select>
        </Field>
        <label className="mb-2 inline-flex items-center gap-2 text-xs text-[var(--color-muted)]">
          <input type="checkbox" checked={useAi} onChange={(e) => setUseAi(e.target.checked)} /> Yapay zekâ ile cilala
        </label>
        <Btn
          tone="primary"
          small
          className="mb-1"
          disabled={!!busy || data.suppressed}
          onClick={() =>
            run('draft', async () => {
              const r = await api.post<{ warnings: string[] }>('draft', { id: b.id, channel, step, useAi });
              setWarnings(r.warnings);
            })
          }
        >
          {busy === 'draft' ? 'Hazırlanıyor…' : 'Taslak hazırla'}
        </Btn>
      </div>
      {warnings.length ? (
        <div className="mt-3 space-y-2">
          {warnings.map((w, i) => (
            <Notice key={i} tone="warn">
              {w}
            </Notice>
          ))}
        </div>
      ) : null}
      <p className="mt-3 text-xs text-[var(--color-muted)]">
        Sistem mesajı göndermez. Taslağı okuyup düzeltin, Lunara Medya hesabından kendiniz gönderin, sonra “Gönderdim” deyin. Böylece takip tarihi ve kanal istatistiği tutulur.
      </p>

      <div className="mt-4 space-y-4">
        {data.outreach.length ? (
          data.outreach.map((o) => {
            const edit = edits[o.id] ?? {};
            const bodyText = edit.body ?? o.body;
            const subjectText = edit.subject ?? o.subject;
            const dirty = edit.body !== undefined || edit.subject !== undefined;
            const link =
              o.channel === 'instagram'
                ? igLink(b.instagram)
                : o.channel === 'email' && b.email
                  ? `mailto:${b.email}?subject=${encodeURIComponent(subjectText ?? '')}&body=${encodeURIComponent(bodyText)}`
                  : null;
            return (
              <div key={o.id} className="rounded-[18px] border border-[var(--color-border)] bg-white/3 p-4">
                <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
                  <Badge tone={o.status === 'gonderildi' ? 'good' : 'neutral'}>{o.status === 'gonderildi' ? `Gönderildi ${dateTr(o.sent_at, true)}` : 'Taslak'}</Badge>
                  <Badge>{CHANNEL_LABELS[o.channel]}</Badge>
                  <Badge>{o.step === 1 ? 'İlk mesaj' : o.step === 2 ? '1. hatırlatma' : 'Son mesaj'}</Badge>
                  {o.chosen_by === 'kesif' ? <Badge tone="info">Deneme kanalı</Badge> : null}
                  {o.outcome ? <Badge tone="info">{OUTCOME_LABELS[o.outcome]}</Badge> : null}
                </div>
                {o.channel === 'email' ? (
                  <TextInput
                    className="mb-2"
                    value={subjectText ?? ''}
                    disabled={o.status !== 'taslak'}
                    onChange={(e) => setEdits({ ...edits, [o.id]: { ...edit, subject: e.target.value } })}
                  />
                ) : null}
                <TextArea
                  value={bodyText}
                  disabled={o.status !== 'taslak'}
                  onChange={(e) => setEdits({ ...edits, [o.id]: { ...edit, body: e.target.value } })}
                  className="min-h-[180px]"
                />
                <div className="mt-2 flex flex-wrap gap-2">
                  <Btn small onClick={async () => setMessage((await copy(`${o.channel === 'email' && subjectText ? `${subjectText}\n\n` : ''}${bodyText}`)) ? { tone: 'good', text: 'Mesaj kopyalandı' } : { tone: 'warn', text: 'Kopyalanamadı, metni elle seçin' })}>
                    <Copy className="h-3.5 w-3.5" /> Kopyala
                  </Btn>
                  {link ? (
                    <a href={link} target="_blank" rel="noreferrer">
                      <Btn small type="button">
                        {o.channel === 'instagram' ? <MessageCircle className="h-3.5 w-3.5" /> : <Mail className="h-3.5 w-3.5" />}
                        {o.channel === 'instagram' ? 'Instagram’da aç' : 'E-postada aç'}
                      </Btn>
                    </a>
                  ) : null}
                  {o.status === 'taslak' && dirty ? (
                    <Btn
                      small
                      onClick={() =>
                        run(`save-${o.id}`, async () => {
                          await api.post('outreachUpdate', { id: o.id, ...edit });
                          setEdits(({ [o.id]: _removed, ...rest }) => rest);
                        }, 'Taslak kaydedildi')
                      }
                    >
                      Kaydet
                    </Btn>
                  ) : null}
                  {o.status === 'taslak' ? (
                    <>
                      <Btn
                        small
                        tone="primary"
                        disabled={!!busy || data.suppressed}
                        onClick={() =>
                          run(`sent-${o.id}`, async () => {
                            await api.post('outreachUpdate', { id: o.id, ...edit, markSent: true });
                            setEdits(({ [o.id]: _removed, ...rest }) => rest);
                          }, 'Gönderildi olarak işaretlendi, takip tarihi kuruldu')
                        }
                      >
                        Gönderdim
                      </Btn>
                      <Btn small tone="ghost" onClick={() => run(`del-${o.id}`, () => api.post('outreachUpdate', { id: o.id, delete: true }))}>
                        Sil
                      </Btn>
                    </>
                  ) : (
                    <Select
                      value={o.outcome ?? ''}
                      onChange={(e) => e.target.value && run(`out-${o.id}`, () => api.post('outreachUpdate', { id: o.id, outcome: e.target.value }), 'Sonuç kaydedildi')}
                      className="h-8 w-48 text-xs"
                    >
                      <option value="">Sonuç gir…</option>
                      {Object.entries(OUTCOME_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </Select>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <Empty>Henüz taslak yok.</Empty>
        )}
      </div>
    </Card>
  );
}

function ChannelCard({ business: b, busy, run }: { business: Business; busy: string | null; run: RunFn }) {
  return (
    <Card title="Önerilen kanal">
      <div className="text-lg font-semibold">
        {b.channel ? CHANNEL_LABELS[b.channel] : '-'}
        {b.channel_explore ? <span className="ml-2 align-middle"><Badge tone="info">deneme</Badge></span> : null}
      </div>
      <p className="mt-1 text-sm text-[var(--color-muted)]">{b.channel_reason ?? 'İnceleme sonrası belirlenir.'}</p>
      {b.channel_explore ? (
        <p className="mt-2 text-xs text-[var(--color-muted)]">
          Bu işletme kasıtlı olarak diğer kanala ayrıldı. Böylece hangi kanalın gerçekten daha iyi çalıştığını ölçebiliyoruz.
        </p>
      ) : null}
      <Select className="mt-3" value="" disabled={!!busy} onChange={(e) => e.target.value && run('channel', () => api.post('update', { id: b.id, channel: e.target.value }), 'Kanal değişti')}>
        <option value="">Kanalı elle değiştir…</option>
        {Object.entries(CHANNEL_LABELS).map(([k, v]) => (
          <option key={k} value={k}>
            {v}
          </option>
        ))}
      </Select>
    </Card>
  );
}

function CrmCard({ business: b, status, busy, run }: { business: Business; status: Status | null; busy: string | null; run: RunFn }) {
  const [form, setForm] = useState({
    notes: b.notes ?? '',
    nextFollowUp: b.next_follow_up ? String(b.next_follow_up).slice(0, 10) : '',
    packageId: b.package_id ?? '',
    setupFee: b.setup_fee?.toString() ?? '',
    monthlyFee: b.monthly_fee?.toString() ?? '',
  });
  useEffect(() => {
    setForm({
      notes: b.notes ?? '',
      nextFollowUp: b.next_follow_up ? String(b.next_follow_up).slice(0, 10) : '',
      packageId: b.package_id ?? '',
      setupFee: b.setup_fee?.toString() ?? '',
      monthlyFee: b.monthly_fee?.toString() ?? '',
    });
  }, [b.notes, b.next_follow_up, b.package_id, b.setup_fee, b.monthly_fee]);
  const packages = status?.settings.packages ?? [];
  return (
    <Card title="Takip ve teklif">
      <div className="space-y-3">
        <Field label="Notlar">
          <TextArea className="min-h-[90px]" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Kiminle konuşuldu, ne istedi, itirazı ne…" />
        </Field>
        <Field label="Sonraki takip">
          <TextInput type="date" value={form.nextFollowUp} onChange={(e) => setForm({ ...form, nextFollowUp: e.target.value })} />
        </Field>
        <Field label="Paket">
          <Select
            value={form.packageId}
            onChange={(e) => {
              const p = packages.find((x) => x.id === e.target.value);
              setForm({ ...form, packageId: e.target.value, setupFee: p ? String(p.setupFee) : form.setupFee, monthlyFee: p ? String(p.monthlyFee) : form.monthlyFee });
            }}
          >
            <option value="">Seçilmedi</option>
            {packages.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} · {tl(p.setupFee)} + {tl(p.monthlyFee)}/ay
              </option>
            ))}
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Kurulum (TL)">
            <TextInput type="number" value={form.setupFee} onChange={(e) => setForm({ ...form, setupFee: e.target.value })} />
          </Field>
          <Field label="Aylık (TL)">
            <TextInput type="number" value={form.monthlyFee} onChange={(e) => setForm({ ...form, monthlyFee: e.target.value })} />
          </Field>
        </div>
        <Btn
          small
          tone="primary"
          disabled={!!busy}
          onClick={() =>
            run(
              'crm',
              () =>
                api.post('update', {
                  id: b.id,
                  notes: form.notes,
                  nextFollowUp: form.nextFollowUp || null,
                  packageId: form.packageId || null,
                  setupFee: form.setupFee === '' ? null : Number(form.setupFee),
                  monthlyFee: form.monthlyFee === '' ? null : Number(form.monthlyFee),
                }),
              'Kaydedildi',
            )
          }
        >
          Kaydet
        </Btn>
      </div>
    </Card>
  );
}

function ContactsCard({ business: b, run }: { business: Business; run: RunFn }) {
  const [email, setEmail] = useState(b.email ?? '');
  const [website, setWebsite] = useState(b.website ?? '');
  const found = b.contacts;
  return (
    <Card title="İletişim bilgileri">
      <div className="space-y-3">
        <Field label="E-posta" hint={found?.emails?.length ? `Sitede bulunan: ${found.emails.join(', ')}` : undefined}>
          <TextInput value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Web sitesi">
          <TextInput value={website} onChange={(e) => setWebsite(e.target.value)} />
        </Field>
        {found?.phones?.length ? <p className="text-xs text-[var(--color-muted)]">Sitedeki telefonlar: {found.phones.join(', ')}</p> : null}
        <Btn small disabled={email === (b.email ?? '') && website === (b.website ?? '')} onClick={() => run('contacts', () => api.post('update', { id: b.id, email, website }), 'Kaydedildi')}>
          Kaydet
        </Btn>
      </div>
    </Card>
  );
}
