import { useEffect, useState } from 'react';
import { api, dateTr } from '../api';
import { Card, Empty, Notice } from '../ui';

type Contact = {
  id: number;
  name: string;
  company: string | null;
  phone: string | null;
  email: string | null;
  instagram: string | null;
  sector: string | null;
  interested_service: string | null;
  monthly_ad_budget: string | null;
  primary_goal: string | null;
  message: string | null;
  created_at: string;
};
type Lead = { id: number; name: string; phone: string; service: string | null; plan_name: string | null; plan_price: string | null; source: string | null; created_at: string };

export function InboxView({ onAuthError }: { onAuthError: (e: unknown) => void }) {
  const [data, setData] = useState<{ contacts: Contact[]; leads: Lead[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    api
      .get<{ contacts: Contact[]; leads: Lead[] }>('inbox')
      .then(setData)
      .catch((err) => {
        onAuthError(err);
        setError(err instanceof Error ? err.message : 'Okunamadı');
      });
  }, [onAuthError]);
  if (error) return <Notice tone="bad">{error}</Notice>;
  if (!data) return <p className="text-sm text-[var(--color-muted)]">Yükleniyor…</p>;
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Card title={`“Beni arayın” talepleri (${data.leads.length})`}>
        {data.leads.length ? (
          <ul className="divide-y divide-[var(--color-border)] text-sm">
            {data.leads.map((l) => (
              <li key={l.id} className="py-2.5">
                <div className="flex justify-between gap-2">
                  <span className="font-medium">{l.name}</span>
                  <span className="text-xs text-[var(--color-muted)]">{dateTr(l.created_at, true)}</span>
                </div>
                <div className="text-xs text-[var(--color-muted)]">
                  <a className="text-[var(--color-primary)]" href={`tel:${l.phone.replace(/[^\d+]/g, '')}`}>
                    {l.phone}
                  </a>
                  {l.service ? ` · ${l.service}` : ''}
                  {l.plan_name ? ` · ${l.plan_name}` : ''}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Henüz talep yok.</Empty>
        )}
      </Card>
      <Card title={`İletişim formu (${data.contacts.length})`}>
        {data.contacts.length ? (
          <ul className="divide-y divide-[var(--color-border)] text-sm">
            {data.contacts.map((c) => (
              <li key={c.id} className="py-2.5">
                <div className="flex justify-between gap-2">
                  <span className="font-medium">
                    {c.name}
                    {c.company ? <span className="text-[var(--color-muted)]"> · {c.company}</span> : null}
                  </span>
                  <span className="text-xs text-[var(--color-muted)]">{dateTr(c.created_at, true)}</span>
                </div>
                <div className="text-xs text-[var(--color-muted)]">{[c.phone, c.email, c.instagram, c.sector, c.interested_service, c.monthly_ad_budget].filter(Boolean).join(' · ')}</div>
                {c.message ? <p className="mt-1 whitespace-pre-wrap text-sm">{c.message}</p> : null}
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Henüz mesaj yok.</Empty>
        )}
      </Card>
    </div>
  );
}
