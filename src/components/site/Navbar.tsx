import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Menu, X } from 'lucide-react';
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
    const handle = () => setScrolled(window.scrollY > 8);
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
        'fixed inset-x-0 top-0 z-50 transition-[background-color,border-color] duration-300',
        scrolled || open
          ? 'border-b border-[var(--color-border)] bg-[rgba(246,245,241,0.88)] backdrop-blur-md'
          : 'border-b border-transparent',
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
                  'relative py-2 text-[14px] transition-colors',
                  activeSection === item.id ? 'text-[var(--color-ink)]' : 'text-[var(--color-muted)] hover:text-[var(--color-ink)]',
                )}
              >
                {item.label}
                {activeSection === item.id ? (
                  <motion.span layoutId="nav-underline" className="absolute inset-x-0 -bottom-0.5 h-px bg-[var(--color-ink)]" />
                ) : null}
              </button>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenLeadModal()}
            className="group hidden h-10 items-center gap-2 rounded-full bg-[var(--color-ink)] px-5 text-[14px] font-medium text-white transition hover:bg-[var(--color-navy-soft)] sm:inline-flex"
          >
            {content.cta.primary}
            <ArrowRight size={15} className="transition-transform group-hover:translate-x-0.5" />
          </button>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--color-border-strong)] text-[var(--color-ink)] lg:hidden"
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
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-t border-[var(--color-border)] lg:hidden"
          >
            <div className="container-x py-4">
              {content.navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => go(item.id)}
                  className="font-display flex w-full items-center justify-between border-b border-[var(--color-border)] py-4 text-left text-2xl tracking-[-0.02em] text-[var(--color-ink)]"
                >
                  {item.label}
                  <ArrowRight size={18} className="text-[var(--color-muted)]" />
                </button>
              ))}
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onOpenLeadModal();
                }}
                className="mt-5 h-12 w-full rounded-full bg-[var(--color-ink)] text-sm font-medium text-white"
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
