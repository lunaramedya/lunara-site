import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { useSiteContent } from '../../context/SiteContentContext';

export function FinalCta({ onOpenLeadModal }: { onOpenLeadModal: () => void }) {
  const { content } = useSiteContent();
  const section = content.finalCtaSection;

  return (
    <section id="final-cta" className="on-dark relative overflow-hidden bg-[var(--color-navy)]">
      <div className="hairline-grid absolute inset-0 opacity-30" aria-hidden="true" />
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="container-x relative grid gap-10 py-24 md:py-32 lg:grid-cols-12 lg:items-end"
      >
        <h2 className="font-display text-[clamp(2.4rem,6vw,5rem)] font-medium leading-[1] tracking-[-0.045em] text-[var(--color-ink)] lg:col-span-8">
          {section.title} <span className="text-[var(--color-muted)]">{section.titleAccent}</span>
        </h2>
        <div className="space-y-8 lg:col-span-4">
          <p className="text-base leading-7 text-[var(--color-muted)]">{section.subtitle}</p>
          <button
            type="button"
            onClick={() => onOpenLeadModal()}
            className="group inline-flex h-14 items-center gap-3 rounded-full bg-white px-7 text-base font-medium text-[#0f1433] transition hover:bg-[var(--color-accent)]"
          >
            {content.cta.primary}
            <ArrowRight size={18} className="transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      </motion.div>
    </section>
  );
}
