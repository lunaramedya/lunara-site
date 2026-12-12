import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useSiteContent } from '../../context/SiteContentContext';
import { Section, SectionHeading } from '../common/Section';

export function Services({ onOpenLeadModal }: { onOpenLeadModal: () => void }) {
  const { content } = useSiteContent();
  const section = content.servicesSection;

  return (
    <Section id="services">
      <SectionHeading index="02" badge={section.badge} title={section.title} subtitle={section.subtitle} />

      <ul className="border-t border-[var(--color-border-strong)]">
        {content.services.map((service, index) => (
          <motion.li
            key={service.id}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ delay: index * 0.05, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="group relative grid gap-4 border-b border-[var(--color-border)] py-9 md:grid-cols-12 md:gap-8 md:py-12"
          >
            <span className="pointer-events-none absolute inset-x-0 bottom-[-1px] h-px origin-left scale-x-0 bg-[var(--color-primary)] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-x-100" />
            <span className="mono pt-3 text-[var(--color-muted)] md:col-span-1">0{index + 1}</span>
            <h3 className="font-display text-[clamp(1.8rem,3.4vw,3rem)] font-medium leading-[1] tracking-[-0.035em] text-[var(--color-ink)] transition-transform duration-500 group-hover:translate-x-2 md:col-span-5">
              {service.title}
            </h3>
            <div className="md:col-span-5">
              <p className="text-[16px] leading-7 text-[var(--color-muted)]">{service.description}</p>
              <p className="mono mt-5 text-[var(--color-ink)]/70">{service.tags.join('  /  ')}</p>
            </div>
            <ArrowUpRight
              size={22}
              className="hidden justify-self-end text-[var(--color-muted)] transition duration-500 group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-[var(--color-primary)] md:col-span-1 md:block"
            />
          </motion.li>
        ))}
      </ul>

      <div className="mt-16 grid gap-6 md:grid-cols-12 md:items-center">
        <p className="font-display text-2xl font-medium tracking-[-0.02em] text-[var(--color-ink)] md:col-span-4 md:col-start-2">{section.ctaTitle}</p>
        <p className="text-[15px] leading-7 text-[var(--color-muted)] md:col-span-4">{section.ctaText}</p>
        <button
          type="button"
          onClick={() => onOpenLeadModal()}
          className="group inline-flex h-12 items-center justify-center gap-2 border border-[var(--color-border-strong)] px-6 text-[15px] font-medium text-[var(--color-ink)] transition hover:border-[var(--color-primary)] hover:bg-[var(--color-primary)] hover:text-[var(--color-on-primary)] md:col-span-3 md:justify-self-end"
        >
          {content.cta.primary}
          <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>
    </Section>
  );
}
