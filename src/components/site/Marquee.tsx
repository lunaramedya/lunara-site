import { Sparkle } from 'lucide-react';
import { useSiteContent } from '../../context/SiteContentContext';

export function Marquee() {
  const { content } = useSiteContent();
  const items = [...content.marqueeItems, ...content.marqueeItems];

  return (
    <div className="relative -rotate-1 border-y border-[var(--color-border)] bg-[linear-gradient(90deg,rgba(139,228,255,0.06),rgba(180,156,255,0.08),rgba(139,228,255,0.06))] py-5">
      <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-[var(--color-bg)] to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-[var(--color-bg)] to-transparent" />
      <div className="flex overflow-hidden" aria-hidden="true">
        <div className="animate-marquee flex w-max shrink-0 items-center gap-8 pr-8">
          {items.map((item, index) => (
            <span key={`${item}-${index}`} className="flex items-center gap-8 whitespace-nowrap">
              <span className="font-display text-2xl font-medium tracking-[-0.02em] text-[var(--color-ink)] md:text-4xl">{item}</span>
              <Sparkle size={20} className="text-[var(--color-accent)]" />
            </span>
          ))}
        </div>
      </div>
      <span className="sr-only">{content.marqueeItems.join(', ')}</span>
    </div>
  );
}
