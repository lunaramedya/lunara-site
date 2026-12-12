import { cn } from '../../utils/cn';

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-3', className)}>
      <img
        src="/lunara-logo.webp"
        alt="Lunara Medya logosu"
        width={40}
        height={40}
        className="h-10 w-10 rounded-full object-cover shadow-[0_0_30px_rgba(139,228,255,0.25)]"
        decoding="async"
      />
      <span className="leading-none">
        <span className="font-display block text-lg font-semibold tracking-[-0.02em] text-[var(--color-ink)]">Lunara</span>
        <span className="block text-[10px] font-medium uppercase tracking-[0.34em] text-[var(--color-muted)]">Medya</span>
      </span>
    </span>
  );
}
