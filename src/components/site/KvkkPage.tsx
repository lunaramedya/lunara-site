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
    <div className="min-h-screen px-5 py-10 sm:px-8">
      <div className="mx-auto max-w-3xl space-y-10">
        <div className="flex items-center justify-between">
          <Logo />
          <a href="#" className="inline-flex items-center gap-2 text-sm text-[var(--color-muted)] hover:text-[var(--color-ink)]">
            <ArrowLeft size={16} /> Siteye dön
          </a>
        </div>
        <h1 className="font-display text-4xl font-semibold tracking-[-0.03em] text-[var(--color-ink)] md:text-5xl">
          {content.kvkkPage.title}
        </h1>
        <p className="rounded-2xl border border-[var(--color-border-strong)] bg-white/[0.03] p-4 text-sm text-[var(--color-muted)]">
          {content.kvkkPage.note}
        </p>
        <div className="space-y-8">
          {content.kvkkSections.map((item) => (
            <section key={item.id} className="space-y-2">
              <h2 className="font-display text-xl font-semibold text-[var(--color-ink)]">
                {item.heading}
              </h2>
              <p className="text-sm leading-7 text-[var(--color-muted)]">
                {item.body}
              </p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
