import { useCallback, useEffect, useState } from 'react';
import { Download, RotateCcw } from 'lucide-react';
import type { Status } from '../AdminApp';
import { go } from '../AdminApp';
import { CHANNEL_LABELS, STAGE_LABELS, api, downloadCsv } from '../api';
import { Badge, Btn, Card, Empty, Notice, ScorePill, Select, TextInput } from '../ui';
import { BusinessDetail } from './BusinessDetail';
import { UndoNotice, newBatchId, type UndoInfo } from './UndoTools';
import { runEach } from './bulk';

type Item = {
  id: number;
  name: string;
  category: string | null;
  district: string | null;
  phone: string | null;
  website: string | null;
  instagram: string | null;
  email: string | null;
  rating: string | null;
  review_count: number | null;
  score: number | null;
  channel: string | null;
  channel_explore: boolean | null;
  stage: string;
  next_follow_up: string | null;
  demo_token: string | null;
  demo_views: number | null;
  opted_out: boolean;
};

const PAGE = 50;

function initialFilters() {
  const params = new URLSearchParams(window.location.hash.split('?')[1] ?? '');
  return {
    q: '',
    stage: params.get('stage') ?? '',
    channel: params.get('channel') ?? '',
    website: params.get('website') ?? '',
    followUp: params.get('followUp') ?? '',
    minScore: '',
    sort: params.get('sort') ?? 'skor',
    hideClosed: '1',
  };
}

export function Businesses({ status, openId, onAuthError }: { status: Status | null; openId: number | null; onAuthError: (e: unknown) => void }) {
  const [filters, setFilters] = useState(initialFilters);
  const [items, setItems] = useState<Item[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<number[]>([]);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [undo, setUndo] = useState<UndoInfo | null>(null);
  const [, setChangesKey] = useState(0);
  const [bulkStage, setBulkStage] = useState('');
  const [progress, setProgress] = useState<string | null>(null);
  const [bulkNote, setBulkNote] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get<{ items: Item[]; total: number }>('list', { ...filters, limit: PAGE, offset });
      setItems(r.items);
      setTotal(r.total);
      setError(null);
    } catch (err) {
      onAuthError(err);
      setError(err instanceof Error ? err.message : 'Liste okunamadı');
    } finally {
      setLoading(false);
    }
  }, [filters, offset, onAuthError]);

  useEffect(() => {
    void load();
  }, [load]);

  const set = (key: keyof ReturnType<typeof initialFilters>, value: string) => {
    setOffset(0);
    setFilters((f) => ({ ...f, [key]: value }));
  };

  const bulkAudit = async () => {
    setBulkBusy(true);
    setUndo(null);
    const batchId = newBatchId();
    let moved = 0;
    try {
      for (let i = 0; i < selected.length; i += 8) {
        const r = await api.post<{ undo: UndoInfo | null }>('audit', { ids: selected.slice(i, i + 8), batchId });
        moved += r.undo?.count ?? 0;
      }
      setSelected([]);
      await load();
    } catch (err) {
      onAuthError(err);
      setError(err instanceof Error ? err.message : 'İnceleme başarısız');
    } finally {
      // Yarıda kesilse bile o ana kadar değişenler geri alınabilir.
      if (moved) setUndo({ batchId, count: moved, label: 'Site incelemesi' });
      setChangesKey((k) => k + 1);
      setBulkBusy(false);
    }
  };

  /** Seçilenlere sırayla bir işlem uygular; hepsi aynı "geri al" kaydına yazılır. */
  const bulkRun = async (label: string, ids: number[], fn: (id: number, batchId: string) => Promise<{ undo?: UndoInfo | null } | unknown>, verb: string) => {
    if (!ids.length) return;
    setBulkBusy(true);
    setUndo(null);
    setBulkNote(null);
    const batchId = newBatchId();
    let count = 0;
    const r = await runEach(ids, 2, async (id) => {
      const out = (await fn(id, batchId)) as { undo?: UndoInfo | null } | undefined;
      count += out?.undo?.count ?? 0;
    }, (doneN) => setProgress(`${verb}: ${doneN}/${ids.length}`));
    r.errors.forEach(onAuthError);
    setProgress(null);
    setBulkNote(`${r.ok} işletme için ${label.toLocaleLowerCase('tr-TR')} tamam${r.errors.length ? `, ${r.errors.length} tanesinde hata: ${r.errors[0] instanceof Error ? r.errors[0].message : 'bilinmeyen'}` : ''}.`);
    if (count) setUndo({ batchId, count, label });
    setSelected([]);
    setChangesKey((k) => k + 1);
    setBulkBusy(false);
    await load();
  };

  const bulkStageChange = async () => {
    if (!bulkStage || !selected.length) return;
    setBulkBusy(true);
    setUndo(null);
    try {
      const r = await api.post<{ changed: number; undo: UndoInfo | null }>('bulkStage', { ids: selected, stage: bulkStage, batchId: newBatchId() });
      setBulkNote(`${r.changed} işletme “${STAGE_LABELS[bulkStage]}” aşamasına alındı.`);
      if (r.undo) setUndo({ ...r.undo, label: 'Toplu aşama değişikliği' });
      setSelected([]);
      setBulkStage('');
      await load();
    } catch (err) {
      onAuthError(err);
      setError(err instanceof Error ? err.message : 'Aşama değiştirilemedi');
    } finally {
      setChangesKey((k) => k + 1);
      setBulkBusy(false);
    }
  };

  /** Sitesi olup incelenmemiş tüm işletmeleri sırayla inceler; aşama değişmez, yalnızca Instagram ve e-posta bulunur. */
  const autoAudit = async () => {
    setBulkBusy(true);
    setBulkNote(null);
    try {
      const { ids, total: waiting } = await api.get<{ ids: number[]; total: number }>('pendingAudits', { limit: 200 });
      if (!ids.length) {
        setBulkNote('İncelenmeyi bekleyen site yok.');
        return;
      }
      let doneN = 0;
      let found = 0;
      for (let i = 0; i < ids.length; i += 4) {
        const r = await api.post<{ results: Array<{ ok: boolean }> }>('audit', { ids: ids.slice(i, i + 4), keepStage: true });
        doneN += r.results.length;
        found += r.results.filter((x) => x.ok).length;
        setProgress(`Siteler inceleniyor: ${doneN}/${ids.length}`);
      }
      setBulkNote(`${found} site incelendi; bulunan Instagram ve e-posta adresleri kaydedildi. Aşamalar değişmedi.${waiting > ids.length ? ` ${waiting - ids.length} site daha bekliyor, tekrar basabilirsiniz.` : ''}`);
      await load();
    } catch (err) {
      onAuthError(err);
      setError(err instanceof Error ? err.message : 'Otomatik inceleme durdu');
    } finally {
      setProgress(null);
      setBulkBusy(false);
    }
  };

  const exportCsv = async () => {
    try {
      await downloadCsv();
    } catch (err) {
      onAuthError(err);
      setError(err instanceof Error ? err.message : 'CSV indirilemedi');
    }
  };

  if (openId) {
    return <BusinessDetail id={openId} status={status} onBack={() => go('isletmeler')} onAuthError={onAuthError} />;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[16px] border border-[var(--color-border)] px-4 py-2 text-sm">
        <span className="text-[var(--color-muted)]">Yanlışlıkla bir aşama mı değişti ya da işletmeleri Yeni’ye mi döndürmek istiyorsun?</span>
        <Btn small onClick={() => go('geri')}>
          <RotateCcw className="h-3.5 w-3.5" /> Geri al sayfası
        </Btn>
      </div>
      <Card>
        <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-7">
          <TextInput placeholder="Ad, kategori, adres…" value={filters.q} onChange={(e) => set('q', e.target.value)} className="lg:col-span-2" />
          <Select value={filters.stage} onChange={(e) => set('stage', e.target.value)}>
            <option value="">Tüm aşamalar</option>
            {Object.entries(STAGE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
          <Select value={filters.channel} onChange={(e) => set('channel', e.target.value)}>
            <option value="">Tüm kanallar</option>
            {Object.entries(CHANNEL_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
          <Select value={filters.website} onChange={(e) => set('website', e.target.value)}>
            <option value="">Site: hepsi</option>
            <option value="yok">Sitesi yok</option>
            <option value="var">Sitesi var</option>
          </Select>
          <Select value={filters.sort} onChange={(e) => set('sort', e.target.value)}>
            <option value="skor">En yüksek fırsat</option>
            <option value="yorum">En çok yorum</option>
            <option value="takip">Takip tarihi</option>
            <option value="yeni">En yeni</option>
            <option value="ad">Ada göre</option>
          </Select>
          <Select value={filters.followUp} onChange={(e) => set('followUp', e.target.value)}>
            <option value="">Takip: hepsi</option>
            <option value="bugun">Bugün takip edilecek</option>
          </Select>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--color-muted)]">
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" checked={filters.hideClosed === '1'} onChange={(e) => set('hideClosed', e.target.checked ? '1' : '0')} />
            Kaybedilen ve istemeyenleri gizle
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <span>{total} işletme</span>
            <Btn small disabled={bulkBusy} onClick={() => void autoAudit()} title="Sitesi olup incelenmemiş işletmeleri sırayla inceler; aşamaları değiştirmez">
              Bekleyen siteleri otomatik incele
            </Btn>
            <Btn small onClick={exportCsv}>
              <Download className="h-3.5 w-3.5" /> CSV
            </Btn>
          </div>
        </div>
      </Card>

      {selected.length ? (
        <Card className="sticky top-2 z-10">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-medium text-[var(--color-ink)]">{selected.length} işletme seçili</span>
            <Btn small tone="primary" disabled={bulkBusy} onClick={bulkAudit}>
              Siteyi incele
            </Btn>
            <Btn small disabled={bulkBusy} onClick={() => void bulkRun('Detaylı arama', selected, (id) => api.post('deepSearch', { id }), 'Detaylı aranıyor')} title="Site, Instagram, e-posta ve görselleri ücretsiz yollarla daha derin arar">
              Detaylı ara
            </Btn>
            <Btn small disabled={bulkBusy} onClick={() => void bulkRun('Demo oluşturma', selected, (id, batchId) => api.post('demo', { id, batchId }), 'Demolar hazırlanıyor')}>
              Demo oluştur
            </Btn>
            <Btn small disabled={bulkBusy} onClick={() => void bulkRun('Mesaja hazırlama', selected, (id, batchId) => api.post('prepare', { id, batchId }), 'Hazırlanıyor')} title="Siteyi inceler, demoyu kurar ve mesaj taslağını yazar; hiçbir şey göndermez">
              Mesaja hazırla
            </Btn>
            <Select className="!h-8 !w-auto !py-0 text-xs" value={bulkStage} onChange={(e) => setBulkStage(e.target.value)} aria-label="Yeni aşama">
              <option value="">Aşamayı değiştir…</option>
              {Object.entries(STAGE_LABELS)
                .filter(([k]) => k !== 'ret')
                .map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
            </Select>
            {bulkStage ? (
              <Btn small disabled={bulkBusy} onClick={() => void bulkStageChange()}>
                Uygula
              </Btn>
            ) : null}
            <Btn small tone="ghost" disabled={bulkBusy} onClick={() => setSelected([])}>
              Seçimi temizle
            </Btn>
          </div>
        </Card>
      ) : null}
      {progress ? <Notice tone="info">{progress}</Notice> : null}
      {bulkNote ? <Notice tone="good">{bulkNote}</Notice> : null}
      {error ? <Notice tone="bad">{error}</Notice> : null}
      <UndoNotice
        undo={undo}
        onAuthError={onAuthError}
        onDone={async () => {
          setUndo(null);
          setChangesKey((k) => k + 1);
          await load();
        }}
      />

      {items.length ? (
        <div className="overflow-x-auto rounded-[22px] border border-[var(--color-border)] bg-[var(--color-surface)]">
          <table className="w-full min-w-[820px] text-sm">
            <thead className="text-left text-xs text-[var(--color-muted)]">
              <tr>
                <th className="w-8 px-3 py-3">
                  <input
                    type="checkbox"
                    aria-label="Hepsini seç"
                    checked={selected.length > 0 && selected.length === items.length}
                    onChange={(e) => setSelected(e.target.checked ? items.map((i) => i.id) : [])}
                  />
                </th>
                <th>İşletme</th>
                <th>Fırsat</th>
                <th>Google</th>
                <th>Site</th>
                <th>Kanal</th>
                <th>Aşama</th>
                <th>Demo</th>
              </tr>
            </thead>
            <tbody>
              {items.map((b) => (
                <tr key={b.id} className="cursor-pointer border-t border-[var(--color-border)] hover:bg-white/4" onClick={() => go('isletmeler', b.id)}>
                  <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      aria-label={`${b.name} seç`}
                      checked={selected.includes(b.id)}
                      onChange={(e) => setSelected((s) => (e.target.checked ? [...s, b.id] : s.filter((x) => x !== b.id)))}
                    />
                  </td>
                  <td className="py-2.5">
                    <div className="font-medium">{b.name}</div>
                    <div className="text-xs text-[var(--color-muted)]">
                      {[b.category, b.district].filter(Boolean).join(' · ')}
                    </div>
                  </td>
                  <td>
                    <ScorePill score={b.score} />
                  </td>
                  <td className="text-xs">{b.rating ? `${Number(b.rating).toFixed(1)}★ (${b.review_count ?? 0})` : '-'}</td>
                  <td>{b.website ? <Badge>var</Badge> : <Badge tone="warn">yok</Badge>}</td>
                  <td className="text-xs">
                    {b.channel ? CHANNEL_LABELS[b.channel] : '-'}
                    {b.channel_explore ? <span className="ml-1 text-[var(--color-accent)]">(deneme)</span> : null}
                  </td>
                  <td>
                    <Badge tone={b.stage === 'kazanildi' ? 'good' : b.stage === 'ret' || b.stage === 'kaybedildi' ? 'bad' : b.stage === 'yanit' || b.stage === 'gorusme' ? 'info' : 'neutral'}>
                      {STAGE_LABELS[b.stage] ?? b.stage}
                    </Badge>
                  </td>
                  <td className="text-xs">{b.demo_token ? `${b.demo_views ?? 0} görüntülenme` : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : loading ? (
        <p className="text-sm text-[var(--color-muted)]">Yükleniyor…</p>
      ) : (
        <Empty>Bu filtrelerle işletme yok. “Müşteri bul” sekmesinden arama yapın ya da elle ekleyin.</Empty>
      )}

      {total > PAGE ? (
        <div className="flex justify-center gap-2">
          <Btn small disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - PAGE))}>
            Önceki
          </Btn>
          <span className="self-center text-xs text-[var(--color-muted)]">
            {offset + 1}-{Math.min(offset + PAGE, total)} / {total}
          </span>
          <Btn small disabled={offset + PAGE >= total} onClick={() => setOffset(offset + PAGE)}>
            Sonraki
          </Btn>
        </div>
      ) : null}

    </div>
  );
}
