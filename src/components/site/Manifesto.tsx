import { motion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { useRef } from 'react';
import { useSiteContent } from '../../context/SiteContentContext';
import { Section } from '../common/Section';

function Word({ word, progress, range }: { word: string; progress: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.16, 1]);
  return (
    <motion.span style={{ opacity }} className="mr-[0.25em] inline-block">
      {word}
    </motion.span>
  );
}

export function Manifesto() {
  const { content } = useSiteContent();
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 85%', 'end 45%'] });
  const words = content.manifesto.text.split(' ');

  return (
    <Section id="manifesto" className="py-28 md:py-40">
      <span className="mb-8 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.28em] text-[var(--color-primary)]">
        <span className="h-px w-8 bg-[var(--color-primary)]/60" />
        {content.manifesto.badge}
      </span>
      <p ref={ref} className="font-display max-w-5xl text-3xl font-medium leading-[1.15] tracking-[-0.025em] text-[var(--color-ink)] sm:text-4xl md:text-5xl">
        {words.map((word, index) => (
            <Word
              key={`${word}-${index}`}
              word={word}
              progress={scrollYProgress}
              range={[index / words.length, (index + 1) / words.length]}
            />
          ))}
      </p>

      <div className="mt-16 grid gap-px overflow-hidden rounded-[28px] border border-[var(--color-border)] bg-[var(--color-border)] sm:grid-cols-2 lg:grid-cols-4">
        {content.problemItems.map((item, index) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: index * 0.08, duration: 0.5 }}
            className="space-y-3 bg-[var(--color-bg)] p-7"
          >
            <span className="font-display text-sm text-[var(--color-accent)]">0{index + 1}</span>
            <h3 className="font-display text-xl font-semibold tracking-[-0.02em] text-[var(--color-ink)]">
              {item.title}
            </h3>
            <p className="text-sm leading-6 text-[var(--color-muted)]">
              {item.description}
            </p>
          </motion.div>
        ))}
      </div>
    </Section>
  );
}
