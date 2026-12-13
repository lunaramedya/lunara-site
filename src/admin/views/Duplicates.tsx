// Aynı işletmenin farklı kaynaklardan gelen kopyaları: listele, birleştir, geri al.
import { useCallback, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { STAGE_LABELS, api, dateTr } from '../api';
import { Badge, Btn, Card, Notice } from '../ui';

type Member = {
  id: number;
  name: string;
  category: string | null;
  district: string | null;
  address: string | null;
  phone: string | null;
  website: string | null;
  instagram: string | null;
  source: string;
  stage: string;
  demo_token: string | null;
  opted_out: boolean;
  outreach_count: number;
};
type Group = { reason: string; suggestedKeep: number; members: Member[] };
type MergeRow = { id: number; keep_name: string; drop_name: string; drop_source: string; auto: boolean; created_at: string; undone_at: string | null };

const SOURCE_LABELS: Record<string, string> = { google_places: 'Google', overture: 'Overture', osm: 'OpenStreetMap', manuel: 'Elle' };

export function DuplicatesCard({ onChanged, onAuthError }: { onChanged: () => Promise<void> | void; onAuthError: (e: unknown) => void }) {
  const [groups, setGroups] = useState<Group[] | null>(null);
  const [keep, setKeep] = useState<Record<number, number>>({});
  const [merges, setMerges] = useState<MergeRow[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setBusy('load');
    setError(null);
    try {
      const [d, m] = await Promise.all([api.get<{ groups: Group[] }>('duplicates'), api.get<{ items: MergeRow[] }>('recentMerges')]);
      setGroups(d.groups);
      setMerges(m.items);
      setKeep(Object.fromEntries(d.groups.map((g, i) => [i, g.suggestedKeep])));
    } catch (err) {
      onAuthError(err);
      setError(err instanceof Error ? err.message : 'Liste okunamadı');
    } finally {
      setBusy(null);
    }
  }, [onAuthError]);

  const merge = async (index: number) => {
    const g = groups?.[index];
    if (!g) return;
    const keepId = keep[index] ?? g.suggestedKeep;
    setBusy(`merge-${index}`);
    setError(null);
    try {
      const r = await api.post<{ merged: number }>('merge', { keepId, dropIds: g.members.map((m) => m.id).filter((id) => id !== keepId) });
      setMessage(`${r.merged} kopya “${g.members.find((m) => m.id === keepId)?.name}” kaydına katıldı. Kopyalar silinmedi, gizlendi; aşağıdan geri alabilirsiniz.`);
      await load();
      await onChanged();
    } catch (err) {
      onAuthError(err);
      setError(err instanceof Error ? err.message : 'Birleştirilemedi');
    } finally {
      setBusy(null);
    }
  };

  const unmerge = async (id: number) => {
    setBusy(`un-${id}`);
    try {
      await api.post('unmerge', { id });
      setMessage('Birleştirme geri alındı; kopya kayıt yeniden listede.');
      await load();
      await onChanged();
    } catch (err) {
      onAuthError(err);
      setError(err instanceof Error ? err.message : 'Geri alınamadı');
    } finally {
      setBusy(null);
    }
  };

  return (
    <Card
      title="Çift kayıtlar"
      action={
        <Btn small disabled={busy === 'load'} onClick={() => void load()}>
          {busy === 'load' ? 'Aranıyor…' : groups ? 'Yenile' : 'Kopyaları bul'}
        </Btn>
      }
    >
      <p className="text-xs text-[var(--color-muted)]">
        Aynı işletme Google, Overture ve OpenStreetMap’ten ayrı ayrı gelebilir. Yeni aramalarda kopyalar kendiliğinden birleşir; eskiler için burayı kullanın. Birleştirince eksik
        bilgiler (telefon, site, Instagram, puan) tek kayıtta toplanır, mesajlar oraya taşınır, kopya silinmez, gizlenir.
      </p>
      {error ? <div className="mt-3"><Notice tone="bad">{error}</Notice></div> : null}
      {message ? <div className="mt-3"><Notice tone="good">{message}</Notice></div> : null}
      {groups && !groups.length ? <p className="mt-3 text-sm text-[var(--color-muted)]">Kopya görünmüyor.</p> : null}
      {groups?.length ? (
        <div className="mt-4 space-y-3">
          <p className="text-xs text-[var(--color-muted)]">{groups.length} olası kopya grubu. Tutulacak kaydı seçip birleştirin.</p>
          {groups.slice(0, 40).map((g, i) => (
            <div key={g.members.map((m) => m.id).join('-')} className="rounded-[16px] border border-[var(--color-border)] p-3">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <Badge tone="info">{g.reason}</Badge>
                <Btn small tone="primary" disabled={!!busy} onClick={() => void merge(i)}>
                  {busy === `merge-${i}` ? 'Birleştiriliyor…' : 'Birleştir'}
                </Btn>
              </div>
              <div className="space-y-1.5">
                {g.members.map((m) => (
                  <label key={m.id} className="flex cursor-pointer items-start gap-2 text-sm">
                    <input type="radio" name={`keep-${i}`} className="mt-1" checked={(keep[i] ?? g.suggestedKeep) === m.id} onChange={() => setKeep((k) => ({ ...k, [i]: m.id }))} />
                    <span>
                      <span className="font-medium">{m.name}</span>{' '}
                      <span className="text-xs text-[var(--color-muted)]">
                        {[SOURCE_LABELS[m.source] ?? m.source, STAGE_LABELS[m.stage], m.district, m.phone, m.website ? 'site var' : null, m.instagram ? `@${m.instagram}` : null, m.demo_token ? 'demo var' : null, m.outreach_count ? `${m.outreach_count} mesaj` : null, m.opted_out ? 'ret listesinde' : null]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                      {m.address ? <span className="block text-xs text-[var(--color-muted)]">{m.address}</span> : null}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : null}
      {merges.length ? (
        <div className="mt-5">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-muted)]">Son birleştirmeler</p>
          <ul className="space-y-1.5 text-sm">
            {merges.slice(0, 15).map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-2">
                <span>
                  {m.drop_name} ({SOURCE_LABELS[m.drop_source] ?? m.drop_source}) → {m.keep_name}
                  <span className="ml-2 text-xs text-[var(--color-muted)]">
                    {dateTr(m.created_at, true)}
                    {m.auto ? ' · otomatik' : ''}
                  </span>
                </span>
                {m.undone_at ? (
                  <span className="text-xs text-[var(--color-muted)]">geri alındı</span>
                ) : (
                  <Btn small tone="ghost" disabled={!!busy} onClick={() => void unmerge(m.id)}>
                    <RotateCcw className="h-3.5 w-3.5" /> Geri al
                  </Btn>
                )}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </Card>
  );
}
