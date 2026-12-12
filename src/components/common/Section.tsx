import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

type SectionProps = {
  id: string;
  className?: string;
  children: ReactNode;
};

export function Section({ id, className, children }: SectionProps) {
  return (
    <section id={id} className={cn('relative scroll-mt-24 py-24 md:py-32', className)}>
      <div className="container-x">{children}</div>
    </section>
  );
}

type SectionHeadingProps = {
  index?: string;
  badge: string;
  title: string;
  subtitle?: string;
  className?: string;
};

/** Editorial section heading: a numbered label on a hairline, a large title and an optional note beside it. */
export function SectionHeading({ index, badge, title, subtitle, className }: SectionHeadingProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className={cn('mb-14 md:mb-20', className)}
    >
      <div className="eyebrow flex items-center gap-4 border-t border-[var(--color-border-strong)] pt-5">
        {index ? <span className="tabular-nums text-[var(--color-ink)]">{index}</span> : null}
        <span>{badge}</span>
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-12 lg:items-end">
        <h2 className="font-display text-[clamp(2.1rem,4.6vw,3.6rem)] font-medium leading-[1.04] tracking-[-0.035em] text-[var(--color-ink)] lg:col-span-8">
          {title}
        </h2>
        {subtitle ? (
          <p className="max-w-md text-base leading-7 text-[var(--color-muted)] lg:col-span-4 lg:justify-self-end">{subtitle}</p>
        ) : null}
      </div>
    </motion.div>
  );
}
