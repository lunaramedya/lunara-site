// Özet sayfasındaki iki kart: demoyu yeni açan işletmeler ve hangi sektör, semt ve kanalın işe yaradığı.
import { useCallback, useEffect, useState } from 'react';
import { Eye } from 'lucide-react';
import { go } from '../AdminApp';
import { STAGE_LABELS, api, dateTr } from '../api';
import { Badge, Btn, Card, Empty, Notice } from '../ui';

type Alert = { id: number; name: string; category: string | null; district: string | null; phone: string | null; instagram: string | null; stage: string; demo_views: number; demo_alert_at: string };

/** Demo linkini açan ve henüz "gördüm" denmemiş işletmeler. Sıcak müşteri: hemen dönüş yapılmalı. */
export function DemoAlertsCard({ onAuthError, onCount }: { onAuthError: (e: unknown) => void; onCount?: (n: number) => void }) {
  const [items, setItems] = useState<Alert[] | null>(null);
  const load = useCallback(async () => {
    try {
      const r = await api.get<{ items: Alert[] }>('demoAlerts');
      setItems(r.items);
      onCount?.(r.items.length);
    } catch (err) {
      onAuthError(err);
    }
  }, [onAuthError, onCount]);
  useEffect(() => {
    void load();
  }, [load]);
  const seen = async (body: Record<string, unknown>) => {
    try {
      await api.post('demoAlertSeen', body);
      await load();
    } catch (err) {
      onAuthError(err);
    }
  };
  if (!items?.length) return null;
  return (
    <Notice tone="good">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 font-semibold">
          <Eye className="h-4 w-4" /> {items.length} işletme demosunu açtı. Şimdi yazmak için iyi bir an.
        </span>
        <Btn small tone="ghost" onClick={() => void seen({ all: true })}>
          Hepsini gördüm
        </Btn>
      </div>
      <ul className="mt-2 divide-y divide-emerald-200/10">
        {items.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <button className="text-left hover:underline" onClick={() => go('isletmeler', a.id)}>
              <span className="font-semibold">{a.name}</span>
              <span className="ml-2 text-xs opacity-80">
                {[a.category, a.district].filter(Boolean).join(' · ')} · {dateTr(a.demo_alert_at, true)} · {a.demo_views} kez açıldı
              </span>
            </button>
            <div className="flex items-center gap-2">
              <Badge>{STAGE_LABELS[a.stage] ?? a.stage}</Badge>
              <Btn small tone="ghost" onClick={() => void seen({ id: a.id })}>
                Gördüm
              </Btn>
            </div>
          </li>
        ))}
      </ul>
    </Notice>
  );
}

type Agg = { key: string; gonderilen: number; yanit: number; gorusme: number; kazanilan: number; demoAcan: number };
type Report = { total: number; sektor: Agg[]; semt: Agg[]; kanal: Agg[] };

const pct = (a: number, b: number) => (b ? `%${Math.round((a / b) * 100)}` : '-');

function Table({ rows, label }: { rows: Agg[]; label: string }) {
  if (!rows.length) return <Empty>Veri yok.</Empty>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-left text-xs text-[var(--color-muted)]">
          <tr>
            <th className="py-2 pr-3 font-medium">{label}</th>
            <th className="py-2 pr-3 text-right font-medium">Mesaj</th>
            <th className="py-2 pr-3 text-right font-medium">Demo açan</th>
            <th className="py-2 pr-3 text-right font-medium">Yanıt</th>
            <th className="py-2 pr-3 text-right font-medium">Görüşme</th>
            <th className="py-2 text-right font-medium">Kazanılan</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border)]">
          {rows.map((r) => (
            <tr key={r.key}>
              <td className="py-2 pr-3">{r.key}</td>
              <td className="py-2 pr-3 text-right">{r.gonderilen}</td>
              <td className="py-2 pr-3 text-right">{pct(r.demoAcan, r.gonderilen)}</td>
              <td className="py-2 pr-3 text-right">{pct(r.yanit, r.gonderilen)}</td>
              <td className="py-2 pr-3 text-right">{pct(r.gorusme, r.gonderilen)}</td>
              <td className="py-2 text-right">{r.kazanilan}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Sektöre, semte ve kanala göre ilk mesajların sonuçları. */
export function ReportCard({ onAuthError }: { onAuthError: (e: unknown) => void }) {
  const [data, setData] = useState<Report | null>(null);
  const [view, setView] = useState<'sektor' | 'semt' | 'kanal'>('sektor');
  useEffect(() => {
    api
      .get<Report>('report')
      .then(setData)
      .catch(onAuthError);
  }, [onAuthError]);
  if (!data) return null;
  const tabs: Array<[typeof view, string]> = [
    ['sektor', 'Sektör'],
    ['semt', 'Semt'],
    ['kanal', 'Kanal'],
  ];
  return (
    <Card
      title="Ne işe yarıyor?"
      action={
        <div className="flex gap-1">
          {tabs.map(([k, l]) => (
            <Btn key={k} small tone={view === k ? 'primary' : 'ghost'} onClick={() => setView(k)}>
              {l}
            </Btn>
          ))}
        </div>
      }
    >
      {data.total ? (
        <>
          <Table rows={data[view]} label={tabs.find(([k]) => k === view)?.[1] ?? ''} />
          <p className="mt-3 text-[11px] text-[var(--color-muted)]">
            {data.total} ilk mesaja göre. Oranlar, mesajın sonucunu girdiğiniz işletmelerden hesaplanır; sonuç girmeyi unutmayın.
          </p>
        </>
      ) : (
        <Empty>İlk mesajlar gönderilip sonuçları girildikçe burada hangi sektör ve semtin daha çok dönüş verdiği görünecek.</Empty>
      )}
    </Card>
  );
}
