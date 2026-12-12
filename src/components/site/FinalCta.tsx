import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { useRef } from 'react';
import { useSiteContent } from '../../context/SiteContentContext';
import { LunarDisc } from '../common/LunarDisc';
import { Magnetic, RevealWords } from '../fx/RevealWords';

export function FinalCta({ onOpenLeadModal }: { onOpenLeadModal: () => void }) {
  const { content } = useSiteContent();
  const section = content.finalCtaSection;
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end end'],
  });
  const rise = useTransform(scrollYProgress, [0, 1], ['38%', '0%']);

  return (
    <section ref={ref} id="final-cta" className="aurora relative overflow-hidden border-t border-[var(--color-border)]">
      <div className="container-x relative z-10 pb-[34vw] pt-28 text-center md:pb-[26vw] md:pt-40">
        <p className="mono text-[var(--color-muted)]">Sıradaki adım</p>
        <h2 className="font-display mx-auto mt-8 max-w-5xl text-[clamp(2.8rem,7.4vw,7.2rem)] font-medium leading-[0.94] tracking-[-0.05em] text-[var(--color-ink)]">
          <RevealWords
            stagger={0.07}
            parts={[
              { text: section.title },
              {
                text: section.titleAccent,
                className: 'serif-i text-[var(--color-primary)]',
              },
            ]}
          />
        </h2>
        <p className="mx-auto mt-8 max-w-xl text-[17px] leading-8 text-[var(--color-muted)]">{section.subtitle}</p>
        <Magnetic>
          <button
            type="button"
            onClick={() => onOpenLeadModal()}
            className="group mt-10 inline-flex h-14 items-center gap-6 bg-[var(--color-primary)] pl-6 pr-5 text-[16px] font-medium text-[var(--color-on-primary)] transition-colors hover:bg-[var(--color-primary-strong)]"
          >
            {content.cta.primary}
            <ArrowUpRight size={18} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </button>
        </Magnetic>
      </div>

      <motion.div
        style={{ y: rise }}
        className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center"
        aria-hidden="true"
      >
        <div className="relative w-[112vw] max-w-[1500px] translate-y-[58%] md:w-[78vw]">
          <div className="moon-glow absolute inset-[-18%]" />
          <LunarDisc size="lg" fraction={0.5} className="relative w-full" />
        </div>
      </motion.div>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[var(--color-bg)] to-transparent" />
    </section>
  );
}
