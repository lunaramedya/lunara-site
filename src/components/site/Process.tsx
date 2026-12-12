import { motion } from 'framer-motion';
import { useSiteContent } from '../../context/SiteContentContext';
import { LunarDisc } from '../common/LunarDisc';
import { Section, SectionHeading } from '../common/Section';

// Yeni ay → hilal → ilk dördün → dolunay
const fractions = [0.015, 0.14, 0.25, 0.5];

export function Process() {
  const { content } = useSiteContent();
  const section = content.processSection;

  return (
    <Section id="process">
      <SectionHeading index="03" badge={section.badge} title={section.title} subtitle={section.subtitle} />

      <ol className="grid gap-px border border-[var(--color-border)] bg-[var(--color-border)] sm:grid-cols-2 lg:grid-cols-4">
        {content.phases.map((step, index) => (
          <motion.li
            key={step.id}
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ delay: index * 0.12, duration: 0.9 }}
            className="flex flex-col bg-[var(--color-bg)] p-7 md:p-8"
          >
            <div className="flex items-start justify-between">
              <span className="mono text-[var(--color-muted)]">0{index + 1} · {step.phase}</span>
            </div>
            <div className="relative mx-auto my-12 w-[58%] max-w-[180px]">
              <div className="moon-glow absolute inset-[-30%]" style={{ opacity: 0.25 + fractions[index] * 1.4 }} />
              <div className="absolute inset-[2.5%] rounded-full border border-[var(--color-border)]" />
              <LunarDisc fraction={fractions[index]} className="w-full" />
            </div>
            <h3 className="font-display text-2xl font-medium tracking-[-0.025em] text-[var(--color-ink)]">{step.title}</h3>
            <p className="mt-3 text-[15px] leading-7 text-[var(--color-muted)]">{step.description}</p>
          </motion.li>
        ))}
      </ol>
    </Section>
  );
}
