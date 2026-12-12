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
    <section id={id} className={cn('relative mx-auto w-full max-w-7xl scroll-mt-28 px-5 py-24 sm:px-8 md:py-32', className)}>
      {children}
    </section>
  );
}

type SectionHeadingProps = {
  badge: string;
  title: string;
  subtitle?: string;
  align?: 'left' | 'center';
};

export function SectionHeading({ badge, title, subtitle, align = 'left' }: SectionHeadingProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className={cn('mb-14 max-w-3xl space-y-5', align === 'center' && 'mx-auto text-center')}
    >
      <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.28em] text-[var(--color-primary)]">
        <span className="h-px w-8 bg-[var(--color-primary)]/60" />
        {badge}
      </span>
      <h2 className="font-display text-4xl leading-[1.02] tracking-[-0.03em] text-[var(--color-ink)] sm:text-5xl md:text-6xl">
        {title}
      </h2>
      {subtitle !== undefined ? (
        <p className="text-base leading-7 text-[var(--color-muted)] md:text-lg md:leading-8">
          {subtitle}
        </p>
      ) : null}
    </motion.div>
  );
}
