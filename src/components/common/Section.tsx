import { motion } from 'framer-motion';
import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';
import { RevealWords } from '../fx/RevealWords';

type SectionProps = {
  id: string;
  className?: string;
  children: ReactNode;
};

export function Section({ id, className, children }: SectionProps) {
  return (
    <section id={id} className={cn('relative scroll-mt-20 border-t border-[var(--color-border)] py-24 md:py-36', className)}>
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

/** Sol sütunda numaralı etiket, sağda büyük başlık: dergi düzeni. */
export function SectionHeading({ index, badge, title, subtitle, className }: SectionHeadingProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
      className={cn('mb-16 grid gap-6 md:mb-24 lg:grid-cols-12', className)}
    >
      <p className="mono flex items-center gap-3 pt-3 text-[var(--color-muted)] lg:col-span-3">
        {index ? <span className="text-[var(--color-primary)]">{index}</span> : null}
        <span className="h-px w-6 bg-[var(--color-border-strong)]" />
        <span>{badge}</span>
      </p>
      <div className="lg:col-span-9">
        <h2 className="font-display max-w-4xl text-[clamp(2.2rem,5vw,4.4rem)] font-medium leading-[1] tracking-[-0.035em] text-[var(--color-ink)]">
          <AccentTitle text={title} />
        </h2>
        {subtitle ? <p className="mt-6 max-w-xl text-[17px] leading-8 text-[var(--color-muted)]">{subtitle}</p> : null}
      </div>
    </motion.div>
  );
}

/** Başlığın son kelimesini ince serif italik yazar; dergi başlıklarındaki gibi tek vurgu. */
function AccentTitle({ text }: { text: string }) {
  const trimmed = text.trim();
  const cut = trimmed.lastIndexOf(' ');
  if (cut <= 0) return <RevealWords parts={[{ text: trimmed }]} />;
  return (
    <RevealWords
      parts={[
        { text: trimmed.slice(0, cut) },
        {
          text: trimmed.slice(cut + 1),
          className: 'serif-i text-[var(--color-primary)]',
        },
      ]}
    />
  );
}
