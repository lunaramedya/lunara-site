// Geri alma araçları: işlem sonrası "Geri al" bildirimi, son işlemler listesi ve yanlışlıkla incelemeye alınanları düzeltme.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { api, dateTr } from '../api';
import { Btn, Card, Notice } from '../ui';

export type UndoInfo = { batchId: string; count: number; label?: string };

export function newBatchId() {
  const bytes = new Uint8Array(9);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function undoResultText(r: { restored: number; skipped: number }) {
  if (!r.skipped) return `${r.restored} işletme eski aşamasına döndü.`;
  return `${r.restored} işletme eski aşamasına döndü. ${r.skipped} işletme o arada başka bir aşamaya geçtiği için değiştirilmedi.`;
}

/** Bir işlemden hemen sonra çıkan "Geri al" bildirimi. */
export function UndoNotice({ undo, onDone, onAuthError }: { undo: UndoInfo | null; onDone: () => Promise<void> | void; onAuthError: (e: unknown) => void }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  useEffect(() => {
    if (undo?.batchId) setResult(null); // yeni bir işlem geldiğinde eski sonucu kaldır
  }, [undo?.batchId]);
  if (!undo && !result) return null;
  if (result) return <Notice tone="good">{result}</Notice>;
  if (!undo) return null;
  return (
    <Notice tone="info">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span>
          {undo.label ?? 'İşlem yapıldı'}: {undo.count} işletmenin aşaması değişti.
        </span>
        <Btn
          small
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              const r = await api.post<{ restored: number; skipped: number }>('undo', { batchId: undo.batchId });
              setResult(undoResultText(r));
              await onDone();
            } catch (err) {
              onAuthError(err);
              setResult(err instanceof Error ? err.message : 'Geri alınamadı');
            } finally {
              setBusy(false);
            }
          }}
        >
          <RotateCcw className="h-3.5 w-3.5" /> {busy ? 'Geri alınıyor…' : 'Geri al'}
        </Btn>
      </div>
    </Notice>
  );
}

type Change = { batch_id: string; action: string; label: string; count: number; created_at: string; undone_at: string | null; names: string[] | null };

/** Son 7 günün aşama değiştiren işlemleri; her biri tek tuşla geri alınır. */
export function RecentChangesCard({ refreshKey, onChanged, onAuthError }: { refreshKey: number; onChanged: () => Promise<void> | void; onAuthError: (e: unknown) => void }) {
  const [items, setItems] = useState<Change[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const load = useCallback(async () => {
    try {
      setItems((await api.get<{ items: Change[] }>('recentChanges')).items);
    } catch (err) {
      onAuthError(err);
    }
  }, [onAuthError]);
  useEffect(() => {
    void load();
  }, [load, refreshKey]);
  if (!items?.length) return null;
  return (
    <Card title="Son işlemler" action={<span className="text-xs text-[var(--color-muted)]">Son 7 gün</span>}>
      {message ? (
        <div className="mb-3">
          <Notice tone="good">{message}</Notice>
        </div>
      ) : null}
      <ul className="divide-y divide-[var(--color-border)] text-sm">
        {items.map((c) => (
          <li key={c.batch_id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
            <div>
              <div className="font-medium">
                {c.label} · {c.count} işletme
              </div>
              <div className="text-xs text-[var(--color-muted)]">
                {dateTr(c.created_at, true)}
                {c.names?.length ? ` · ${c.names.join(', ')}${c.count > c.names.length ? '…' : ''}` : ''}
              </div>
            </div>
            {c.undone_at ? (
              <span className="text-xs text-[var(--color-muted)]">Geri alındı</span>
            ) : (
              <Btn
                small
                disabled={!!busy}
                onClick={async () => {
                  setBusy(c.batch_id);
                  try {
                    const r = await api.post<{ restored: number; skipped: number }>('undo', { batchId: c.batch_id });
                    setMessage(undoResultText(r));
                    await load();
                    await onChanged();
                  } catch (err) {
                    onAuthError(err);
                    setMessage(err instanceof Error ? err.message : 'Geri alınamadı');
                  } finally {
                    setBusy(null);
                  }
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" /> {busy === c.batch_id ? 'Geri alınıyor…' : 'Geri al'}
              </Btn>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}

type Candidate = { id: number; name: string; category: string | null; district: string | null; website: string | null; audited_at: string };

/** "Geri al" özelliğinden önce yanlışlıkla incelemeye alınanları bulup onayla "Yeni"ye döndürür. */
export function AuditRecoveryCard({ onChanged, onAuthError }: { onChanged: () => Promise<void> | void; onAuthError: (e: unknown) => void }) {
  const [items, setItems] = useState<Candidate[] | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'good' | 'bad'; text: string } | null>(null);
  const [undo, setUndo] = useState<UndoInfo | null>(null);

  const load = useCallback(async () => {
    try {
      setItems((await api.get<{ items: Candidate[] }>('auditRecoveryCandidates')).items);
    } catch (err) {
      onAuthError(err);
      setMessage({ tone: 'bad', text: err instanceof Error ? err.message : 'Okunamadı' });
    }
  }, [onAuthError]);

  // Aynı dakikada incelenenler birlikte gösterilir; toplu yanlış tıklama genelde tek grupta toplanır.
  const groups = useMemo(() => {
    const map = new Map<string, Candidate[]>();
    for (const c of items ?? []) {
      const key = c.audited_at.slice(0, 16);
      map.set(key, [...(map.get(key) ?? []), c]);
    }
    return [...map.entries()].map(([key, list]) => ({ key, at: list[0].audited_at, list }));
  }, [items]);

  return (
    <Card title="Yanlışlıkla incelemeye alınanları düzelt">
      <p className="text-sm text-[var(--color-muted)]">
        “Geri al” butonu gelmeden önce incelemeye alınmış, demosu ve mesajı olmayan işletmeleri listeler. Seçtiklerinizi “Yeni” aşamasına döndürür. İnceleme bulguları silinmez.
      </p>
      {message ? (
        <div className="mt-3">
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
              await load();
              await onChanged();
            }}
          />
        </div>
      ) : null}
      {items === null ? (
        <Btn small className="mt-3" onClick={load}>
          Listeyi göster
        </Btn>
      ) : !items.length ? (
        <p className="mt-3 text-sm text-[var(--color-muted)]">Düzeltilecek işletme yok.</p>
      ) : (
        <div className="mt-3 space-y-4">
          {groups.map((g) => {
            const ids = g.list.map((c) => c.id);
            const all = ids.every((id) => selected.includes(id));
            return (
              <div key={g.key} className="rounded-[16px] border border-[var(--color-border)] p-3">
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input type="checkbox" checked={all} onChange={(e) => setSelected((s) => (e.target.checked ? [...new Set([...s, ...ids])] : s.filter((x) => !ids.includes(x))))} />
                  {dateTr(g.at, true)} · {g.list.length} işletme
                </label>
                <ul className="mt-2 grid gap-1 pl-6 text-xs text-[var(--color-muted)] sm:grid-cols-2">
                  {g.list.map((c) => (
                    <li key={c.id}>
                      <label className="inline-flex items-center gap-2">
                        <input type="checkbox" checked={selected.includes(c.id)} onChange={(e) => setSelected((s) => (e.target.checked ? [...s, c.id] : s.filter((x) => x !== c.id)))} />
                        <span className="text-[var(--color-ink)]">{c.name}</span>
                        {c.category ? <span>· {c.category}</span> : null}
                      </label>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
          <Btn
            tone="primary"
            small
            disabled={busy || !selected.length}
            onClick={async () => {
              if (!window.confirm(`${selected.length} işletme “Yeni” aşamasına dönecek. İnceleme bulguları kalacak. Devam edilsin mi?`)) return;
              setBusy(true);
              try {
                const r = await api.post<{ restored: number; undo: UndoInfo | null }>('restoreToNew', { ids: selected });
                setMessage({ tone: 'good', text: `${r.restored} işletme “Yeni” aşamasına döndü.` });
                setUndo(r.undo ? { ...r.undo, label: 'Yeni’ye döndürme' } : null);
                setSelected([]);
                await load();
                await onChanged();
              } catch (err) {
                onAuthError(err);
                setMessage({ tone: 'bad', text: err instanceof Error ? err.message : 'Döndürülemedi' });
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? 'Döndürülüyor…' : `Seçili ${selected.length} işletmeyi Yeni’ye döndür`}
          </Btn>
        </div>
      )}
    </Card>
  );
}
