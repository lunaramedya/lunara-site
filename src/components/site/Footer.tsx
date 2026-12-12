import { useSiteContent } from '../../context/SiteContentContext';
import { ArrowUpRight } from 'lucide-react';
import { Logo } from '../common/Logo';

export function Footer({ onNavigate }: { onNavigate: (id: string) => void }) {
  const { content } = useSiteContent();
  const year = new Date().getFullYear();

  return (
    <footer className="relative border-t border-[var(--color-border-strong)] bg-[var(--color-bg)]">
      <div className="container-x grid gap-12 py-20 md:grid-cols-12">
        <div className="space-y-5 md:col-span-5">
          <Logo />
          <p className="max-w-sm text-[15px] leading-7 text-[var(--color-muted)]">{content.footer.description}</p>
        </div>
        <nav aria-label="Alt menü" className="md:col-span-3 md:col-start-7">
          <p className="mono text-[var(--color-muted)]">Sayfa</p>
          <ul className="mt-5 space-y-2.5">
            {content.navItems.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className="link-line text-[15px] text-[var(--color-ink)]"
                >
                  {item.label}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="md:col-span-3">
          <p className="mono text-[var(--color-muted)]">İletişim</p>
          <ul className="mt-5 space-y-2.5 text-[15px] text-[var(--color-ink)]">
            <li>
              <a href={`tel:${content.contactInfo.phone.replace(/\s/g, '')}`} className="link-line">
                {content.contactInfo.phone}
              </a>
            </li>
            <li>
              <a href={`mailto:${content.contactInfo.email}`} className="link-line">
                {content.contactInfo.email}
              </a>
            </li>
            {content.socialLinks.map((link) => (
              <li key={link.id}>
                <a href={link.href} target="_blank" rel="noreferrer" className="link-line">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="container-x">
        <a
          href={`https://wa.me/${content.contactInfo.whatsapp}`}
          target="_blank"
          rel="noreferrer"
          className="group flex flex-col gap-4 border-t border-[var(--color-border)] py-10 sm:flex-row sm:items-center sm:justify-between"
        >
          <span className="font-display text-[clamp(1.6rem,3vw,2.4rem)] font-medium tracking-[-0.03em] text-[var(--color-ink)]">
            Aklınızda bir proje mi var? <span className="serif-i text-[var(--color-primary)]">Yazın.</span>
          </span>
          <span className="inline-flex h-12 w-fit items-center gap-3 rounded-full border border-[var(--color-border-strong)] px-6 text-[15px] text-[var(--color-ink)] transition group-hover:border-[var(--color-primary)] group-hover:bg-[var(--color-primary)] group-hover:text-[var(--color-on-primary)]">
            WhatsApp’tan yazın
            <ArrowUpRight size={16} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </span>
        </a>
      </div>

      <div className="container-x mono flex flex-col gap-3 border-t border-[var(--color-border)] py-6 text-[var(--color-muted)] sm:flex-row sm:items-center sm:justify-between">
        <p>© {year} Lunara Medya · İstanbul</p>
        <p className="opacity-70">Ay fotoğrafı: NASA / LRO</p>
        <a href="#/kvkk" className="link-line hover:text-[var(--color-ink)]">
          KVKK Aydınlatma Metni
        </a>
      </div>
    </footer>
  );
}
