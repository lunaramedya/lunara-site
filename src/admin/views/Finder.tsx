import { useEffect, useState } from 'react';
import type { QuotaStatus, Status } from '../AdminApp';
import { go } from '../AdminApp';
import { api, dateTr } from '../api';
import { Btn, Card, Empty, Field, Notice, Select, TextInput } from '../ui';

const PRESETS = ['kuaför', 'berber', 'güzellik salonu', 'tırnak stüdyosu', 'kafe', 'restoran', 'diş kliniği', 'veteriner', 'pilates stüdyosu', 'spor salonu', 'emlak ofisi', 'butik', 'çiçekçi', 'oto servis', 'eğitim kursu'];

type Source = 'otomatik' | 'google' | 'osm';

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
  const [result, setResult] = useState<{ found: number; added: number; source?: 'google' | 'osm'; note?: string | null } | null>(null);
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

  const runSearch = async () => {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const r = await api.post<{ found: number; added: number; source: 'google' | 'osm'; note: string | null }>('search', {
        query: `${sector} ${area}`.trim(),
        area,
        pages,
        radiusM: radius,
        source,
      });
      setResult(r);
      onChanged();
      void loadHistory();
    } catch (err) {
      onAuthError(err);
      setError(err instanceof Error ? err.message : 'Arama başarısız');
    } finally {
      setBusy(false);
    }
  };

  const places = status?.config.places ?? false;
  const searchLeft = status?.quota?.skus.find((q) => q.sku === 'text_search_enterprise')?.left ?? 0;
  const canSearch = source === 'osm' || source === 'otomatik' || (places && searchLeft > 0);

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
            <Field label="Kaynak" hint="Otomatik: Google ücretsiz kotası varsa Google, yoksa OpenStreetMap. İkisi de ücret çıkarmaz.">
              <Select value={source} onChange={(e) => setSource(e.target.value as Source)}>
                <option value="otomatik">Otomatik (önerilen)</option>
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
            {!places && source !== 'osm' ? <span className="text-xs text-[var(--color-muted)]">Google anahtarı yok; arama OpenStreetMap ile yapılır.</span> : null}
          </div>
          {error ? <div className="mt-3"><Notice tone="bad">{error}</Notice></div> : null}
          {result ? (
            <div className="mt-3">
              <Notice tone="good">
                {result.found} işletme bulundu ({result.source === 'osm' ? 'OpenStreetMap' : 'Google'}), {result.added} tanesi yeni eklendi.{' '}
                {result.note ? <span className="block text-xs opacity-80">{result.note}</span> : null}
                <button className="underline" onClick={() => go('isletmeler')}>
                  Listeye git
                </button>
              </Notice>
            </div>
          ) : null}
          <p className="mt-4 text-xs leading-relaxed text-[var(--color-muted)]">
            Google araması resmi Places API ile yapılır ve aylık ücretsiz kotanın altında kalacak şekilde kesin sınırlıdır. OpenStreetMap verisi ücretsizdir (© OpenStreetMap katkıcıları); telefon ve web sitesi bilgisi orada daha seyrek olabilir, web sitesi yoksa elle kontrol edin.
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
