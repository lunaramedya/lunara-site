import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  error?: string;
};

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { id, label, error, className, ...props },
  ref,
) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="mono block text-[var(--color-muted)]">
        {label}
      </label>
      <input
        ref={ref}
        id={id}
        className={cn(
          'h-12 w-full border-0 border-b border-[var(--color-border-strong)] bg-transparent px-0 text-[16px] text-[var(--color-ink)] placeholder:text-[var(--color-muted)] focus:border-[var(--color-ink)] focus:outline-none',
          error && 'border-[var(--color-danger)] focus:border-[var(--color-danger)]',
          className,
        )}
        {...props}
      />
      {error ? <p className="text-xs text-[var(--color-danger)]">{error}</p> : null}
    </div>
  );
});
