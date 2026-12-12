import { useEffect, useState } from 'react';
import { api, dateTr } from '../api';
import { Btn, Card, Empty, Field, TextInput } from '../ui';

type Row = { id: number; name: string | null; email: string | null; instagram: string | null; phone: string | null; reason: string | null; created_at: string };

export function Suppression({ onAuthError }: { onAuthError: (e: unknown) => void }) {
  const [items, setItems] = useState<Row[]>([]);
  const [form, setForm] = useState({ email: '', instagram: '', phone: '', reason: '' });
  const load = () =>
    api
      .get<{ items: Row[] }>('suppressionList')
      .then((r) => setItems(r.items))
      .catch(onAuthError);
  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className="grid gap-5 lg:grid-cols-3">
      <Card title="Ret listesi" className="lg:col-span-2">
        <p className="mb-4 text-sm text-[var(--color-muted)]">
          Buradaki kişi ve işletmelere hiçbir kanaldan mesaj hazırlanmaz. Ret linkine basan, “RET” yazan ya da “yazmayın” diyen herkes buraya düşer. Kayıtlar silinmez; yasal olarak ret kaydını saklamak gerekir.
        </p>
        {items.length ? (
          <ul className="divide-y divide-[var(--color-border)] text-sm">
            {items.map((r) => (
              <li key={r.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span>{[r.name, r.email, r.instagram ? `@${r.instagram}` : null, r.phone].filter(Boolean).join(' · ')}</span>
                <span className="text-xs text-[var(--color-muted)]">
                  {r.reason} · {dateTr(r.created_at, true)}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Ret listesi boş.</Empty>
        )}
      </Card>
      <Card title="Elle ekle">
        <div className="space-y-3">
          <Field label="E-posta"><TextInput value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <Field label="Instagram"><TextInput value={form.instagram} onChange={(e) => setForm({ ...form, instagram: e.target.value })} /></Field>
          <Field label="Telefon"><TextInput value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          <Field label="Not"><TextInput value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></Field>
          <Btn
            disabled={!form.email && !form.instagram && !form.phone}
            onClick={async () => {
              try {
                await api.post('suppress', form);
                setForm({ email: '', instagram: '', phone: '', reason: '' });
                await load();
              } catch (err) {
                onAuthError(err);
              }
            }}
          >
            Ret listesine ekle
          </Btn>
        </div>
      </Card>
    </div>
  );
}
