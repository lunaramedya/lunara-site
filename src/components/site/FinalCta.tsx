import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { useSiteContent } from '../../context/SiteContentContext';

export function FinalCta({ onOpenLeadModal }: { onOpenLeadModal: () => void }) {
  const { content } = useSiteContent();
  const section = content.finalCtaSection;

  return (
    <section id="final-cta" className="relative mx-auto max-w-7xl px-5 pb-24 sm:px-8">
      <motion.div
        initial={{ opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-[40px] border border-[var(--color-border)] px-6 py-20 text-center md:py-28"
      >
        <div className="stars absolute inset-0 opacity-70" />
        <div className="absolute left-1/2 top-full h-[640px] w-[640px] -translate-x-1/2 -translate-y-1/3 rounded-full bg-[radial-gradient(circle_at_50%_30%,#ffffff,#cdeeff_18%,#9fb8ff_40%,#5b4fd6_65%,transparent_72%)] opacity-60 blur-[2px]" />
        <div className="relative space-y-8">
          <h2 className="font-display mx-auto max-w-4xl text-5xl font-semibold leading-[0.95] tracking-[-0.045em] text-[var(--color-ink)] md:text-7xl">
            {section.title}{' '}
            <span className="font-serif-accent text-moon">
              {section.titleAccent}
            </span>
          </h2>
          <p className="mx-auto max-w-xl text-base leading-7 text-[var(--color-muted)] md:text-lg">
            {section.subtitle}
          </p>
          <button
            type="button"
            onClick={() => onOpenLeadModal()}
            className="group inline-flex h-14 items-center gap-2 rounded-full bg-[var(--color-ink)] pl-6 pr-2 text-base font-semibold text-[#05071a] transition hover:bg-white"
          >
            {content.cta.primary}
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#05071a] text-[var(--color-ink)] transition-transform group-hover:rotate-45">
              <ArrowUpRight size={18} />
            </span>
          </button>
        </div>
      </motion.div>
    </section>
  );
}
