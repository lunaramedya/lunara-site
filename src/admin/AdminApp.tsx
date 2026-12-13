import { useCallback, useEffect, useState } from 'react';
import { AuthError, api, downloadCsv, login, logout } from './api';
import { Btn, Card, Field, Notice, TextInput, starfield } from './ui';
import { Sidebar } from './layout/Sidebar';
import { TAB_TITLES, activeToolKey, readRoute, toolHref, type Tab, type Tool } from './nav';
import { Dashboard } from './views/Dashboard';
import { Finder } from './views/Finder';
import { Businesses } from './views/Businesses';
import { Pipeline } from './views/Pipeline';
import { InboxView } from './views/InboxView';
import { SettingsView } from './views/SettingsView';
import { Suppression } from './views/Suppression';
import { Today } from './views/Today';
import { UndoView } from './views/UndoView';

export type Status = {
  config: { places: boolean; instagram: boolean; ai: boolean; passwordHashed: boolean };
  settings: import('./views/SettingsView').HunterSettings;
  complianceGaps: string[];
  usage: Record<string, number>;
  quota?: QuotaStatus;
};

export type QuotaStatus = {
  month: string;
  skus: { sku: string; label: string; used: number; cap: number; freeMonthly: number; left: number }[];
};

export function go(tab: Tab, id?: number | null, query?: Record<string, string>) {
  const qs = query ? `?${new URLSearchParams(query).toString()}` : '';
  window.location.hash = `#/admin/${tab}${id ? `/${id}` : ''}${qs}`;
}

const COLLAPSE_KEY = 'lunara_admin_sidebar';

function LoginScreen({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden bg-[var(--color-bg)] px-4">
      <div className="pointer-events-none absolute inset-0 opacity-40" style={starfield} />
      <div className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[520px] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgba(139,228,255,0.16),transparent_65%)]" />
      <Card className="relative w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <img src="/lunara-logo.webp" alt="Lunara Medya" width={72} height={72} className="h-[72px] w-[72px] rounded-full object-cover shadow-[0_0_40px_rgba(139,228,255,0.3)] ring-1 ring-white/10" />
          <div>
            <p className="font-display text-xl font-semibold">Lunara Medya</p>
            <p className="mt-1 text-xs uppercase tracking-[0.28em] text-[var(--color-muted)]">Yönetim paneli</p>
          </div>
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
  // null: oturum çerezi henüz sunucuya soruluyor.
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [route, setRoute] = useState(readRoute);
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [followUps, setFollowUps] = useState(0);
  const [demoAlerts, setDemoAlerts] = useState(0);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSE_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const onHash = () => setRoute(readRoute());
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
      setAuthed(true);
    } catch (err) {
      if (err instanceof AuthError) setAuthed(false);
      else {
        setAuthed((prev) => prev ?? true);
        setError(err instanceof Error ? err.message : 'Durum okunamadı');
      }
    }
  }, []);

  useEffect(() => {
    if (authed !== false) void refreshStatus();
  }, [authed, refreshStatus]);

  // Sol paneldeki "Bugün takip edilecekler" sayısı; sayfa değiştikçe tazelenir.
  useEffect(() => {
    if (!authed) return;
    api
      .get<{ total: number }>('list', { followUp: 'bugun', limit: 1, offset: 0 })
      .then((r) => setFollowUps(r.total ?? 0))
      .catch(() => undefined);
    api
      .get<{ items: unknown[] }>('demoAlerts')
      .then((r) => setDemoAlerts(r.items?.length ?? 0))
      .catch(() => undefined);
  }, [authed, route.tab]);

  // "?bolum=..." ile gelinen araçta ilgili bölüme kaydır.
  useEffect(() => {
    const section = route.query.get('bolum');
    if (!section) {
      window.scrollTo({ top: 0 });
      return;
    }
    let tries = 0;
    const timer = window.setInterval(() => {
      const el = document.getElementById(`bolum-${section}`);
      tries += 1;
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        el.classList.add('ring-1', 'ring-[var(--color-primary)]');
        window.setTimeout(() => el.classList.remove('ring-1', 'ring-[var(--color-primary)]'), 1600);
      }
      if (el || tries > 20) window.clearInterval(timer);
    }, 100);
    return () => window.clearInterval(timer);
  }, [route.raw]);

  const onAuthError = useCallback((err: unknown) => {
    if (err instanceof AuthError) setAuthed(false);
  }, []);

  const toggleCollapsed = () =>
    setCollapsed((v) => {
      try {
        localStorage.setItem(COLLAPSE_KEY, v ? '0' : '1');
      } catch {
        /* yok say */
      }
      return !v;
    });

  const select = async (tool: Tool) => {
    if (tool.action === 'exportCsv') {
      try {
        await downloadCsv();
      } catch (err) {
        onAuthError(err);
        setError(err instanceof Error ? err.message : 'CSV indirilemedi');
      }
      return;
    }
    const href = toolHref(tool);
    if (!href) return;
    if (window.location.hash === href) setRoute(readRoute());
    else window.location.hash = href;
  };

  const doLogout = async () => {
    await logout();
    setAuthed(false);
  };

  if (authed === null) {
    return <div className="grid min-h-screen place-items-center bg-[var(--color-bg)] text-sm text-[var(--color-muted)]">Oturum kontrol ediliyor…</div>;
  }
  if (!authed) return <LoginScreen onDone={() => setAuthed(true)} />;

  const activeKey = activeToolKey(route);
  const heading = TAB_TITLES[route.tab];
  const queryKey = route.query.toString();

  return (
    <div className="relative min-h-screen bg-[var(--color-bg)] text-[var(--color-ink)]">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(900px_500px_at_85%_-10%,rgba(139,228,255,0.08),transparent),radial-gradient(700px_420px_at_20%_110%,rgba(180,156,255,0.08),transparent)]" />
      <Sidebar
        activeKey={activeKey}
        collapsed={collapsed}
        onToggleCollapsed={toggleCollapsed}
        onSelect={(t) => void select(t)}
        onLogout={() => void doLogout()}
        placesReady={status ? status.config.places : null}
        followUps={followUps}
        demoAlerts={demoAlerts}
      />
      <div className={collapsed ? 'lg:pl-[76px]' : 'lg:pl-[264px]'}>
        <main className="relative mx-auto max-w-[1400px] space-y-5 px-4 py-6 lg:px-8 lg:py-8">
          {!(route.tab === 'isletmeler' && route.id) ? (
            <header className="hidden lg:block">
              <h1 className="font-display text-2xl font-semibold tracking-[-0.02em]">{heading.title}</h1>
              <p className="mt-1 text-sm text-[var(--color-muted)]">{heading.desc}</p>
            </header>
          ) : null}
          {error ? <Notice tone="bad">{error}</Notice> : null}
          {status && !status.config.places && route.tab === 'bul' ? (
            <Notice tone="warn">
              Google Places anahtarı henüz tanımlı değil. Vercel'de proje ayarlarına GOOGLE_PLACES_API_KEY eklenince arama açılır. O zamana kadar işletmeleri elle ekleyebilirsiniz.
            </Notice>
          ) : null}
          {route.tab === 'ozet' ? <Dashboard status={status} onAuthError={onAuthError} /> : null}
          {route.tab === 'bugun' ? <Today onAuthError={onAuthError} /> : null}
          {route.tab === 'bul' ? <Finder status={status} onAuthError={onAuthError} onChanged={refreshStatus} /> : null}
          {route.tab === 'isletmeler' ? <Businesses key={queryKey} status={status} openId={route.id} onAuthError={onAuthError} /> : null}
          {route.tab === 'pano' ? <Pipeline onAuthError={onAuthError} /> : null}
          {route.tab === 'talepler' ? <InboxView onAuthError={onAuthError} /> : null}
          {route.tab === 'ayarlar' ? <SettingsView status={status} onSaved={refreshStatus} onAuthError={onAuthError} /> : null}
          {route.tab === 'geri' ? <UndoView onAuthError={onAuthError} /> : null}
          {route.tab === 'ret' ? <Suppression onAuthError={onAuthError} /> : null}
        </main>
      </div>
    </div>
  );
}
