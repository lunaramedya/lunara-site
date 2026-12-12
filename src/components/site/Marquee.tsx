import { useSiteContent } from '../../context/SiteContentContext';

export function Marquee() {
  const { content } = useSiteContent();
  const items = [...content.marqueeItems, ...content.marqueeItems, ...content.marqueeItems];

  return (
    <div className="relative border-y border-[var(--color-border)] py-5">
      <div className="flex overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]" aria-hidden="true">
        <div className="animate-marquee flex w-max shrink-0 items-center">
          {items.map((item, index) => (
            <span key={`${item}-${index}`} className="mono flex items-center whitespace-nowrap text-[var(--color-muted)]">
              <span className="px-8">{item}</span>
              <span className="h-1 w-1 rounded-full bg-[var(--color-primary)]/70" />
            </span>
          ))}
        </div>
      </div>
      <span className="sr-only">{content.marqueeItems.join(', ')}</span>
    </div>
  );
}
