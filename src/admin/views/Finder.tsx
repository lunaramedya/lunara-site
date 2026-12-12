import { useEffect, useState } from 'react';
import type { Status } from '../AdminApp';
import { go } from '../AdminApp';
import { api, dateTr } from '../api';
import { Btn, Card, Empty, Field, Notice, Select, TextInput } from '../ui';

const PRESETS = ['kuaför', 'berber', 'güzellik salonu', 'tırnak stüdyosu', 'kafe', 'restoran', 'diş kliniği', 'veteriner', 'pilates stüdyosu', 'spor salonu', 'emlak ofisi', 'butik', 'çiçekçi', 'oto servis', 'eğitim kursu'];

type SearchRow = { id: number; query: string; area: string | null; found: number; added: number; created_at: string };

export function Finder({ status, onAuthError, onChanged }: { status: Status | null; onAuthError: (e: unknown) => void; onChanged: () => void }) {
  const center = status?.settings.discovery.defaultCenter;
  const [area, setArea] = useState(center?.label ?? 'Beşiktaş');
  const [sector, setSector] = useState('kuaför');
  const [pages, setPages] = useState(1);
  const [radius, setRadius] = useState(status?.settings.discovery.defaultRadiusM ?? 2500);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ found: number; added: number } | null>(null);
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
      const r = await api.post<{ found: number; added: number }>('search', {
        query: `${sector} ${area}`.trim(),
        area,
        pages,
        radiusM: radius,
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

  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <div className="space-y-5 lg:col-span-2">
        <Card title="Google Haritalar’dan işletme bul">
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
            <Field label="Sonuç sayısı" hint="Her sayfa en fazla 20 işletme ve bir arama ücreti demektir.">
              <Select value={pages} onChange={(e) => setPages(Number(e.target.value))}>
                <option value={1}>20 işletme (1 sayfa)</option>
                <option value={2}>40 işletme (2 sayfa)</option>
                <option value={3}>60 işletme (3 sayfa)</option>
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
            <Btn tone="primary" disabled={!places || busy || !sector.trim()} onClick={runSearch}>
              {busy ? 'Aranıyor…' : `“${sector} ${area}” ara`}
            </Btn>
            {!places ? <span className="text-xs text-[var(--color-muted)]">Google anahtarı tanımlanınca açılır.</span> : null}
          </div>
          {error ? <div className="mt-3"><Notice tone="bad">{error}</Notice></div> : null}
          {result ? (
            <div className="mt-3">
              <Notice tone="good">
                {result.found} işletme bulundu, {result.added} tanesi yeni eklendi.{' '}
                <button className="underline" onClick={() => go('isletmeler')}>
                  Listeye git
                </button>
              </Notice>
            </div>
          ) : null}
          <p className="mt-4 text-xs leading-relaxed text-[var(--color-muted)]">
            Arama Google’ın resmi Places API’si ile yapılır; site taranmaz, Google kurallarına uygundur. Fotoğraf ve yorumlar yalnızca demo sayfasında, Google’a atıf yapılarak gösterilir.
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
        <p className="mt-4 text-xs text-[var(--color-muted)]">
          Maliyet notu: Google her ay belli bir ücretsiz kullanım tanıyor; Beşiktaş’taki tüm sektörleri taramak birkaç on dolar tutar. Günlük sınırı Ayarlar’dan değiştirebilirsiniz.
        </p>
      </Card>
    </div>
  );
}
