import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useSiteContent } from '../../context/SiteContentContext';
import { cn } from '../../utils/cn';
import { Logo } from '../common/Logo';

type NavbarProps = {
  activeSection: string;
  onNavigate: (id: string) => void;
  onOpenLeadModal: () => void;
};

export function Navbar({ activeSection, onNavigate, onOpenLeadModal }: NavbarProps) {
  const { content } = useSiteContent();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handle = () => setScrolled(window.scrollY > 24);
    handle();
    window.addEventListener('scroll', handle, { passive: true });
    return () => window.removeEventListener('scroll', handle);
  }, []);

  const go = (id: string) => {
    setOpen(false);
    onNavigate(id);
  };

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-5">
      <nav
        className={cn(
          'mx-auto flex max-w-6xl items-center justify-between rounded-full border px-3 py-2 transition-all duration-500 sm:px-4',
          scrolled
            ? 'border-[var(--color-border)] bg-[rgba(6,8,30,0.72)] shadow-[0_20px_60px_rgba(2,3,16,0.5)] backdrop-blur-xl'
            : 'border-transparent bg-transparent',
        )}
        aria-label="Ana menü"
      >
        <button type="button" onClick={() => go('hero')} className="rounded-full pr-2" aria-label="Başa dön">
          <Logo />
        </button>

        <ul className="hidden items-center gap-1 lg:flex">
          {content.navItems.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => go(item.id)}
                className={cn(
                  'relative isolate rounded-full px-4 py-2 text-sm font-medium transition-colors',
                  activeSection === item.id ? 'text-[var(--color-ink)]' : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]',
                )}
              >
                {activeSection === item.id ? (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 -z-10 rounded-full bg-white/8"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  />
                ) : null}
                {item.label}
              </button>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenLeadModal()}
            className="group hidden items-center gap-1.5 rounded-full bg-[var(--color-ink)] px-5 py-2.5 text-sm font-semibold text-[#05071a] transition hover:bg-white sm:inline-flex"
          >
            {content.cta.primary}
            <ArrowUpRight size={16} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </button>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--color-border)] text-[var(--color-ink)] lg:hidden"
            aria-label={open ? 'Menüyü kapat' : 'Menüyü aç'}
            aria-expanded={open}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="mx-auto mt-2 max-w-6xl rounded-[28px] border border-[var(--color-border)] bg-[rgba(6,8,30,0.94)] p-3 backdrop-blur-xl lg:hidden"
          >
            {content.navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => go(item.id)}
                className="font-display block w-full rounded-2xl px-4 py-3 text-left text-2xl text-[var(--color-ink)] hover:bg-white/5"
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onOpenLeadModal();
              }}
              className="mt-2 w-full rounded-full bg-[var(--color-ink)] px-5 py-3 text-sm font-semibold text-[#05071a]"
            >
              {content.cta.primary}
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
