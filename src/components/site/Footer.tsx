import { useSiteContent } from '../../context/SiteContentContext';
import { getMoonPhase } from '../../utils/moonPhase';
import { Logo } from '../common/Logo';

export function Footer({ onNavigate }: { onNavigate: (id: string) => void }) {
  const { content } = useSiteContent();
  const year = new Date().getFullYear();
  const phase = getMoonPhase(new Date());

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
                <button type="button" onClick={() => onNavigate(item.id)} className="link-line text-[15px] text-[var(--color-ink)]">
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

      <div className="container-x overflow-hidden">
        <p
          aria-hidden="true"
          className="font-display pointer-events-none select-none whitespace-nowrap text-center text-[23vw] font-semibold leading-[0.78] tracking-[-0.065em] text-[var(--color-ink)]/[0.07] [font-stretch:125%] xl:text-[19rem]"
        >
          LUNARA
        </p>
      </div>

      <div className="container-x mono flex flex-col gap-3 border-t border-[var(--color-border)] py-6 text-[var(--color-muted)] sm:flex-row sm:items-center sm:justify-between">
        <p>© {year} Lunara Medya · İstanbul</p>
        <p>
          Bu gece {phase.name} · %{Math.round(phase.illumination * 100)}
          <span className="ml-3 opacity-60">Ay fotoğrafı: NASA / LRO</span>
        </p>
        <a href="#/kvkk" className="link-line hover:text-[var(--color-ink)]">
          KVKK Aydınlatma Metni
        </a>
      </div>
    </footer>
  );
}
