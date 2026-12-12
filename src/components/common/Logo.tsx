import { asset } from '../../utils/asset';
import { cn } from '../../utils/cn';

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-3', className)}>
      <img
        src={asset('lunara-logo.webp')}
        alt="Lunara Medya logosu"
        width={34}
        height={34}
        className="h-[34px] w-[34px] rounded-full object-cover"
        decoding="async"
      />
      <span className="font-display text-[17px] font-semibold uppercase leading-none tracking-[0.04em] text-[var(--color-ink)]">
        Lunara<span className="font-normal text-[var(--color-muted)]"> Medya</span>
      </span>
    </span>
  );
}
