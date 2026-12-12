import { useSiteContent } from '../../context/SiteContentContext';

export function Marquee() {
  const { content } = useSiteContent();
  const items = [...content.marqueeItems, ...content.marqueeItems];

  return (
    <div className="overflow-hidden py-8" aria-hidden="true">
      <div className="animate-marquee flex w-max items-center gap-10 whitespace-nowrap">
        {items.map((item, index) => (
          <span key={`${item}-${index}`} className="flex items-center gap-10 text-sm text-[var(--color-muted)]">
            {item}
            <span className="h-1 w-1 rounded-full bg-[var(--color-border-strong)]" />
          </span>
        ))}
      </div>
      <span className="sr-only">{content.marqueeItems.join(', ')}</span>
    </div>
  );
}
