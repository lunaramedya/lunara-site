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
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 transition-colors duration-500',
        scrolled || open ? 'border-b border-[var(--color-border)] bg-[rgba(7,8,24,0.8)] backdrop-blur-xl' : 'border-b border-transparent',
      )}
    >
      <nav className="container-x flex h-[72px] items-center justify-between gap-6" aria-label="Ana menü">
        <button type="button" onClick={() => go('hero')} aria-label="Başa dön">
          <Logo />
        </button>

        <ul className="hidden items-center gap-8 lg:flex">
          {content.navItems.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => go(item.id)}
                className={cn(
                  'mono link-line pb-1 transition-colors',
                  activeSection === item.id ? 'text-[var(--color-ink)] [background-size:100%_1px]' : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]',
                )}
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onOpenLeadModal()}
            className="group hidden h-10 items-center gap-2 border border-[var(--color-border-strong)] px-4 text-sm font-medium text-[var(--color-ink)] transition hover:border-[var(--color-primary)] hover:bg-[var(--color-primary)] hover:text-[var(--color-on-primary)] sm:inline-flex"
          >
            {content.cta.primary}
            <ArrowUpRight size={15} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </button>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="inline-flex h-10 w-10 items-center justify-center border border-[var(--color-border-strong)] text-[var(--color-ink)] lg:hidden"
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
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden lg:hidden"
          >
            <div className="container-x pb-8 pt-2">
              {content.navItems.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => go(item.id)}
                  className="flex w-full items-baseline gap-4 border-b border-[var(--color-border)] py-4 text-left"
                >
                  <span className="mono text-[var(--color-muted)]">0{index + 1}</span>
                  <span className="font-display text-2xl font-medium tracking-[-0.02em] text-[var(--color-ink)]">{item.label}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenLeadModal();
                }}
                className="mt-6 h-12 w-full bg-[var(--color-primary)] text-[15px] font-medium text-[var(--color-on-primary)]"
              >
                {content.cta.primary}
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
