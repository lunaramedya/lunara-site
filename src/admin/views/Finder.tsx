import { useEffect, useState } from 'react';
import type { QuotaStatus, Status } from '../AdminApp';
import { go } from '../AdminApp';
import { api, dateTr } from '../api';
import { Btn, Card, Empty, Field, Notice, Select, TextInput } from '../ui';

const PRESETS = ['kuaför', 'berber', 'güzellik salonu', 'tırnak stüdyosu', 'kafe', 'restoran', 'diş kliniği', 'veteriner', 'pilates stüdyosu', 'spor salonu', 'emlak ofisi', 'butik', 'çiçekçi', 'oto servis', 'eğitim kursu'];

type Source = 'otomatik' | 'overture' | 'google' | 'osm';
type ResultSource = 'google' | 'osm' | 'overture';
const SOURCE_NAME: Record<ResultSource, string> = { google: 'Google', osm: 'OpenStreetMap', overture: 'Overture' };

type OvertureInfo = {
  total: number;
  withPhone: number;
  withWebsite: number;
  withInstagram: number;
  release: string | null;
  lastImport: { id: number; release: string; done: number; steps: number; rows_added: number; status: string; error: string | null; updated_at: string } | null;
  attribution: string;
};

const nf = new Intl.NumberFormat('tr-TR');

function OvertureCard({ onAuthError, onLoaded }: { onAuthError: (e: unknown) => void; onLoaded: (total: number) => void }) {
  const [info, setInfo] = useState<OvertureInfo | null>(null);
  const [progress, setProgress] = useState<{ done: number; steps: number; added: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = () =>
    api
      .get<{ overture: OvertureInfo }>('overture')
      .then((r) => {
        setInfo(r.overture);
        onLoaded(r.overture.total);
      })
      .catch(onAuthError);

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const runSteps = async (importId: number) => {
    for (let guard = 0; guard < 80; guard += 1) {
      let step: { done: number; steps: number; added: number; finished: boolean };
      try {
        step = await api.post('overtureStep', { importId });
      } catch {
        // Ağ ya da süre hatasında bir kez daha dene; aynı adım tekrar okunur, kayıtlar çift yazılmaz.
        await new Promise((r) => setTimeout(r, 1500));
        step = await api.post('overtureStep', { importId });
      }
      setProgress({ done: step.done, steps: step.steps, added: step.added });
      if (step.finished) break;
    }
  };

  const start = async (resume?: number) => {
    setBusy(true);
    setError(null);
    try {
      if (resume) {
        await runSteps(resume);
      } else {
        setProgress({ done: 0, steps: 0, added: 0 });
        const r = await api.post<{ importId: number; steps: number }>('overtureStart', {});
        setProgress({ done: 0, steps: r.steps, added: 0 });
        await runSteps(r.importId);
      }
      await load();
    } catch (err) {
      onAuthError(err);
      setError(err instanceof Error ? err.message : 'İçe aktarma başarısız');
      await load();
    } finally {
      setBusy(false);
    }
  };

  const last = info?.lastImport;
  const unfinished = last && last.status === 'calisiyor' && last.done < last.steps ? last : null;
  return (
    <Card id="bolum-overture" title="Ücretsiz işletme verisi (Overture)">
      {info ? (
        info.total ? (
          <div className="text-sm">
            <div className="text-2xl font-semibold">{nf.format(info.total)} işletme</div>
            <div className="mt-1 text-xs text-[var(--color-muted)]">
              {nf.format(info.withPhone)} telefonlu · {nf.format(info.withWebsite)} web siteli · {nf.format(info.withInstagram)} Instagram’lı · sürüm {info.release}
            </div>
          </div>
        ) : (
          <p className="text-sm">Henüz veri yok. Beşiktaş ve çevresindeki işletmeleri bir kez içe aktarınca aramalar bu veriden, ücretsiz ve anahtarsız yapılır.</p>
        )
      ) : (
        <p className="text-sm text-[var(--color-muted)]">Yükleniyor…</p>
      )}
      {progress && busy ? (
        <div className="mt-3">
          <div className="flex justify-between text-xs">
            <span>{progress.steps ? `Bölüm ${progress.done} / ${progress.steps}` : 'Veri dosyası bulunuyor…'}</span>
            <span className="text-[var(--color-muted)]">{nf.format(progress.added)} yeni kayıt</span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/8">
            <div className="h-full bg-[var(--color-accent,#8be4ff)]" style={{ width: `${progress.steps ? Math.round((progress.done / progress.steps) * 100) : 5}%` }} />
          </div>
          <p className="mt-1 text-xs text-[var(--color-muted)]">Sayfayı kapatmayın; birkaç dakika sürebilir.</p>
        </div>
      ) : null}
      {error ? <div className="mt-3"><Notice tone="bad">{error}</Notice></div> : null}
      <div className="mt-3 flex flex-wrap gap-2">
        {unfinished && !busy ? (
          <Btn small tone="primary" onClick={() => start(unfinished.id)}>
            Yarım kalanı sürdür ({unfinished.done}/{unfinished.steps})
          </Btn>
        ) : null}
        <Btn small tone={info?.total || unfinished ? 'outline' : 'primary'} disabled={busy} onClick={() => start()}>
          {busy ? 'İçe aktarılıyor…' : info?.total ? 'Veriyi güncelle' : 'Ücretsiz veriyi içe aktar'}
        </Btn>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-[var(--color-muted)]">{info?.attribution ?? ''} Veri ayda bir yenilenir; güncellemek ücretsizdir.</p>
    </Card>
  );
}

export function QuotaMeter({ quota }: { quota?: QuotaStatus }) {
  if (!quota) return null;
  return (
    <div className="space-y-2">
      {quota.skus.map((q) => {
        const pct = q.cap ? Math.min(100, Math.round((q.used / q.cap) * 100)) : 100;
        const tone = pct >= 100 ? 'bg-rose-400' : pct >= 80 ? 'bg-amber-300' : 'bg-[var(--color-accent,#8be4ff)]';
        return (
          <div key={q.sku}>
            <div className="flex justify-between text-xs">
              <span>{q.label}</span>
              <span className="text-[var(--color-muted)]">
                {q.used} / {q.cap}
              </span>
            </div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-white/8">
              <div className={`h-full ${tone}`} style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      })}
      <p className="text-xs leading-relaxed text-[var(--color-muted)]">
        Google her biri için ayda 1.000 isteği ücretsiz veriyor. Panel 800’de durur, sınırı geçen istek Google’a hiç gitmez. Sayaç Google’ın fatura ayına göre ({quota.month}) sıfırlanır.
      </p>
    </div>
  );
}

type SearchRow = { id: number; query: string; area: string | null; found: number; added: number; created_at: string };

export function Finder({ status, onAuthError, onChanged }: { status: Status | null; onAuthError: (e: unknown) => void; onChanged: () => void }) {
  const center = status?.settings.discovery.defaultCenter;
  const [area, setArea] = useState(center?.label ?? 'Beşiktaş');
  const [sector, setSector] = useState('kuaför');
  const [pages, setPages] = useState(1);
  const [source, setSource] = useState<Source>('otomatik');
  const [radius, setRadius] = useState(status?.settings.discovery.defaultRadiusM ?? 2500);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ found: number; added: number; merged?: number; source?: ResultSource; note?: string | null } | null>(null);
  const [auditNote, setAuditNote] = useState<string | null>(null);
  const [deepNote, setDeepNote] = useState<string | null>(null);
  const [overtureTotal, setOvertureTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<SearchRow[]>([]);
  const [manual, setManual] = useState({ name: '', category: '', district: '', phone: '', website: '', instagram: '', email: '', address: '' });

  const loadHistory = () =>
    api
      .get<{ items: SearchRow[] }>('searches')
      .then((r) => setHistory(r.items))
      .catch(onAuthError);

  useEffect(() => {
    void loadHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Yeni bulunan ve sitesi olan işletmeler, aşamaları değiştirilmeden arka planda incelenir.
  const autoAudit = async (ids: number[]) => {
    let done = 0;
    let failed = 0;
    for (let i = 0; i < ids.length; i += 4) {
      setAuditNote(`Siteler inceleniyor: ${done}/${ids.length}`);
      try {
        await api.post('audit', { ids: ids.slice(i, i + 4), keepStage: true });
      } catch (err) {
        onAuthError(err);
        failed += Math.min(4, ids.length - i);
        if (err instanceof Error && /sınır|limit/i.test(err.message)) {
          setAuditNote(`${done} site incelendi. ${err.message}`);
          return;
        }
      }
      done = Math.min(i + 4, ids.length);
    }
    setAuditNote(failed ? `${done - failed} site incelendi, ${failed} site açılamadı.` : `${done} sitenin incelemesi bitti. Aşamaları değişmedi.`);
  };

  // Sitesi ya da Instagram'ı eksik yeni işletmeler için arka planda, ikişer ikişer detaylı arama yapılır.
  const autoDeep = async (ids: number[]) => {
    let done = 0;
    let filled = 0;
    for (let i = 0; i < ids.length; i += 2) {
      setDeepNote(`Detaylı arama: ${done}/${ids.length} işletme (site, Instagram, e-posta aranıyor)`);
      const part = ids.slice(i, i + 2);
      const results = await Promise.allSettled(part.map((id) => api.post<{ applied: string[] }>('deepSearch', { id })));
      for (const r of results) {
        if (r.status === 'fulfilled' && r.value.applied.length) filled += 1;
        if (r.status === 'rejected' && r.reason instanceof Error && /sınır|limit/i.test(r.reason.message)) {
          setDeepNote(`Detaylı arama ${done} işletmede durdu: ${r.reason.message}`);
          return;
        }
      }
      done += part.length;
    }
    setDeepNote(`Detaylı arama bitti: ${ids.length} işletmeden ${filled} tanesinde yeni site, Instagram ya da e-posta bulundu.`);
  };

  const runSearch = async () => {
    setBusy(true);
    setError(null);
    setResult(null);
    setAuditNote(null);
    setDeepNote(null);
    try {
      const r = await api.post<{ found: number; added: number; merged: number; auditIds: number[]; deepIds?: number[]; source: ResultSource; note: string | null }>('search', {
        query: `${sector} ${area}`.trim(),
        sector,
        area,
        pages,
        radiusM: radius,
        source,
      });
      setResult(r);
      onChanged();
      void loadHistory();
      void (async () => {
        if (r.auditIds?.length) await autoAudit(r.auditIds);
        if (r.deepIds?.length) await autoDeep(r.deepIds);
      })();
    } catch (err) {
      onAuthError(err);
      setError(err instanceof Error ? err.message : 'Arama başarısız');
    } finally {
      setBusy(false);
    }
  };

  const places = status?.config.places ?? false;
  const searchLeft = status?.quota?.skus.find((q) => q.sku === 'text_search_enterprise')?.left ?? 0;
  const canSearch = source === 'osm' || source === 'otomatik' || (source === 'overture' && overtureTotal > 0) || (places && searchLeft > 0);

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <div className="space-y-5 lg:col-span-2">
        <Card title="İşletme bul">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Semt / bölge" hint="Arama, ayarlardaki merkezin çevresine öncelik verir.">
              <TextInput value={area} onChange={(e) => setArea(e.target.value)} />
            </Field>
            <Field label="Sektör">
              <TextInput value={sector} onChange={(e) => setSector(e.target.value)} list="sector-presets" />
              <datalist id="sector-presets">
                {PRESETS.map((p) => (
                  <option key={p} value={p} />
                ))}
              </datalist>
            </Field>
            <Field label="Sonuç sayısı" hint="Her sayfa en fazla 20 işletme. Google seçilirse aylık ücretsiz kotadan 1 sayfa düşer.">
              <Select value={pages} onChange={(e) => setPages(Number(e.target.value))}>
                <option value={1}>20 işletme (1 sayfa)</option>
                <option value={2}>40 işletme (2 sayfa)</option>
                <option value={3}>60 işletme (3 sayfa)</option>
              </Select>
            </Field>
            <Field label="Kaynak" hint="Otomatik: önce içe aktarılan Overture verisi, sonuç yoksa Google’ın ücretsiz kotası, o da yoksa OpenStreetMap. Hiçbiri ücret çıkarmaz.">
              <Select value={source} onChange={(e) => setSource(e.target.value as Source)}>
                <option value="otomatik">Otomatik (önerilen)</option>
                <option value="overture" disabled={!overtureTotal}>
                  Overture {overtureTotal ? `(${nf.format(overtureTotal)} işletme, sınırsız)` : '(önce veriyi içe aktarın)'}
                </option>
                <option value="google" disabled={!places || searchLeft <= 0}>
                  Google Haritalar {places ? `(bu ay ${searchLeft} sayfa kaldı)` : '(anahtar yok)'}
                </option>
                <option value="osm">OpenStreetMap (sınırsız, ücretsiz)</option>
              </Select>
            </Field>
            <Field label="Yarıçap (metre)">
              <TextInput type="number" min={300} max={20000} step={100} value={radius} onChange={(e) => setRadius(Number(e.target.value))} />
            </Field>
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {PRESETS.map((p) => (
              <button key={p} onClick={() => setSector(p)} className={`rounded-full px-3 py-1 text-xs ${sector === p ? 'bg-white/12 text-[var(--color-ink)]' : 'bg-white/4 text-[var(--color-muted)] hover:text-[var(--color-ink)]'}`}>
                {p}
              </button>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Btn tone="primary" disabled={!canSearch || busy || !sector.trim()} onClick={runSearch}>
              {busy ? 'Aranıyor…' : `“${sector} ${area}” ara`}
            </Btn>
            {!places && source === 'otomatik' && !overtureTotal ? <span className="text-xs text-[var(--color-muted)]">Google anahtarı yok; arama OpenStreetMap ile yapılır.</span> : null}
          </div>
          {error ? <div className="mt-3"><Notice tone="bad">{error}</Notice></div> : null}
          {result ? (
            <div className="mt-3">
              <Notice tone="good">
                {result.found} işletme bulundu ({SOURCE_NAME[result.source ?? 'google']}), {result.added} tanesi yeni eklendi.{' '}
                {result.note ? <span className="block text-xs opacity-80">{result.note}</span> : null}
                {auditNote ? <span className="block text-xs opacity-80">{auditNote}</span> : null}
                {deepNote ? <span className="block text-xs opacity-80">{deepNote}</span> : null}
                <button className="underline" onClick={() => go('isletmeler')}>
                  Listeye git
                </button>
              </Notice>
            </div>
          ) : null}
          <p className="mt-4 text-xs leading-relaxed text-[var(--color-muted)]">
            Overture ve OpenStreetMap verisi ücretsizdir. Google araması resmi Places API ile yapılır ve aylık ücretsiz kotanın altında kalacak şekilde kesin sınırlıdır. Ücretsiz kaynaklarda web sitesi bilgisi eksik olabilir; web sitesi görünmüyorsa elle kontrol edin. OpenStreetMap: © OpenStreetMap katkıcıları (ODbL).
          </p>
        </Card>

        <Card id="bolum-elle" title="Elle işletme ekle">
          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                ['name', 'İşletme adı *'],
                ['category', 'Kategori'],
                ['district', 'Semt'],
                ['phone', 'Telefon'],
                ['website', 'Web sitesi'],
                ['instagram', 'Instagram kullanıcı adı'],
                ['email', 'E-posta'],
                ['address', 'Adres'],
              ] as const
            ).map(([key, label]) => (
              <Field key={key} label={label}>
                <TextInput value={manual[key]} onChange={(e) => setManual({ ...manual, [key]: e.target.value })} />
              </Field>
            ))}
          </div>
          <Btn
            className="mt-4"
            disabled={!manual.name.trim()}
            onClick={async () => {
              try {
                const r = await api.post<{ id: number }>('add', manual);
                setManual({ name: '', category: '', district: '', phone: '', website: '', instagram: '', email: '', address: '' });
                go('isletmeler', r.id);
              } catch (err) {
                onAuthError(err);
                setError(err instanceof Error ? err.message : 'Eklenemedi');
              }
            }}
          >
            Ekle ve aç
          </Btn>
        </Card>
      </div>

      <div className="space-y-5">
      <OvertureCard onAuthError={onAuthError} onLoaded={setOvertureTotal} />
      <Card id="bolum-kota" title="Bu ayki ücretsiz Google kotası">
        <QuotaMeter quota={status?.quota} />
      </Card>
      <Card id="bolum-gecmis" title="Önceki aramalar">
        {history.length ? (
          <ul className="space-y-2 text-sm">
            {history.map((h) => (
              <li key={h.id} className="rounded-[14px] bg-white/4 px-3 py-2">
                <div className="font-medium">{h.query}</div>
                <div className="text-xs text-[var(--color-muted)]">
                  {h.found} bulundu · {h.added} yeni · {dateTr(h.created_at, true)}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Henüz arama yok.</Empty>
        )}
      </Card>
      </div>
    </div>
  );
}
