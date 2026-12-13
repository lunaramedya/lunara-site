import { useEffect, useState } from 'react';
import type { Status } from '../AdminApp';
import { go } from '../AdminApp';
import { CHANNEL_LABELS, STAGE_LABELS, api, dateTr, tl } from '../api';
import { Badge, Card, Empty, Notice } from '../ui';
import { DemoAlertsCard, ReportCard } from './Insights';

type DashboardData = {
  dailyTarget: number;
  stages: Record<string, number>;
  sentToday: Record<string, number>;
  sentDaily: Array<{ day: string; n: number }>;
  followUps: Array<{ id: number; name: string; stage: string; next_follow_up: string }>;
  demoViews: Array<{ id: number; name: string; demo_views: number; demo_last_viewed_at: string }>;
  channelStats: Array<{ channel: string; chosen_by: string; gonderilen: number; yanit: number; gorusme: number; kazanilan: number }>;
  totals: { isletme?: number; sitesiz?: number; demolu?: number };
  revenue: { kurulum?: number; aylik?: number; musteri?: number };
  recent: Array<{ kind: string; detail: Record<string, unknown> | null; created_at: string; name: string | null; business_id: number | null }>;
  complianceGaps: string[];
};

const ACTIVITY_LABELS: Record<string, string> = {
  arama: 'Arama yapıldı',
  eklendi: 'Elle eklendi',
  site_incelendi: 'Site incelendi',
  instagram: 'Instagram verisi alındı',
  demo: 'Demo hazırlandı',
  taslak: 'Mesaj taslağı hazırlandı',
  demo_acildi: 'Demo açıldı',
  birlestirildi: 'Kopya kayıtla birleştirildi',
  geri_alindi: 'İşlem geri alındı',
  gonderildi: 'Gönderildi olarak işaretlendi',
  sonuc: 'Sonuç girildi',
  ret: 'İletişim istemedi',
  guncellendi: 'Bilgi güncellendi',
  ayarlar: 'Ayarlar değişti',
};

function Stat({ label, value, hint }: { label: string; value: string | number; hint?: string }) {
  return (
    <div className="rounded-[18px] border border-[var(--color-border)] bg-white/4 p-4">
      <div className="text-xs text-[var(--color-muted)]">{label}</div>
      <div className="font-display mt-1 text-2xl font-semibold">{value}</div>
      {hint ? <div className="mt-1 text-[11px] text-[var(--color-muted)]">{hint}</div> : null}
    </div>
  );
}

export function Dashboard({ status, onAuthError }: { status: Status | null; onAuthError: (e: unknown) => void }) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get<DashboardData>('dashboard')
      .then(setData)
      .catch((err) => {
        onAuthError(err);
        setError(err instanceof Error ? err.message : 'Özet okunamadı');
      });
  }, [onAuthError]);

  if (error) return <Notice tone="bad">{error}</Notice>;
  if (!data) return <p className="text-sm text-[var(--color-muted)]">Yükleniyor…</p>;

  const sentToday = Object.values(data.sentToday).reduce((a, b) => a + b, 0);
  const pct = Math.min(100, Math.round((sentToday / Math.max(data.dailyTarget, 1)) * 100));
  const maxDay = Math.max(1, ...data.sentDaily.map((d) => d.n));
  const pipeline = ['yeni', 'incelendi', 'demo_hazir', 'iletildi', 'yanit', 'gorusme', 'teklif', 'kazanildi'];

  return (
    <div className="space-y-5">
      <DemoAlertsCard onAuthError={onAuthError} />
      {data.complianceGaps.length ? (
        <Notice tone="warn">
          Ticari e-posta için eksik bilgiler: {data.complianceGaps.join(', ')}. Şirket kurulunca Ayarlar’dan doldurun; o zamana kadar e-posta taslakları uyarıyla hazırlanır.
        </Notice>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <div className="text-xs text-[var(--color-muted)]">Bugün gönderilen</div>
          <div className="font-display mt-1 text-2xl font-semibold">
            {sentToday} <span className="text-base text-[var(--color-muted)]">/ {data.dailyTarget}</span>
          </div>
          <div className="mt-3 h-2 rounded-full bg-white/8">
            <div className="h-2 rounded-full bg-[linear-gradient(90deg,var(--color-primary),var(--color-accent))]" style={{ width: `${pct}%` }} />
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {Object.entries(data.sentToday).map(([ch, n]) => (
              <Badge key={ch}>
                {CHANNEL_LABELS[ch] ?? ch}: {n}
              </Badge>
            ))}
          </div>
        </Card>
        <Stat label="Listedeki işletme" value={data.totals.isletme ?? 0} hint={`${data.totals.sitesiz ?? 0} tanesinin sitesi yok, ${data.totals.demolu ?? 0} demo hazır`} />
        <Stat label="Kazanılan müşteri" value={data.revenue.musteri ?? 0} hint={`Kurulum toplamı ${tl(data.revenue.kurulum)}`} />
        <Stat label="Aylık tekrarlayan gelir" value={tl(data.revenue.aylik)} hint="Kazanıldı aşamasındaki aylık ücretler" />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card title="Satış hunisi" className="lg:col-span-2">
          <div className="space-y-2">
            {pipeline.map((stage) => {
              const n = data.stages[stage] ?? 0;
              const max = Math.max(1, ...pipeline.map((s) => data.stages[s] ?? 0));
              return (
                <button key={stage} className="flex w-full items-center gap-3 text-left" onClick={() => { window.location.hash = `#/admin/isletmeler?stage=${stage}`; }}>
                  <span className="w-28 shrink-0 text-xs text-[var(--color-muted)]">{STAGE_LABELS[stage]}</span>
                  <span className="h-6 flex-1 rounded-full bg-white/5">
                    <span className="block h-6 rounded-full bg-[var(--color-indigo)]/60" style={{ width: `${(n / max) * 100}%`, minWidth: n ? 24 : 0 }} />
                  </span>
                  <span className="w-10 text-right text-sm font-semibold">{n}</span>
                </button>
              );
            })}
          </div>
        </Card>
        <Card title="Son 14 gün gönderim">
          {data.sentDaily.length ? (
            <div className="flex h-36 items-end gap-1">
              {data.sentDaily.map((d) => (
                <div key={String(d.day)} className="flex flex-1 flex-col items-center gap-1" title={`${dateTr(String(d.day))}: ${d.n}`}>
                  <div className="w-full rounded-t bg-[var(--color-primary)]/70" style={{ height: `${(d.n / maxDay) * 120}px` }} />
                  <span className="text-[9px] text-[var(--color-muted)]">{new Date(d.day).getDate()}</span>
                </div>
              ))}
            </div>
          ) : (
            <Empty>Henüz gönderim yok.</Empty>
          )}
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="Bugün takip edilecekler" action={<Badge tone={data.followUps.length ? 'warn' : 'neutral'}>{data.followUps.length}</Badge>}>
          {data.followUps.length ? (
            <ul className="divide-y divide-[var(--color-border)]">
              {data.followUps.map((f) => (
                <li key={f.id}>
                  <button className="flex w-full items-center justify-between py-2 text-left text-sm hover:text-[var(--color-primary)]" onClick={() => go('isletmeler', f.id)}>
                    <span>{f.name}</span>
                    <span className="text-xs text-[var(--color-muted)]">
                      {STAGE_LABELS[f.stage]} · {dateTr(f.next_follow_up)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Bugün için takip yok.</Empty>
          )}
        </Card>
        <Card title="Demosunu açanlar (7 gün)">
          {data.demoViews.length ? (
            <ul className="divide-y divide-[var(--color-border)]">
              {data.demoViews.map((d) => (
                <li key={d.id}>
                  <button className="flex w-full items-center justify-between py-2 text-left text-sm hover:text-[var(--color-primary)]" onClick={() => go('isletmeler', d.id)}>
                    <span>{d.name}</span>
                    <span className="text-xs text-[var(--color-muted)]">
                      {d.demo_views} kez · {dateTr(d.demo_last_viewed_at, true)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <Empty>Henüz demo açılmadı. Demoyu açan işletme sıcak adaydır, aynı gün dönün.</Empty>
          )}
        </Card>
      </div>

      <Card title="Hangi kanal işe yarıyor?">
        {data.channelStats.length ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-[var(--color-muted)]">
                <tr>
                  <th className="py-2">Kanal</th>
                  <th>Seçim</th>
                  <th>İlk mesaj</th>
                  <th>Yanıt oranı</th>
                  <th>Görüşme</th>
                  <th>Kazanılan</th>
                </tr>
              </thead>
              <tbody>
                {data.channelStats.map((c) => (
                  <tr key={`${c.channel}-${c.chosen_by}`} className="border-t border-[var(--color-border)]">
                    <td className="py-2">{CHANNEL_LABELS[c.channel] ?? c.channel}</td>
                    <td>{c.chosen_by === 'kesif' ? 'Deneme (keşif)' : c.chosen_by === 'elle' ? 'Elle' : 'Kural'}</td>
                    <td>{c.gonderilen}</td>
                    <td>{c.gonderilen ? `%${Math.round((c.yanit / c.gonderilen) * 100)}` : '-'}</td>
                    <td>{c.gorusme}</td>
                    <td>{c.kazanilan}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-xs text-[var(--color-muted)]">
              Her kanalda en az 30-40 ilk mesaj birikmeden oranlara güvenmeyin. "Deneme" satırları, sistemin kuralın dışında kasıtlı denediği mesajlardır; kuralın doğru olup olmadığını bunlar gösterir.
            </p>
          </div>
        ) : (
          <Empty>Gönderilen mesajlara sonuç girdikçe burada kanal başarısı çıkar.</Empty>
        )}
      </Card>

      <ReportCard onAuthError={onAuthError} />

      <Card title="Son hareketler">
        {data.recent.length ? (
          <ul className="space-y-1 text-sm">
            {data.recent.map((r, i) => (
              <li key={i} className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--color-border)] py-1.5 last:border-0">
                <span>
                  {ACTIVITY_LABELS[r.kind] ?? r.kind}
                  {r.name ? (
                    <button className="ml-2 text-[var(--color-primary)] hover:underline" onClick={() => r.business_id && go('isletmeler', r.business_id)}>
                      {r.name}
                    </button>
                  ) : null}
                </span>
                <span className="text-xs text-[var(--color-muted)]">{dateTr(r.created_at, true)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Henüz hareket yok. “Müşteri bul” sekmesinden ilk aramayı yapın.</Empty>
        )}
      </Card>
      {status ? (
        <p className="text-xs text-[var(--color-muted)]">
          Bu ay ücretsiz Google kotası: {(status.quota?.skus ?? []).map((q) => `${q.label} ${q.used}/${q.cap}`).join(', ') || 'bilinmiyor'}. Bugünkü kullanım: Google arama {status.usage.places_arama ?? 0}/{status.settings.discovery.dailyPlacesLimit}, ayrıntı {status.usage.places_ayrinti ?? 0}, site incelemesi {status.usage.site_inceleme ?? 0}/
          {status.settings.discovery.dailyAuditLimit}, yapay zekâ taslağı {status.usage.ai_taslak ?? 0}/{status.settings.ai.dailyLimit}.
        </p>
      ) : null}
    </div>
  );
}
