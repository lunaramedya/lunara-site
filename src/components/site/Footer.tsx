import { useSiteContent } from '../../context/SiteContentContext';
import { Logo } from '../common/Logo';

export function Footer({ onNavigate }: { onNavigate: (id: string) => void }) {
  const { content } = useSiteContent();
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-[var(--color-border)]">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="space-y-4">
          <Logo />
          <p className="max-w-sm text-sm leading-6 text-[var(--color-muted)]">
            {content.footer.description}
          </p>
        </div>
        <nav aria-label="Alt menü" className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--color-muted)]">Sayfa</p>
          <ul className="space-y-2">
            {content.navItems.map((item) => (
              <li key={item.id}>
                <button type="button" onClick={() => onNavigate(item.id)} className="text-sm text-[var(--color-ink)]/85 hover:text-[var(--color-ink)]">
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--color-muted)]">İletişim</p>
          <ul className="space-y-2 text-sm text-[var(--color-ink)]/85">
            <li>
              <a href={`tel:${content.contactInfo.phone.replace(/\s/g, '')}`} className="hover:text-[var(--color-ink)]">
                {content.contactInfo.phone}
              </a>
            </li>
            <li>
              <a href={`mailto:${content.contactInfo.email}`} className="hover:text-[var(--color-ink)]">
                {content.contactInfo.email}
              </a>
            </li>
            {content.socialLinks.map((link) => (
              <li key={link.id}>
                <a href={link.href} target="_blank" rel="noreferrer" className="hover:text-[var(--color-ink)]">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="mx-auto flex max-w-7xl flex-col gap-3 border-t border-[var(--color-border)] px-5 py-6 text-xs text-[var(--color-muted)] sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <p>© {year} Lunara Medya. Tüm hakları saklıdır.</p>
        <a href="#/kvkk" className="hover:text-[var(--color-ink)]">
          KVKK Aydınlatma Metni
        </a>
      </div>
      <p className="font-display pointer-events-none select-none overflow-hidden text-center text-[22vw] font-semibold leading-[0.8] tracking-[-0.06em] text-white/[0.03]" aria-hidden="true">
        Lunara
      </p>
    </footer>
  );
}
