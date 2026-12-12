import { cn } from '../../utils/cn';

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <img
        src="/lunara-logo.webp"
        alt="Lunara Medya logosu"
        width={36}
        height={36}
        className="h-9 w-9 rounded-full object-cover"
        decoding="async"
      />
      <span className="font-display text-[17px] font-semibold leading-none tracking-[-0.02em] text-[var(--color-ink)]">
        Lunara <span className="font-normal text-[var(--color-muted)]">Medya</span>
      </span>
    </span>
  );
}
