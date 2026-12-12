import { motion, useScroll, useSpring } from 'framer-motion';
import { useRef } from 'react';
import { useSiteContent } from '../../context/SiteContentContext';
import { MoonPhase } from '../common/MoonPhase';
import { Section, SectionHeading } from '../common/Section';

const fills = [0, 0.3, 0.55, 1];

export function Process() {
  const { content } = useSiteContent();
  const section = content.processSection;
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 75%', 'end 55%'] });
  const scaleX = useSpring(scrollYProgress, { stiffness: 80, damping: 24 });

  return (
    <Section id="process">
      <SectionHeading badge={section.badge} title={section.title} subtitle={section.subtitle} />

      <ol ref={ref} className="relative grid gap-10 md:grid-cols-4 md:gap-6">
        <div className="absolute left-7 right-7 top-7 hidden h-px bg-[var(--color-border)] md:block">
          <motion.div style={{ scaleX }} className="h-full origin-left bg-[linear-gradient(90deg,#8be4ff,#b49cff)]" />
        </div>
        {content.phases.map((step, index) => (
          <motion.li
            key={step.id}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ delay: index * 0.12, duration: 0.6 }}
            className="relative space-y-5"
          >
            <span className="relative block w-fit rounded-full bg-[var(--color-bg)]">
              <MoonPhase id={`phase-${step.id}`} fill={fills[index] ?? 1} />
            </span>
            <div className="space-y-2">
              <p className="font-serif-accent text-lg text-[var(--color-accent)]">
                {step.phase}
              </p>
              <h3 className="font-display text-3xl font-semibold tracking-[-0.03em] text-[var(--color-ink)]">
                {step.title}
              </h3>
              <p className="text-sm leading-6 text-[var(--color-muted)]">
                {step.description}
              </p>
            </div>
          </motion.li>
        ))}
      </ol>
    </Section>
  );
}
