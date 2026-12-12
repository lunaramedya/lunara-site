import { useCallback, useEffect, useState } from 'react';
import { BarChart3, Inbox, ListChecks, LogOut, Search, Settings as SettingsIcon, ShieldOff } from 'lucide-react';
import { Logo } from '../components/common/Logo';
import { cn } from '../utils/cn';
import { AuthError, api, getToken, login, logout } from './api';
import { Btn, Card, Field, Notice, TextInput } from './ui';
import { Dashboard } from './views/Dashboard';
import { Finder } from './views/Finder';
import { Businesses } from './views/Businesses';
import { InboxView } from './views/InboxView';
import { SettingsView } from './views/SettingsView';
import { Suppression } from './views/Suppression';

export type Status = {
  config: { places: boolean; instagram: boolean; ai: boolean; passwordHashed: boolean };
  settings: import('./views/SettingsView').HunterSettings;
  complianceGaps: string[];
  usage: Record<string, number>;
};

type Tab = 'ozet' | 'bul' | 'isletmeler' | 'talepler' | 'ayarlar' | 'ret';

const TABS: Array<{ id: Tab; label: string; icon: typeof Search }> = [
  { id: 'ozet', label: 'Özet', icon: BarChart3 },
  { id: 'bul', label: 'Müşteri bul', icon: Search },
  { id: 'isletmeler', label: 'İşletmeler', icon: ListChecks },
  { id: 'talepler', label: 'Gelen talepler', icon: Inbox },
  { id: 'ayarlar', label: 'Ayarlar', icon: SettingsIcon },
  { id: 'ret', label: 'Ret listesi', icon: ShieldOff },
];

function readTab(): { tab: Tab; id: number | null } {
  const parts = window.location.hash.split('?')[0].replace(/^#\/admin\/?/, '').split('/');
  const tab = (TABS.find((t) => t.id === parts[0])?.id ?? 'ozet') as Tab;
  const id = parts[1] ? Number(parts[1]) : null;
  return { tab, id: Number.isFinite(id) ? id : null };
}

export function go(tab: Tab, id?: number | null) {
  window.location.hash = `#/admin/${tab}${id ? `/${id}` : ''}`;
}

function LoginScreen({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div className="grid min-h-screen place-items-center bg-[var(--color-bg)] px-4">
      <Card className="w-full max-w-sm">
        <div className="mb-6 flex justify-center">
          <Logo />
        </div>
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError(null);
            try {
              await login(password);
              setPassword('');
              onDone();
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Giriş başarısız');
            } finally {
              setBusy(false);
            }
          }}
        >
          <Field label="Yönetici şifresi">
            <TextInput type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus />
          </Field>
          {error ? <Notice tone="bad">{error}</Notice> : null}
          <Btn tone="primary" className="w-full" disabled={busy || !password}>
            {busy ? 'Kontrol ediliyor…' : 'Giriş yap'}
          </Btn>
          <p className="text-center text-[11px] text-[var(--color-muted)]">Bu alan yalnızca Lunara Medya ekibi içindir.</p>
        </form>
      </Card>
    </div>
  );
}

export default function AdminApp() {
  const [authed, setAuthed] = useState(Boolean(getToken()));
  const [route, setRoute] = useState(readTab);
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onHash = () => setRoute(readTab());
    window.addEventListener('hashchange', onHash);
    document.title = 'Lunara Medya · Yönetim';
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => {
      window.removeEventListener('hashchange', onHash);
      meta.remove();
    };
  }, []);

  const refreshStatus = useCallback(async () => {
    try {
      setStatus(await api.get<Status>('status'));
      setError(null);
    } catch (err) {
      if (err instanceof AuthError) setAuthed(false);
      else setError(err instanceof Error ? err.message : 'Durum okunamadı');
    }
  }, []);

  useEffect(() => {
    if (authed) void refreshStatus();
  }, [authed, refreshStatus]);

  const onAuthError = useCallback((err: unknown) => {
    if (err instanceof AuthError) setAuthed(false);
  }, []);

  if (!authed) return <LoginScreen onDone={() => setAuthed(true)} />;

  return (
    <div className="min-h-screen bg-[var(--color-bg)] text-[var(--color-ink)]">
      <header className="sticky top-0 z-30 border-b border-[var(--color-border)] bg-[var(--color-bg)]/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
          <a href="#/admin/ozet" aria-label="Özet">
            <Logo />
          </a>
          <nav className="flex flex-1 gap-1 overflow-x-auto">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => go(id)}
                className={cn(
                  'inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-2 text-sm transition',
                  route.tab === id ? 'bg-white/10 text-[var(--color-ink)]' : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]',
                )}
              >
                <Icon className="h-4 w-4" />
                {label}
              </button>
            ))}
          </nav>
          <Btn
            tone="ghost"
            small
            onClick={async () => {
              await logout();
              setAuthed(false);
            }}
          >
            <LogOut className="h-4 w-4" /> Çıkış
          </Btn>
        </div>
      </header>
      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6">
        {error ? <Notice tone="bad">{error}</Notice> : null}
        {status && !status.config.places && (route.tab === 'bul' || route.tab === 'ozet') ? (
          <Notice tone="warn">
            Google Places anahtarı henüz tanımlı değil. Vercel'de proje ayarlarına GOOGLE_PLACES_API_KEY eklenince arama açılır. O zamana kadar işletmeleri elle ekleyebilirsiniz.
          </Notice>
        ) : null}
        {route.tab === 'ozet' ? <Dashboard status={status} onAuthError={onAuthError} /> : null}
        {route.tab === 'bul' ? <Finder status={status} onAuthError={onAuthError} onChanged={refreshStatus} /> : null}
        {route.tab === 'isletmeler' ? <Businesses status={status} openId={route.id} onAuthError={onAuthError} /> : null}
        {route.tab === 'talepler' ? <InboxView onAuthError={onAuthError} /> : null}
        {route.tab === 'ayarlar' ? <SettingsView status={status} onSaved={refreshStatus} onAuthError={onAuthError} /> : null}
        {route.tab === 'ret' ? <Suppression onAuthError={onAuthError} /> : null}
      </main>
    </div>
  );
}
