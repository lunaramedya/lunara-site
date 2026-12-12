import { ArrowLeft } from 'lucide-react';
import { useEffect } from 'react';
import { useSiteContent } from '../../context/SiteContentContext';
import { Logo } from '../common/Logo';

export function KvkkPage() {
  const { content } = useSiteContent();

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  return (
    <div className="min-h-screen px-5 py-10 sm:px-10">
      <div className="mx-auto max-w-3xl space-y-10">
        <div className="flex items-center justify-between">
          <Logo />
          <a href="#" className="mono inline-flex items-center gap-2 text-[var(--color-muted)] hover:text-[var(--color-ink)]">
            <ArrowLeft size={16} /> Siteye dön
          </a>
        </div>
        <h1 className="font-display border-b border-[var(--color-border-strong)] pb-8 pt-10 text-[clamp(2.4rem,6vw,4.4rem)] font-medium leading-[0.98] tracking-[-0.04em] text-[var(--color-ink)]">
          {content.kvkkPage.title}
        </h1>
        <p className="border-l-2 border-[var(--color-primary)] pl-4 text-[15px] leading-7 text-[var(--color-muted)]">
          {content.kvkkPage.note}
        </p>
        <div className="space-y-8">
          {content.kvkkSections.map((item) => (
            <section key={item.id} className="space-y-2">
              <h2 className="text-[19px] font-medium text-[var(--color-ink)]">
                {item.heading}
              </h2>
              <p className="text-[15px] leading-7 text-[var(--color-muted)]">
                {item.body}
              </p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
