// "Geri al" sayfası: son işlemleri geri alma, Yeni'ye döndürme ve birleştirmeleri geri alma tek yerde.
import { useState } from 'react';
import { AuditRecoveryCard, RecentChangesCard } from './UndoTools';
import { DuplicatesCard } from './Duplicates';

export function UndoView({ onAuthError }: { onAuthError: (e: unknown) => void }) {
  const [key, setKey] = useState(0);
  const bump = () => setKey((k) => k + 1);
  return (
    <div className="space-y-6">
      <AuditRecoveryCard autoLoad onChanged={bump} onAuthError={onAuthError} />
      <RecentChangesCard refreshKey={key} onChanged={bump} onAuthError={onAuthError} />
      <DuplicatesCard onChanged={bump} onAuthError={onAuthError} />
    </div>
  );
}
