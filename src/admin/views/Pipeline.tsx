import { useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarClock, RefreshCw } from 'lucide-react';
import { go } from '../AdminApp';
import { CHANNEL_LABELS, STAGE_LABELS, api } from '../api';
import { Badge, Btn, Notice, ScorePill } from '../ui';
import { cn } from '../../utils/cn';

type Item = {
  id: number;
  name: string;
  category: string | null;
  district: string | null;
  score: number | null;
  channel: string | null;
  stage: string;
  next_follow_up: string | null;
  demo_views: number | null;
};

const OPEN_STAGES = ['yeni', 'incelendi', 'demo_hazir', 'iletildi', 'yanit', 'gorusme', 'teklif', 'kazanildi'];
// "İstemiyor" panodan seçilmez: o işletme ret listesine işletme sayfasından eklenir.
const MOVABLE = [...OPEN_STAGES, 'kaybedildi'];

const STAGE_TINT: Record<string, string> = {
  yeni: 'bg-white/30',
  incelendi: 'bg-sky-300',
  demo_hazir: 'bg-[var(--color-primary)]',
  iletildi: 'bg-indigo-300',
  yanit: 'bg-[var(--color-accent)]',
  gorusme: 'bg-fuchsia-300',
  teklif: 'bg-amber-300',
  kazanildi: 'bg-emerald-300',
  kaybedildi: 'bg-rose-300',
};

function today() {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });
}

export function Pipeline({ onAuthError }: { onAuthError: (e: unknown) => void }) {
  const [items, setItems] = useState<Item[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showLost, setShowLost] = useState(false);
  const [moving, setMoving] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get<{ items: Item[]; total: number }>('list', { hideClosed: showLost ? '0' : '1', sort: 'skor', limit: 200, offset: 0 });
      setItems(r.items);
      setTotal(r.total);
      setError(null);
    } catch (err) {
      onAuthError(err);
      setError(err instanceof Error ? err.message : 'Pano okunamadı');
    } finally {
      setLoading(false);
    }
  }, [showLost, onAuthError]);

  useEffect(() => {
    void load();
  }, [load]);

  const columns = useMemo(() => {
    const stages = showLost ? [...OPEN_STAGES, 'kaybedildi'] : OPEN_STAGES;
    return stages.map((stage) => ({ stage, items: items.filter((i) => i.stage === stage) }));
  }, [items, showLost]);

  const move = async (item: Item, stage: string) => {
    if (stage === item.stage) return;
    const before = items;
    setMoving(item.id);
    setItems((list) => list.map((i) => (i.id === item.id ? { ...i, stage } : i)));
    try {
      await api.post('update', { id: item.id, stage });
    } catch (err) {
      onAuthError(err);
      setItems(before);
      setError(err instanceof Error ? err.message : 'Aşama değiştirilemedi');
    } finally {
      setMoving(null);
    }
  };

  const now = today();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--color-muted)]">
          {total > items.length ? `En yüksek puanlı ${items.length} işletme gösteriliyor (toplam ${total}).` : `${items.length} işletme`}
        </p>
        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-[var(--color-muted)]">
            <input type="checkbox" checked={showLost} onChange={(e) => setShowLost(e.target.checked)} />
            Kaybedilenleri göster
          </label>
          <Btn small onClick={() => void load()} disabled={loading}>
            <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} /> Yenile
          </Btn>
        </div>
      </div>
      {error ? <Notice tone="bad">{error}</Notice> : null}

      <div className="-mx-4 overflow-x-auto px-4 pb-2 lg:-mx-8 lg:px-8">
        <div className="flex min-w-max gap-3">
          {columns.map((col) => (
            <section key={col.stage} className="flex w-[264px] shrink-0 flex-col rounded-[20px] border border-[var(--color-border)] bg-[var(--color-surface)]">
              <header className="flex items-center justify-between gap-2 border-b border-[var(--color-border)] px-4 py-3">
                <span className="flex items-center gap-2 text-sm font-semibold">
                  <span className={cn('h-2 w-2 rounded-full', STAGE_TINT[col.stage])} />
                  {STAGE_LABELS[col.stage]}
                </span>
                <Badge>{col.items.length}</Badge>
              </header>
              <div className="max-h-[calc(100vh-260px)] min-h-[120px] space-y-2 overflow-y-auto p-2">
                {col.items.length === 0 ? <p className="px-2 py-6 text-center text-xs text-[var(--color-muted)]/80">Boş</p> : null}
                {col.items.map((item) => {
                  const due = item.next_follow_up && item.next_follow_up.slice(0, 10) <= now;
                  return (
                    <article key={item.id} className={cn('rounded-[16px] border border-[var(--color-border)] bg-[var(--color-surface-strong)] p-3 transition', moving === item.id && 'opacity-60')}>
                      <div className="flex items-start justify-between gap-2">
                        <button className="min-w-0 text-left text-sm font-medium leading-snug hover:text-[var(--color-primary)]" onClick={() => go('isletmeler', item.id)}>
                          {item.name}
                        </button>
                        <ScorePill score={item.score} />
                      </div>
                      <p className="mt-1 truncate text-xs text-[var(--color-muted)]">{[item.category, item.district].filter(Boolean).join(' · ') || '—'}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        {item.channel ? <Badge tone="info">{CHANNEL_LABELS[item.channel] ?? item.channel}</Badge> : null}
                        {item.demo_views ? <Badge tone="good">Demo {item.demo_views} kez açıldı</Badge> : null}
                        {item.next_follow_up ? (
                          <span className={cn('inline-flex items-center gap-1 text-[11px]', due ? 'text-amber-200' : 'text-[var(--color-muted)]')}>
                            <CalendarClock className="h-3 w-3" />
                            {new Date(`${item.next_follow_up.slice(0, 10)}T12:00:00`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}
                          </span>
                        ) : null}
                      </div>
                      <select
                        aria-label={`${item.name} aşaması`}
                        value={item.stage}
                        disabled={moving === item.id}
                        onChange={(e) => void move(item, e.target.value)}
                        className="mt-3 h-8 w-full rounded-[10px] border border-[var(--color-border-strong)] bg-[var(--color-bg-soft)] px-2 text-xs text-[var(--color-ink)] focus:border-[var(--color-primary)] focus:outline-none"
                      >
                        {MOVABLE.map((s) => (
                          <option key={s} value={s}>
                            {STAGE_LABELS[s]}
                          </option>
                        ))}
                      </select>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
