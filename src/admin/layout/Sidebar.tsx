import { useEffect, useMemo, useRef, useState } from 'react';
import { ExternalLink, LayoutGrid, LogOut, Menu, PanelLeftClose, PanelLeftOpen, Search, X } from 'lucide-react';
import { cn } from '../../utils/cn';
import { ALL_TOOLS, PINNED, TOOL_GROUPS, toolHref, type Tool, type ToolGroup } from '../nav';
import { starfield } from '../ui';

type Props = {
  activeKey: string | null;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onSelect: (tool: Tool) => void;
  onLogout: () => void;
  placesReady: boolean | null;
  followUps: number;
  demoAlerts?: number;
};

function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <img
      src="/lunara-logo.webp"
      alt="Lunara Medya"
      width={size}
      height={size}
      className="shrink-0 rounded-full object-cover shadow-[0_0_28px_rgba(139,228,255,0.28)] ring-1 ring-white/10"
      style={{ width: size, height: size }}
      decoding="async"
    />
  );
}

function Brand({ collapsed }: { collapsed: boolean }) {
  return (
    <a href="#/admin/ozet" className="flex min-w-0 items-center gap-3" aria-label="Özet sayfası">
      <LogoMark />
      {!collapsed ? (
        <span className="min-w-0 leading-none">
          <span className="font-display block text-lg font-semibold tracking-[-0.02em] text-[var(--color-ink)]">Lunara</span>
          <span className="mt-1 block text-[10px] font-medium uppercase tracking-[0.3em] text-[var(--color-muted)]">Yönetim paneli</span>
        </span>
      ) : null}
    </a>
  );
}

function filterGroups(q: string): ToolGroup[] {
  const needle = q.trim().toLocaleLowerCase('tr');
  if (!needle) return TOOL_GROUPS;
  return TOOL_GROUPS.map((g) => ({
    ...g,
    tools: g.tools.filter((t) => `${t.label} ${t.desc} ${g.title}`.toLocaleLowerCase('tr').includes(needle)),
  })).filter((g) => g.tools.length);
}

function ToolLink({
  tool,
  active,
  collapsed,
  onSelect,
  badge,
}: {
  tool: Tool;
  active: boolean;
  collapsed?: boolean;
  onSelect: (t: Tool) => void;
  badge?: number;
}) {
  const Icon = tool.icon;
  const href = toolHref(tool);
  return (
    <a
      href={href ?? '#'}
      title={collapsed ? tool.label : undefined}
      aria-current={active ? 'page' : undefined}
      onClick={(e) => {
        e.preventDefault();
        onSelect(tool);
      }}
      className={cn(
        'group relative flex items-center gap-3 rounded-[14px] text-sm transition',
        collapsed ? 'h-11 w-11 justify-center' : 'h-10 px-3',
        active
          ? 'bg-[linear-gradient(135deg,rgba(139,228,255,0.16),rgba(180,156,255,0.16))] text-[var(--color-ink)] ring-1 ring-[var(--color-border-strong)]'
          : 'text-[var(--color-muted)] hover:bg-white/5 hover:text-[var(--color-ink)]',
      )}
    >
      {active && !collapsed ? <span className="absolute left-0 top-2 bottom-2 w-[3px] rounded-full bg-[var(--color-primary)]" /> : null}
      <Icon className={cn('h-[18px] w-[18px] shrink-0', active ? 'text-[var(--color-primary)]' : '')} />
      {!collapsed ? <span className="min-w-0 flex-1 truncate">{tool.label}</span> : null}
      {badge ? (
        <span
          className={cn(
            'rounded-full bg-[var(--color-accent)] text-[10px] font-semibold leading-none text-[#0b0a24]',
            collapsed ? 'absolute right-1 top-1 grid h-4 min-w-4 place-items-center px-1' : 'px-1.5 py-1',
          )}
        >
          {badge}
        </span>
      ) : null}
    </a>
  );
}

function ToolGrid({ groups, activeKey, onSelect, compact }: { groups: ToolGroup[]; activeKey: string | null; onSelect: (t: Tool) => void; compact?: boolean }) {
  if (!groups.length) return <p className="px-1 py-6 text-sm text-[var(--color-muted)]">Bu aramaya uyan araç yok.</p>;
  return (
    <div className={cn('grid gap-x-6 gap-y-6', compact ? 'grid-cols-1' : 'sm:grid-cols-2')}>
      {groups.map((g) => (
        <section key={g.title}>
          <h3 className="mb-2 px-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-muted)]">{g.title}</h3>
          <ul className="space-y-1">
            {g.tools.map((t) => {
              const Icon = t.icon;
              const active = activeKey === t.key;
              return (
                <li key={t.key}>
                  <button
                    onClick={() => onSelect(t)}
                    className={cn(
                      'flex w-full items-start gap-3 rounded-[16px] p-2.5 text-left transition',
                      active ? 'bg-white/8 ring-1 ring-[var(--color-border-strong)]' : 'hover:bg-white/6',
                    )}
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-[12px] bg-[linear-gradient(135deg,rgba(139,228,255,0.18),rgba(180,156,255,0.2))] text-[var(--color-primary)] ring-1 ring-white/10">
                      <Icon className="h-[18px] w-[18px]" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-medium text-[var(--color-ink)]">{t.label}</span>
                      <span className="mt-0.5 block text-xs leading-snug text-[var(--color-muted)]">{t.desc}</span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

function SearchBox({ value, onChange, inputRef }: { value: string; onChange: (v: string) => void; inputRef?: React.Ref<HTMLInputElement> }) {
  return (
    <label className="relative block">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-muted)]" />
      <input
        ref={inputRef}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Araç ara…"
        className="h-10 w-full rounded-[14px] border border-[var(--color-border-strong)] bg-white/5 pl-9 pr-3 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-muted)]/70 focus:border-[var(--color-primary)] focus:outline-none"
      />
    </label>
  );
}

function StatusChip({ placesReady, collapsed, onSelect }: { placesReady: boolean | null; collapsed: boolean; onSelect: (t: Tool) => void }) {
  if (placesReady !== false) return null;
  const tool = ALL_TOOLS.find((t) => t.key === 'baglantilar')!;
  if (collapsed) {
    return (
      <button title="Google araması kapalı: anahtar eksik" onClick={() => onSelect(tool)} className="mx-auto grid h-11 w-11 place-items-center rounded-[14px] hover:bg-white/5">
        <span className="h-2.5 w-2.5 rounded-full bg-amber-300 shadow-[0_0_12px_rgba(252,211,77,0.7)]" />
      </button>
    );
  }
  return (
    <button onClick={() => onSelect(tool)} className="w-full rounded-[16px] border border-amber-300/25 bg-amber-300/8 p-3 text-left text-xs text-amber-100/90 hover:bg-amber-300/12">
      <span className="flex items-center gap-2 font-semibold">
        <span className="h-2 w-2 rounded-full bg-amber-300" /> Google araması kapalı
      </span>
      <span className="mt-1 block text-amber-100/70">Vercel’e GOOGLE_PLACES_API_KEY eklenince açılır.</span>
    </button>
  );
}

export function Sidebar({ activeKey, collapsed, onToggleCollapsed, onSelect, onLogout, placesReady, followUps, demoAlerts }: Props) {
  const [allOpen, setAllOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [q, setQ] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  const groups = useMemo(() => filterGroups(q), [q]);
  const pinned = PINNED.map((k) => ALL_TOOLS.find((t) => t.key === k)).filter((t): t is Tool => Boolean(t));
  const activeTitle = ALL_TOOLS.find((t) => t.key === activeKey)?.label ?? 'Yönetim';

  useEffect(() => {
    if (!allOpen && !drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAllOpen(false);
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    if (allOpen) setTimeout(() => searchRef.current?.focus(), 30);
    return () => window.removeEventListener('keydown', onKey);
  }, [allOpen, drawerOpen]);

  const pick = (t: Tool) => {
    setAllOpen(false);
    setDrawerOpen(false);
    setQ('');
    onSelect(t);
  };

  const width = collapsed ? 76 : 264;

  return (
    <>
      {/* Mobil üst çubuk */}
      <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-[var(--color-border)] bg-[var(--color-bg)]/90 px-4 py-3 backdrop-blur lg:hidden">
        <button onClick={() => setDrawerOpen(true)} className="grid h-10 w-10 place-items-center rounded-[12px] border border-[var(--color-border-strong)] bg-white/5" aria-label="Menüyü aç">
          <Menu className="h-5 w-5" />
        </button>
        <LogoMark size={32} />
        <span className="min-w-0 truncate font-display text-base font-semibold">{activeTitle}</span>
      </div>

      {/* Masaüstü sol panel */}
      <aside
        className="fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-[var(--color-border)] bg-[linear-gradient(180deg,#0a0d2c,#05071d)] transition-[width] duration-200 lg:flex"
        style={{ width }}
      >
        <div className="pointer-events-none absolute inset-0 opacity-25" style={starfield} />
        <div className={cn('relative flex items-center gap-2 px-4 pt-5 pb-4', collapsed ? 'flex-col' : 'justify-between')}>
          <Brand collapsed={collapsed} />
          <button
            onClick={onToggleCollapsed}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-[12px] text-[var(--color-muted)] hover:bg-white/6 hover:text-[var(--color-ink)]"
            aria-label={collapsed ? 'Paneli genişlet' : 'Paneli daralt'}
            title={collapsed ? 'Paneli genişlet' : 'Paneli daralt'}
          >
            {collapsed ? <PanelLeftOpen className="h-[18px] w-[18px]" /> : <PanelLeftClose className="h-[18px] w-[18px]" />}
          </button>
        </div>

        <nav className={cn('relative flex-1 space-y-1 overflow-y-auto pb-4', collapsed ? 'flex flex-col items-center px-2' : 'px-3')}>
          <button
            onClick={() => setAllOpen((v) => !v)}
            title={collapsed ? 'Tüm araçlar' : undefined}
            className={cn(
              'flex items-center gap-3 rounded-[14px] text-sm font-medium transition',
              collapsed ? 'h-11 w-11 justify-center' : 'mb-3 h-11 w-full px-3',
              allOpen
                ? 'bg-[linear-gradient(135deg,var(--color-primary),var(--color-accent))] text-[#06101f]'
                : 'border border-[var(--color-border-strong)] bg-white/5 text-[var(--color-ink)] hover:border-[var(--color-primary)]',
            )}
          >
            <LayoutGrid className="h-[18px] w-[18px] shrink-0" />
            {!collapsed ? <span>Tüm araçlar</span> : null}
          </button>
          {!collapsed ? <p className="px-3 pt-1 pb-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--color-muted)]/80">Kısayollar</p> : <div className="h-2" />}
          {pinned.map((t) => (
            <ToolLink key={t.key} tool={t} active={activeKey === t.key} collapsed={collapsed} onSelect={pick} badge={t.key === 'takip' ? followUps : t.key === 'ozet' ? demoAlerts : undefined} />
          ))}
        </nav>

        <div className={cn('relative space-y-1 border-t border-[var(--color-border)] py-3', collapsed ? 'flex flex-col items-center px-2' : 'px-3')}>
          <StatusChip placesReady={placesReady} collapsed={collapsed} onSelect={pick} />
          <a
            href="/"
            target="_blank"
            rel="noopener"
            title={collapsed ? 'Siteyi aç' : undefined}
            className={cn('flex items-center gap-3 rounded-[14px] text-sm text-[var(--color-muted)] hover:bg-white/5 hover:text-[var(--color-ink)]', collapsed ? 'h-11 w-11 justify-center' : 'h-10 px-3')}
          >
            <ExternalLink className="h-[18px] w-[18px]" />
            {!collapsed ? 'Siteyi aç' : null}
          </a>
          <button
            onClick={onLogout}
            title={collapsed ? 'Çıkış' : undefined}
            className={cn('flex items-center gap-3 rounded-[14px] text-sm text-[var(--color-muted)] hover:bg-white/5 hover:text-[var(--color-danger)]', collapsed ? 'h-11 w-11 justify-center' : 'h-10 w-full px-3')}
          >
            <LogOut className="h-[18px] w-[18px]" />
            {!collapsed ? 'Çıkış yap' : null}
          </button>
        </div>
      </aside>

      {/* Tüm araçlar paneli (masaüstü) */}
      {allOpen ? (
        <div className="fixed inset-0 z-30 hidden lg:block">
          <button className="absolute inset-0 bg-[#02030f]/60 backdrop-blur-[2px]" aria-label="Kapat" onClick={() => setAllOpen(false)} />
          <div
            className="absolute inset-y-0 flex w-[min(760px,calc(100vw-120px))] flex-col border-r border-[var(--color-border-strong)] bg-[linear-gradient(180deg,#0c1034,#070a24)] shadow-[24px_0_60px_rgba(0,0,0,0.45)]"
            style={{ left: width }}
            role="dialog"
            aria-label="Tüm araçlar"
          >
            <div className="flex items-center justify-between gap-4 border-b border-[var(--color-border)] px-6 py-5">
              <div>
                <h2 className="font-display text-xl font-semibold">Tüm araçlar</h2>
                <p className="mt-1 text-xs text-[var(--color-muted)]">Bir araca tıkla, doğrudan o ekran açılır.</p>
              </div>
              <button onClick={() => setAllOpen(false)} className="grid h-9 w-9 place-items-center rounded-[12px] text-[var(--color-muted)] hover:bg-white/6 hover:text-[var(--color-ink)]" aria-label="Kapat">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="px-6 pt-4">
              <SearchBox value={q} onChange={setQ} inputRef={searchRef} />
            </div>
            <div className="flex-1 overflow-y-auto px-6 py-5">
              <ToolGrid groups={groups} activeKey={activeKey} onSelect={pick} />
            </div>
          </div>
        </div>
      ) : null}

      {/* Mobil çekmece */}
      {drawerOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button className="absolute inset-0 bg-[#02030f]/70" aria-label="Kapat" onClick={() => setDrawerOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-[min(340px,88vw)] flex-col border-r border-[var(--color-border-strong)] bg-[linear-gradient(180deg,#0c1034,#070a24)]">
            <div className="flex items-center justify-between px-4 pt-5 pb-3">
              <Brand collapsed={false} />
              <button onClick={() => setDrawerOpen(false)} className="grid h-9 w-9 place-items-center rounded-[12px] text-[var(--color-muted)] hover:bg-white/6" aria-label="Kapat">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="px-4 pb-3">
              <SearchBox value={q} onChange={setQ} />
            </div>
            <div className="flex-1 overflow-y-auto px-4 pb-4">
              <StatusChip placesReady={placesReady} collapsed={false} onSelect={pick} />
              <div className="mt-3">
                <ToolGrid groups={groups} activeKey={activeKey} onSelect={pick} compact />
              </div>
            </div>
            <div className="border-t border-[var(--color-border)] p-3">
              <button onClick={onLogout} className="flex h-10 w-full items-center gap-3 rounded-[14px] px-3 text-sm text-[var(--color-muted)] hover:bg-white/5 hover:text-[var(--color-danger)]">
                <LogOut className="h-[18px] w-[18px]" /> Çıkış yap
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
