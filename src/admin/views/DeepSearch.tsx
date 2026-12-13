// Detaylı arama ve demo görselleri kartları (işletme ayrıntı sayfası).
import { useCallback, useEffect, useRef, useState } from 'react';
import { ExternalLink, ImagePlus, Search, Trash2 } from 'lucide-react';
import { api, dateTr, type Business } from '../api';
import { Badge, Btn, Card, Notice } from '../ui';

type RunFn = (key: string, fn: () => Promise<unknown>, success?: string) => Promise<void>;

const FIELD_LABELS: Record<string, string> = { website: 'Web sitesi', instagram: 'Instagram', email: 'E-posta', phone: 'Telefon', facebook: 'Facebook' };

function findingHref(field: string, value: string) {
  if (field === 'instagram') return `https://instagram.com/${encodeURIComponent(value)}`;
  if (field === 'facebook') return `https://facebook.com/${encodeURIComponent(value)}`;
  if (field === 'website') return /^https?:\/\//i.test(value) ? value : `https://${value}`;
  if (field === 'email') return `mailto:${value}`;
  return null;
}

export function DeepSearchCard({ business: b, busy, run }: { business: Business; busy: string | null; run: RunFn }) {
  const d = b.deep_search ?? null;
  const google = `https://www.google.com/search?q=${encodeURIComponent(`${b.name} ${b.district ?? ''} instagram`.trim())}`;
  return (
    <Card
      title="Detaylı arama"
      action={b.deep_searched_at ? <span className="text-xs text-[var(--color-muted)]">{dateTr(b.deep_searched_at, true)}</span> : null}
    >
      <p className="text-sm text-[var(--color-muted)]">
        Sitesi, Instagram’ı ya da e-postası bulunamayan işletme için ücretsiz yollarla daha derin arar: Overture verisindeki eşleşme, işletme adından alan adı tahmini (sayfada telefon ya da ad ve semt eşleşirse kabul edilir) ve bulunan sitedeki bağlantılar. Instagram bağlantısı (Meta) tanımlıysa Instagram adı tahminlerini resmi yoldan doğrular, logo ve paylaşımları da indirir. Yalnızca boş alanlar, yalnızca doğrulanmış bulgularla doldurulur.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Btn small tone="primary" disabled={!!busy} onClick={() => run('deep', () => api.post('deepSearch', { id: b.id }), 'Detaylı arama bitti')}>
          <Search className="h-3.5 w-3.5" /> {busy === 'deep' ? 'Aranıyor… (biraz sürebilir)' : d ? 'Yeniden ara' : 'Detaylı ara'}
        </Btn>
        <a href={google} target="_blank" rel="noreferrer">
          <Btn small type="button">
            <ExternalLink className="h-3.5 w-3.5" /> Google’da kendin bak
          </Btn>
        </a>
      </div>
      {d ? (
        <div className="mt-4 space-y-3 text-sm">
          {d.findings.length ? (
            <ul className="space-y-1.5">
              {d.findings.map((f, i) => {
                const href = findingHref(f.field, f.value);
                return (
                  <li key={i} className="flex flex-wrap items-center gap-2">
                    <Badge tone={f.verified ? 'good' : 'warn'}>{f.verified ? 'Doğrulandı' : 'Kontrol et'}</Badge>
                    <span className="text-[var(--color-muted)]">{FIELD_LABELS[f.field] ?? f.field}:</span>
                    {href ? (
                      <a className="underline" href={href} target="_blank" rel="noreferrer">
                        {f.value}
                      </a>
                    ) : (
                      <span>{f.value}</span>
                    )}
                    <span className="text-xs text-[var(--color-muted)]">· {f.source}</span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Notice tone="warn">Ücretsiz kaynaklarda yeni bir bilgi bulunamadı.</Notice>
          )}
          {d.media.photos || d.media.logo ? (
            <p className="text-xs text-[var(--color-muted)]">
              Instagram’dan {d.media.logo ? 'profil fotoğrafı (logo) ve ' : ''}
              {d.media.photos} paylaşım alındı{d.media.videos ? `, ${d.media.videos} tanesi videonun kapak görseli` : ''}. Demoda kullanılır.
            </p>
          ) : null}
          {d.instagramGuesses.length ? (
            <div>
              <p className="text-xs text-[var(--color-muted)]">
                {d.instagramApi ? 'Olası Instagram adları doğrulanamadı.' : 'Instagram bağlantısı tanımlı olmadığı için şu adlar otomatik doğrulanamadı.'} Tıklayıp bakabilir, doğruysa yukarıdaki Instagram alanına yazabilirsin:
              </p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {d.instagramGuesses.map((h) => (
                  <a key={h} href={`https://instagram.com/${encodeURIComponent(h)}`} target="_blank" rel="noreferrer" className="rounded-full border border-[var(--color-border)] px-2.5 py-0.5 text-xs hover:border-[var(--color-ink)]">
                    @{h}
                  </a>
                ))}
              </div>
            </div>
          ) : null}
          {d.websiteGuesses.some((w) => w.status !== 'yok') ? (
            <p className="text-xs text-[var(--color-muted)]">
              Denenen açık alan adları:{' '}
              {d.websiteGuesses
                .filter((w) => w.status !== 'yok')
                .map((w) => `${w.host} (${w.status === 'dogrulandi' ? 'eşleşti' : w.status === 'olasi' ? 'olası' : w.status === 'satilik' ? 'satılık/boş' : 'başka işletme'})`)
                .join(', ')}
            </p>
          ) : null}
        </div>
      ) : null}
    </Card>
  );
}

type MediaItem = { id: number; kind: 'logo' | 'photo'; source: string; w: number | null; h: number | null; link: string | null; created_at: string };

/** Görseli tarayıcıda en fazla 1600 px'e küçültüp JPEG (logo için PNG) olarak base64 verir. */
async function shrink(file: File, kind: 'logo' | 'photo') {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Görsel açılamadı'));
      el.src = url;
    });
    const max = kind === 'logo' ? 600 : 1600;
    const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Görsel işlenemedi');
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    let data = canvas.toDataURL(kind === 'logo' ? 'image/png' : 'image/jpeg', 0.84);
    if (data.length > 1_800_000) data = canvas.toDataURL('image/jpeg', 0.7);
    return data;
  } finally {
    URL.revokeObjectURL(url);
  }
}

const SOURCE_LABELS: Record<string, string> = { yukleme: 'Yüklendi', instagram: 'Instagram', site: 'Web sitesi' };

export function MediaCard({ business: b, busy, run }: { business: Business; busy: string | null; run: RunFn }) {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [info, setInfo] = useState<{ site: { logo: boolean; photos: number }; used: { logo: string | null; photos: number } } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const logoRef = useRef<HTMLInputElement>(null);
  const photoRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      const r = await api.get<{ items: MediaItem[]; site: { logo: boolean; photos: number }; used: { logo: string | null; photos: number } }>('media', { id: b.id });
      setItems(r.items);
      setInfo({ site: r.site, used: r.used });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Görseller okunamadı');
    }
  }, [b.id]);

  useEffect(() => {
    void load();
  }, [load, b.deep_searched_at, b.audited_at]);

  const upload = async (files: FileList | null, kind: 'logo' | 'photo') => {
    if (!files?.length) return;
    setError(null);
    await run(
      `upload-${kind}`,
      async () => {
        for (const file of Array.from(files).slice(0, kind === 'logo' ? 1 : 10)) {
          const data = await shrink(file, kind);
          await api.post('mediaUpload', { id: b.id, kind, data });
        }
      },
      kind === 'logo' ? 'Logo yüklendi, demoda kullanılacak' : 'Fotoğraflar yüklendi, demoda kullanılacak',
    );
    await load();
  };

  return (
    <Card title="Demo görselleri">
      <p className="text-sm text-[var(--color-muted)]">
        Demoda önce burada yüklediğin logo ve fotoğraflar kullanılır, sonra işletmenin sitesinden ve Instagram’ından bulunanlar. Instagram’daki görselleri kendin kaydedip buradan yükleyebilirsin.
      </p>
      {info ? (
        <p className="mt-2 text-xs text-[var(--color-muted)]">
          Şu an demoda: logo {info.used.logo ? `(${SOURCE_LABELS[info.used.logo] ?? info.used.logo})` : 'yok, baş harfli rozet'} · {info.used.photos} fotoğraf
          {info.site.photos || info.site.logo ? ` · sitesinden ${info.site.logo ? 'logo ve ' : ''}${info.site.photos} fotoğraf` : ''}
        </p>
      ) : null}
      {error ? (
        <div className="mt-2">
          <Notice tone="bad">{error}</Notice>
        </div>
      ) : null}
      <div className="mt-3 flex flex-wrap gap-2">
        <input ref={logoRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => void upload(e.target.files, 'logo').finally(() => (e.target.value = ''))} />
        <input ref={photoRef} type="file" accept="image/png,image/jpeg,image/webp" multiple className="hidden" onChange={(e) => void upload(e.target.files, 'photo').finally(() => (e.target.value = ''))} />
        <Btn small disabled={!!busy} onClick={() => logoRef.current?.click()}>
          <ImagePlus className="h-3.5 w-3.5" /> {busy === 'upload-logo' ? 'Yükleniyor…' : 'Logo yükle'}
        </Btn>
        <Btn small disabled={!!busy} onClick={() => photoRef.current?.click()}>
          <ImagePlus className="h-3.5 w-3.5" /> {busy === 'upload-photo' ? 'Yükleniyor…' : 'Fotoğraf yükle'}
        </Btn>
      </div>
      {items.length ? (
        <ul className="mt-3 space-y-1 text-xs">
          {items.map((m, i) => (
            <li key={m.id} className="flex items-center justify-between gap-2">
              <span>
                {m.kind === 'logo' ? 'Logo' : `Fotoğraf ${i + 1}`} · {SOURCE_LABELS[m.source] ?? m.source}
                {m.w && m.h ? ` · ${m.w}×${m.h}` : ''}
              </span>
              <Btn
                small
                tone="ghost"
                disabled={!!busy}
                onClick={async () => {
                  await run('media-del', () => api.post('mediaDelete', { id: b.id, mediaId: m.id }), 'Görsel kaldırıldı');
                  await load();
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Btn>
            </li>
          ))}
        </ul>
      ) : null}
    </Card>
  );
}
