import { motion, useScroll, useSpring } from 'framer-motion';
import { useRef } from 'react';
import { useSiteContent } from '../../context/SiteContentContext';
import { Section, SectionHeading } from '../common/Section';

export function Process() {
  const { content } = useSiteContent();
  const section = content.processSection;
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 80%', 'end 60%'] });
  const scaleX = useSpring(scrollYProgress, { stiffness: 80, damping: 24 });

  return (
    <Section id="process">
      <SectionHeading index="03" badge={section.badge} title={section.title} subtitle={section.subtitle} />

      <ol ref={ref} className="relative grid gap-y-12 md:grid-cols-4 md:gap-x-8">
        <div className="absolute inset-x-0 top-0 hidden h-px bg-[var(--color-border-strong)] md:block" aria-hidden="true">
          <motion.div style={{ scaleX }} className="h-full origin-left bg-[var(--color-ink)]" />
        </div>
        {content.phases.map((step, index) => (
          <motion.li
            key={step.id}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ delay: index * 0.08, duration: 0.5 }}
            className="relative border-t border-[var(--color-border-strong)] pt-8 md:border-t-0"
          >
            <span className="absolute -top-[5px] left-0 hidden h-2.5 w-2.5 rounded-full border border-[var(--color-ink)] bg-[var(--color-bg)] md:block" />
            <div className="flex items-baseline justify-between gap-4">
              <span className="font-display text-5xl font-medium tabular-nums tracking-[-0.04em] text-[var(--color-ink)]">0{index + 1}</span>
              <span className="eyebrow">{step.phase}</span>
            </div>
            <h3 className="mt-6 text-xl font-medium tracking-[-0.01em] text-[var(--color-ink)]">{step.title}</h3>
            <p className="mt-3 text-[15px] leading-7 text-[var(--color-muted)]">{step.description}</p>
          </motion.li>
        ))}
      </ol>
    </Section>
  );
}
