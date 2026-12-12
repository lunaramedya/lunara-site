import { useSiteContent } from '../../context/SiteContentContext';
import { Logo } from '../common/Logo';

export function Footer({ onNavigate }: { onNavigate: (id: string) => void }) {
  const { content } = useSiteContent();
  const year = new Date().getFullYear();

  return (
    <footer className="on-dark bg-[var(--color-navy)]">
      <div className="container-x grid gap-12 border-t border-[var(--color-border)] py-16 md:grid-cols-12">
        <div className="space-y-5 md:col-span-6">
          <Logo />
          <p className="max-w-sm text-[15px] leading-7 text-[var(--color-muted)]">{content.footer.description}</p>
        </div>
        <nav aria-label="Alt menü" className="space-y-4 md:col-span-3">
          <p className="eyebrow">Sayfa</p>
          <ul className="space-y-2.5">
            {content.navItems.map((item) => (
              <li key={item.id}>
                <button type="button" onClick={() => onNavigate(item.id)} className="text-[15px] text-[var(--color-ink)]/80 transition hover:text-[var(--color-ink)]">
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="space-y-4 md:col-span-3">
          <p className="eyebrow">İletişim</p>
          <ul className="space-y-2.5 text-[15px] text-[var(--color-ink)]/80">
            <li>
              <a href={`tel:${content.contactInfo.phone.replace(/\s/g, '')}`} className="transition hover:text-[var(--color-ink)]">
                {content.contactInfo.phone}
              </a>
            </li>
            <li>
              <a href={`mailto:${content.contactInfo.email}`} className="transition hover:text-[var(--color-ink)]">
                {content.contactInfo.email}
              </a>
            </li>
            {content.socialLinks.map((link) => (
              <li key={link.id}>
                <a href={link.href} target="_blank" rel="noreferrer" className="transition hover:text-[var(--color-ink)]">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="container-x flex flex-col gap-3 border-t border-[var(--color-border)] py-6 text-sm text-[var(--color-muted)] sm:flex-row sm:items-center sm:justify-between">
        <p>© {year} Lunara Medya</p>
        <a href="#/kvkk" className="transition hover:text-[var(--color-ink)]">
          KVKK Aydınlatma Metni
        </a>
      </div>
    </footer>
  );
}
