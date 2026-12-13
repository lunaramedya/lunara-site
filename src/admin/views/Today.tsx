// Günlük iş listesi: bugün yazılacak işletmeler ve takip günü gelenler. Sistem mesaj göndermez;
// taslağı hazırlar, siz Lunara Medya hesabından gönderip "Gönderdim" dersiniz.
import { useCallback, useEffect, useState } from 'react';
import { Copy, ExternalLink, Mail, MessageCircle, Sparkles } from 'lucide-react';
import { go } from '../AdminApp';
import { CHANNEL_LABELS, STAGE_LABELS, api, dateTr } from '../api';
import { Badge, Btn, Card, Empty, Notice, TextArea } from '../ui';
import { UndoNotice, newBatchId, type UndoInfo } from './UndoTools';
import { runEach } from './bulk';

type Draft = { id: number; channel: 'instagram' | 'email' | 'yuz_yuze'; step: number; subject: string | null; body: string; created_at: string };

type Item = {
  id: number;
  name: string;
  category: string | null;
  district: string | null;
  website: string | null;
  instagram: string | null;
  email: string | null;
  phone: string | null;
  score: number | null;
  stage: string;
  demo_token: string | null;
  demo_views: number | null;
  next_follow_up: string | null;
  sent_count: number;
  draft: Draft | null;
  demoUrl: string | null;
  nextStep: number;
};

type TodayData = { dailyTarget: number; sentToday: number; aiReady: boolean; items: Item[]; followUps: Item[] };

const STEP_LABELS: Record<number, string> = { 1: 'İlk mesaj', 2: '1. hatırlatma', 3: 'Son mesaj' };

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function openLink(item: Item, draft: Draft, body: string) {
  if (draft.channel === 'instagram' && item.instagram) return `https://ig.me/m/${encodeURIComponent(item.instagram)}`;
  if (draft.channel === 'email' && item.email) {
    return `mailto:${item.email}?subject=${encodeURIComponent(draft.subject ?? '')}&body=${encodeURIComponent(body)}`;
  }
  return null;
}

function Row({
  item,
  onPrepare,
  onSent,
  busy,
  onAuthError,
}: {
  item: Item;
  onPrepare: (id: number) => Promise<void>;
  onSent: (item: Item, draft: Draft, body: string) => Promise<void>;
  busy: boolean;
  onAuthError: (e: unknown) => void;
}) {
  const draft = item.draft && item.draft.step === item.nextStep ? item.draft : null;
  const [body, setBody] = useState(draft?.body ?? '');
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  useEffect(() => setBody(draft?.body ?? ''), [draft?.id, draft?.body]);
  const link = draft ? openLink(item, draft, body) : null;

  return (
    <div className="rounded-[18px] border border-[var(--color-border)] bg-white/3 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <button className="font-semibold hover:text-[var(--color-primary)]" onClick={() => go('isletmeler', item.id)}>
            {item.name}
          </button>
          <div className="mt-1 flex flex-wrap gap-1.5 text-xs">
            {item.category ? <Badge>{item.category}</Badge> : null}
            {item.district ? <Badge>{item.district}</Badge> : null}
            <Badge tone="info">{STAGE_LABELS[item.stage] ?? item.stage}</Badge>
            <Badge>{STEP_LABELS[item.nextStep]}</Badge>
            {item.demo_views ? <Badge tone="good">Demo {item.demo_views} kez açıldı</Badge> : null}
            {item.next_follow_up ? <Badge tone="warn">Takip {dateTr(item.next_follow_up)}</Badge> : null}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {item.demoUrl ? (
            <a href={`${item.demoUrl}?onizleme=1`} target="_blank" rel="noreferrer">
              <Btn small type="button">
                <ExternalLink className="h-3.5 w-3.5" /> Demoya bak
              </Btn>
            </a>
          ) : null}
          {draft ? (
            <Btn small onClick={() => setOpen((v) => !v)}>
              {open ? 'Mesajı gizle' : 'Mesajı göster'}
            </Btn>
          ) : (
            <Btn small tone="primary" disabled={busy} onClick={() => void onPrepare(item.id)}>
              {busy ? 'Hazırlanıyor…' : 'Hazırla'}
            </Btn>
          )}
        </div>
      </div>

      {draft && open ? (
        <div className="mt-3 space-y-2">
          <div className="text-xs text-[var(--color-muted)]">
            {CHANNEL_LABELS[draft.channel]}
            {draft.channel === 'email' && draft.subject ? ` · Konu: ${draft.subject}` : ''}
          </div>
          <TextArea value={body} onChange={(e) => setBody(e.target.value)} className="min-h-[160px]" />
          {note ? <Notice tone="warn">{note}</Notice> : null}
          <div className="flex flex-wrap gap-2">
            <Btn
              small
              onClick={async () => {
                const ok = await copyText(`${draft.channel === 'email' && draft.subject ? `${draft.subject}\n\n` : ''}${body}`);
                setNote(ok ? null : 'Kopyalanamadı, metni elle seçin.');
              }}
            >
              <Copy className="h-3.5 w-3.5" /> Kopyala
            </Btn>
            {link ? (
              <a href={link} target="_blank" rel="noreferrer">
                <Btn small type="button">
                  {draft.channel === 'instagram' ? <MessageCircle className="h-3.5 w-3.5" /> : <Mail className="h-3.5 w-3.5" />}
                  {draft.channel === 'instagram' ? 'Instagram’da aç' : 'E-postada aç'}
                </Btn>
              </a>
            ) : null}
            <Btn
              small
              tone="primary"
              disabled={busy}
              onClick={async () => {
                try {
                  await onSent(item, draft, body);
                } catch (err) {
                  onAuthError(err);
                  setNote(err instanceof Error ? err.message : 'İşaretlenemedi');
                }
              }}
            >
              Gönderdim
            </Btn>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function Today({ onAuthError }: { onAuthError: (e: unknown) => void }) {
  const [data, setData] = useState<TodayData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [progress, setProgress] = useState<string | null>(null);
  const [undo, setUndo] = useState<UndoInfo | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await api.get<TodayData>('today'));
      setError(null);
    } catch (err) {
      onAuthError(err);
      setError(err instanceof Error ? err.message : 'Liste yüklenemedi');
    }
  }, [onAuthError]);

  useEffect(() => {
    void load();
  }, [load]);

  const prepareOne = async (id: number) => {
    setBusyId(id);
    try {
      const r = await api.post<{ warnings: string[]; undo: UndoInfo | null; name: string }>('prepare', { id });
      if (r.undo) setUndo({ ...r.undo, label: 'Hazırlama' });
      setInfo(r.warnings.length ? `${r.name}: ${r.warnings.join(' ')}` : null);
      await load();
    } catch (err) {
      onAuthError(err);
      setError(err instanceof Error ? err.message : 'Hazırlanamadı');
    } finally {
      setBusyId(null);
    }
  };

  const prepareAll = async (items: Item[]) => {
    const todo = items.filter((i) => !(i.draft && i.draft.step === i.nextStep));
    if (!todo.length) return;
    setBulkBusy(true);
    const batchId = newBatchId();
    let undoCount = 0;
    const r = await runEach(
      todo,
      2,
      async (i) => {
        const res = await api.post<{ undo: UndoInfo | null }>('prepare', { id: i.id, batchId });
        undoCount += res.undo?.count ?? 0;
      },
      (done) => setProgress(`${done}/${todo.length} işletme hazırlandı`),
    );
    setProgress(null);
    setBulkBusy(false);
    if (undoCount) setUndo({ batchId, count: undoCount, label: 'Toplu hazırlama' });
    setInfo(r.errors.length ? `${r.ok} işletme hazırlandı, ${r.errors.length} işletmede hata oldu: ${r.errors.slice(0, 2).join(' · ')}` : `${r.ok} işletme hazırlandı.`);
    await load();
  };

  const markSent = async (item: Item, draft: Draft, body: string) => {
    const r = await api.post<{ undo: UndoInfo | null }>('outreachUpdate', { id: draft.id, body: body !== draft.body ? body : undefined, markSent: true });
    if (r.undo) setUndo({ ...r.undo, label: `${item.name} gönderildi` });
    setInfo(`${item.name} gönderildi olarak işaretlendi.`);
    await load();
  };

  if (!data) return error ? <Notice tone="bad">{error}</Notice> : <Empty>Yükleniyor…</Empty>;

  const left = Math.max(data.dailyTarget - data.sentToday, 0);

  return (
    <div className="space-y-5">
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="font-display text-2xl font-semibold">
              {data.sentToday} / {data.dailyTarget}
            </div>
            <div className="text-xs text-[var(--color-muted)]">Bugün gönderilen / günlük hedef{left ? ` · ${left} mesaj kaldı` : ' · hedef tamam'}</div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {data.aiReady ? (
              <Badge tone="good">
                <Sparkles className="mr-1 h-3 w-3" /> Yapay zekâ taslakları açık
              </Badge>
            ) : (
              <Badge>Taslaklar şablonla yazılıyor</Badge>
            )}
            <Btn tone="primary" small disabled={bulkBusy || !data.items.length} onClick={() => void prepareAll(data.items)}>
              {bulkBusy ? 'Hazırlanıyor…' : 'Hepsini hazırla'}
            </Btn>
          </div>
        </div>
        <p className="mt-3 text-xs text-[var(--color-muted)]">
          “Hazırla” siteyi inceler, demoyu kurar ve kişiye özel taslağı yazar. Hiçbir mesaj otomatik gitmez: taslağı okuyun, Lunara Medya hesabından gönderin, sonra “Gönderdim” deyin.
        </p>
      </Card>

      {progress ? <Notice tone="info">{progress}</Notice> : null}
      {info ? <Notice tone="info">{info}</Notice> : null}
      {error ? <Notice tone="bad">{error}</Notice> : null}
      <UndoNotice undo={undo} onDone={load} onAuthError={onAuthError} />

      <Card title={`Takip günü gelenler (${data.followUps.length})`}>
        {data.followUps.length ? (
          <div className="space-y-3">
            {data.followUps.map((i) => (
              <Row key={i.id} item={i} busy={busyId === i.id || bulkBusy} onPrepare={prepareOne} onSent={markSent} onAuthError={onAuthError} />
            ))}
          </div>
        ) : (
          <Empty>Bugün takip edilecek işletme yok.</Empty>
        )}
      </Card>

      <Card title={`Bugün yazılacaklar (${data.items.length})`}>
        {data.items.length ? (
          <div className="space-y-3">
            {data.items.map((i) => (
              <Row key={i.id} item={i} busy={busyId === i.id || bulkBusy} onPrepare={prepareOne} onSent={markSent} onAuthError={onAuthError} />
            ))}
          </div>
        ) : (
          <Empty>Yazılacak yeni işletme kalmadı. “Müşteri bul”dan yeni arama yapabilirsiniz.</Empty>
        )}
      </Card>
    </div>
  );
}
