import { forwardRef, type TextareaHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  id: string;
  label: string;
  error?: string;
};

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { id, label, error, className, ...props },
  ref,
) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="mono block text-[var(--color-muted)]">
        {label}
      </label>
      <textarea
        ref={ref}
        id={id}
        className={cn(
          'min-h-[120px] w-full border-0 border-b border-[var(--color-border-strong)] bg-transparent px-0 py-3 text-[16px] leading-7 text-[var(--color-ink)] placeholder:text-[var(--color-muted)] focus:border-[var(--color-ink)] focus:outline-none',
          error && 'border-[var(--color-danger)] focus:border-[var(--color-danger)]',
          className,
        )}
        {...props}
      />
      {error ? <p className="text-xs text-[var(--color-danger)]">{error}</p> : null}
    </div>
  );
});
