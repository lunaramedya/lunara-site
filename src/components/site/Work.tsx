import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { useSiteContent } from '../../context/SiteContentContext';
import { Section, SectionHeading } from '../common/Section';

export function Work({ onOpenLeadModal }: { onOpenLeadModal: () => void }) {
  const { content } = useSiteContent();
  const section = content.casesSection;

  return (
    <Section id="work" className="bg-[var(--color-surface)]">
      <SectionHeading index="04" badge={section.badge} title={section.title} subtitle={section.subtitle} />

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {content.caseStudies.map((item, index) => (
          <motion.article
            key={item.id}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ delay: index * 0.08, duration: 0.5 }}
            className="group flex flex-col"
          >
            <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg)]">
              {item.image ? (
                <img
                  src={item.image}
                  alt={`${item.title} logosu`}
                  loading="lazy"
                  className="max-h-20 w-auto max-w-[60%] object-contain transition-transform duration-700 group-hover:scale-[1.04]"
                />
              ) : (
                <span className="font-display text-6xl font-medium tracking-[-0.05em] text-[var(--color-ink)] transition-transform duration-700 group-hover:scale-[1.04]">
                  {item.monogram ?? item.title.slice(0, 2)}
                </span>
              )}
            </div>
            <div className="mt-5 flex items-baseline justify-between gap-4">
              <h3 className="text-xl font-medium tracking-[-0.01em] text-[var(--color-ink)]">{item.title}</h3>
              <span className="eyebrow shrink-0">{item.category}</span>
            </div>
            <dl className="mt-4 space-y-3 border-t border-[var(--color-border)] pt-4 text-[15px] leading-6">
              {(
                [
                  ['Sorun', 'challenge'],
                  ['Ne yaptık', 'changed'],
                  ['Sonuç', 'impact'],
                ] as const
              )
                .filter(([, key]) => Boolean(item[key]))
                .map(([label, key]) => (
                  <div key={key} className="grid grid-cols-[92px_1fr] gap-3">
                    <dt className="text-[var(--color-ink)]">{label}</dt>
                    <dd className="text-[var(--color-muted)]">{item[key]}</dd>
                  </div>
                ))}
            </dl>
          </motion.article>
        ))}

        <motion.button
          type="button"
          onClick={() => onOpenLeadModal()}
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.15, duration: 0.5 }}
          className="on-dark group relative flex min-h-[360px] flex-col justify-between overflow-hidden rounded-2xl bg-[var(--color-navy)] p-8 text-left"
        >
          <div className="hairline-grid absolute inset-0 opacity-40" aria-hidden="true" />
          <span className="eyebrow relative">Sıradaki proje</span>
          <span className="relative space-y-4">
            <span className="font-display block text-3xl font-medium leading-tight tracking-[-0.03em] text-[var(--color-ink)]">
              {section.demoTitle}
            </span>
            <span className="block text-[15px] leading-7 text-[var(--color-muted)]">{section.demoText}</span>
            <span className="inline-flex items-center gap-2 text-[15px] font-medium text-[var(--color-ink)]">
              {section.demoCta}
              <ArrowUpRight size={16} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </span>
          </span>
        </motion.button>
      </div>
    </Section>
  );
}
