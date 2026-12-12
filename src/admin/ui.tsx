import { type CSSProperties, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { cn } from '../utils/cn';

export function Card({ children, className, title, action, id }: { children: ReactNode; className?: string; title?: ReactNode; action?: ReactNode; id?: string }) {
  return (
    <section id={id} className={cn('scroll-mt-6 rounded-[22px] border border-[var(--color-border)] bg-[var(--color-surface)] p-5 backdrop-blur', className)}>
      {title || action ? (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title ? <h3 className="font-display text-base font-semibold text-[var(--color-ink)]">{title}</h3> : <span />}
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'primary' | 'ghost' | 'danger' | 'outline'; small?: boolean };

export function Btn({ tone = 'outline', small, className, ...rest }: BtnProps) {
  return (
    <button
      {...rest}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition disabled:cursor-not-allowed disabled:opacity-50',
        small ? 'h-8 px-3 text-xs' : 'h-10 px-4 text-sm',
        tone === 'primary' && 'bg-[linear-gradient(135deg,var(--color-primary),var(--color-accent))] text-[#06101f] hover:brightness-105',
        tone === 'outline' && 'border border-[var(--color-border-strong)] bg-white/5 text-[var(--color-ink)] hover:border-[var(--color-primary)]',
        tone === 'ghost' && 'text-[var(--color-muted)] hover:bg-white/6 hover:text-[var(--color-ink)]',
        tone === 'danger' && 'border border-[var(--color-danger)]/50 text-[var(--color-danger)] hover:bg-[var(--color-danger)]/10',
        className,
      )}
    />
  );
}

const fieldClass =
  'w-full rounded-[14px] border border-[var(--color-border-strong)] bg-white/5 px-3 py-2 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-muted)]/70 focus:border-[var(--color-primary)] focus:outline-none';

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-xs font-medium text-[var(--color-muted)]">{label}</span>
      {children}
      {hint ? <span className="block text-[11px] text-[var(--color-muted)]/80">{hint}</span> : null}
    </label>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn(fieldClass, 'h-10', props.className)} />;
}

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cn(fieldClass, 'min-h-[120px] leading-relaxed', props.className)} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cn(fieldClass, 'h-10 bg-[var(--color-surface-strong)]', props.className)} />;
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'good' | 'warn' | 'bad' | 'info' }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold',
        tone === 'neutral' && 'bg-white/8 text-[var(--color-muted)]',
        tone === 'good' && 'bg-emerald-400/15 text-emerald-300',
        tone === 'warn' && 'bg-amber-400/15 text-amber-200',
        tone === 'bad' && 'bg-rose-400/15 text-rose-300',
        tone === 'info' && 'bg-sky-400/15 text-sky-200',
      )}
    >
      {children}
    </span>
  );
}

export function ScorePill({ score }: { score: number | null }) {
  if (score === null || score === undefined) return <Badge>-</Badge>;
  const tone = score >= 70 ? 'good' : score >= 45 ? 'warn' : 'neutral';
  return <Badge tone={tone}>{score}</Badge>;
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-[16px] border border-dashed border-[var(--color-border)] p-6 text-center text-sm text-[var(--color-muted)]">{children}</p>;
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'warn' | 'bad' | 'good'; children: ReactNode }) {
  return (
    <div
      className={cn(
        'rounded-[16px] border px-4 py-3 text-sm',
        tone === 'info' && 'border-sky-300/25 bg-sky-300/8 text-sky-100',
        tone === 'warn' && 'border-amber-300/30 bg-amber-300/8 text-amber-100',
        tone === 'bad' && 'border-rose-300/30 bg-rose-300/8 text-rose-100',
        tone === 'good' && 'border-emerald-300/30 bg-emerald-300/8 text-emerald-100',
      )}
    >
      {children}
    </div>
  );
}

/** Panelin arka planındaki hafif yıldız deseni (sitenin CSS'ine bağlı kalmasın diye satır içi). */
export const starfield: CSSProperties = {
  backgroundImage:
    'radial-gradient(1px 1px at 12% 18%, rgba(255,255,255,.7), transparent 60%), radial-gradient(1px 1px at 72% 34%, rgba(255,255,255,.55), transparent 60%), radial-gradient(1.5px 1.5px at 38% 76%, rgba(255,255,255,.6), transparent 60%), radial-gradient(1px 1px at 88% 82%, rgba(255,255,255,.5), transparent 60%), radial-gradient(1px 1px at 55% 8%, rgba(255,255,255,.45), transparent 60%)',
  backgroundSize: '320px 320px',
};
