import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useSiteContent } from '../../context/SiteContentContext';
import { Section, SectionHeading } from '../common/Section';

export function Services({ onOpenLeadModal }: { onOpenLeadModal: () => void }) {
  const { content } = useSiteContent();
  const section = content.servicesSection;

  return (
    <Section id="services" className="bg-[var(--color-surface)]">
      <SectionHeading index="02" badge={section.badge} title={section.title} subtitle={section.subtitle} />

      <ul className="border-t border-[var(--color-border)]">
        {content.services.map((service, index) => (
          <motion.li
            key={service.id}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ delay: index * 0.05, duration: 0.5 }}
            className="group grid gap-4 border-b border-[var(--color-border)] py-8 transition-colors md:grid-cols-12 md:items-baseline md:gap-8 md:py-10"
          >
            <span className="text-sm tabular-nums text-[var(--color-muted)] md:col-span-1">0{index + 1}</span>
            <h3 className="font-display text-[clamp(1.5rem,2.6vw,2.1rem)] font-medium leading-tight tracking-[-0.03em] text-[var(--color-ink)] md:col-span-4">
              {service.title}
            </h3>
            <p className="text-[15px] leading-7 text-[var(--color-muted)] md:col-span-4">{service.description}</p>
            <ul className="flex flex-wrap gap-2 md:col-span-3 md:justify-end">
              {service.tags.map((tag) => (
                <li key={tag} className="rounded-full border border-[var(--color-border)] px-3 py-1 text-xs text-[var(--color-muted)]">
                  {tag}
                </li>
              ))}
            </ul>
          </motion.li>
        ))}
      </ul>

      <div className="mt-12 flex flex-col items-start justify-between gap-6 rounded-2xl bg-[var(--color-bg)] p-7 sm:flex-row sm:items-center md:p-9">
        <div>
          <p className="text-lg font-medium text-[var(--color-ink)]">{section.ctaTitle}</p>
          <p className="mt-1 text-[15px] text-[var(--color-muted)]">{section.ctaText}</p>
        </div>
        <button
          type="button"
          onClick={() => onOpenLeadModal()}
          className="group inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-[var(--color-ink)] px-6 text-[15px] font-medium text-white transition hover:bg-[var(--color-navy-soft)]"
        >
          {content.cta.primary}
          <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>
    </Section>
  );
}
