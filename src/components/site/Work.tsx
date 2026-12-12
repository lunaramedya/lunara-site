import { asset } from '../../utils/asset';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { useSiteContent } from '../../context/SiteContentContext';
import { LunarDisc } from '../common/LunarDisc';
import { Section, SectionHeading } from '../common/Section';

export function Work({ onOpenLeadModal }: { onOpenLeadModal: () => void }) {
  const { content } = useSiteContent();
  const section = content.casesSection;

  return (
    <Section id="work">
      <SectionHeading index="04" badge={section.badge} title={section.title} subtitle={section.subtitle} />

      <div className="grid gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
        {content.caseStudies.map((item, index) => (
          <motion.article
            key={item.id}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ delay: index * 0.1, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className="group"
          >
            <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-[#ece8de]">
              {item.image ? (
                <img
                  src={asset(item.image)}
                  alt={`${item.title} logosu`}
                  loading="lazy"
                  className="max-h-20 w-auto max-w-[56%] object-contain transition-transform duration-[1.2s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]"
                />
              ) : (
                <span className="font-display text-[5rem] font-semibold tracking-[-0.06em] text-[#0b0c10] transition-transform duration-[1.2s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.05]">
                  {item.monogram ?? item.title.slice(0, 2)}
                </span>
              )}
              <span className="mono absolute left-4 top-4 text-[#0b0c10]/55">{String(index + 1).padStart(2, '0')}</span>
            </div>
            <div className="mt-6 flex items-baseline justify-between gap-4 border-b border-[var(--color-border)] pb-4">
              <h3 className="font-display text-2xl font-medium tracking-[-0.025em] text-[var(--color-ink)]">{item.title}</h3>
              <span className="mono shrink-0 text-[var(--color-muted)]">{item.category}</span>
            </div>
            <dl className="mt-4 space-y-3 text-[15px] leading-7">
              {(
                [
                  ['Sorun', 'challenge'],
                  ['Ne yaptık', 'changed'],
                  ['Sonuç', 'impact'],
                ] as const
              )
                .filter(([, key]) => Boolean(item[key]))
                .map(([label, key]) => (
                  <div key={key} className="grid grid-cols-[96px_1fr] gap-3">
                    <dt className="mono pt-1 text-[var(--color-muted)]">{label}</dt>
                    <dd className="text-[var(--color-ink)]/85">{item[key]}</dd>
                  </div>
                ))}
            </dl>
          </motion.article>
        ))}

        <motion.button
          type="button"
          onClick={() => onOpenLeadModal()}
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="group relative flex aspect-[4/3] flex-col justify-between overflow-hidden border border-[var(--color-border-strong)] p-7 text-left transition-colors hover:border-[var(--color-primary)]"
        >
          <div className="pointer-events-none absolute -bottom-[55%] -right-[30%] w-[85%] opacity-70 transition-transform duration-[1.4s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-[8%]">
            <LunarDisc fraction={0.22} className="w-full" />
          </div>
          <span className="mono relative text-[var(--color-muted)]">Sıradaki</span>
          <span className="relative max-w-[75%]">
            <span className="font-display block text-[2rem] font-medium leading-[1.02] tracking-[-0.035em] text-[var(--color-ink)]">
              {section.demoTitle}
            </span>
            <span className="mt-4 block text-[15px] leading-7 text-[var(--color-muted)]">{section.demoText}</span>
            <span className="mt-5 inline-flex items-center gap-2 text-[15px] font-medium text-[var(--color-primary)]">
              <span className="link-line pb-0.5">{section.demoCta}</span>
              <ArrowUpRight size={16} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </span>
          </span>
        </motion.button>
      </div>
    </Section>
  );
}
