import { motion } from 'framer-motion';
import { ArrowUpRight, Plus } from 'lucide-react';
import { useSiteContent } from '../../context/SiteContentContext';
import { Section, SectionHeading } from '../common/Section';

export function Work({ onOpenLeadModal }: { onOpenLeadModal: () => void }) {
  const { content } = useSiteContent();
  const section = content.casesSection;

  return (
    <Section id="work">
      <SectionHeading badge={section.badge} title={section.title} subtitle={section.subtitle} />

      <div className="grid gap-5 lg:grid-cols-3">
        {content.caseStudies.map((item, index) => (
          <motion.article
            key={item.id}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ delay: index * 0.1, duration: 0.6 }}
            className="group flex flex-col overflow-hidden rounded-[28px] border border-[var(--color-border)] bg-[var(--color-surface)]"
          >
            <div className="relative flex aspect-[16/10] items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_30%_20%,rgba(139,228,255,0.16),transparent_55%),radial-gradient(circle_at_80%_80%,rgba(180,156,255,0.18),transparent_50%)]">
              <div className="absolute inset-0 opacity-40 [background-image:linear-gradient(rgba(160,172,255,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(160,172,255,0.08)_1px,transparent_1px)] [background-size:32px_32px]" />
              {item.image ? (
                <img
                  src={item.image}
                  alt={`${item.title} logosu`}
                  loading="lazy"
                  className="relative max-h-16 w-auto max-w-[70%] object-contain transition-transform duration-700 group-hover:scale-105"
                />
              ) : (
                <span className="font-display relative text-6xl font-semibold tracking-[-0.04em] text-moon transition-transform duration-700 group-hover:scale-105">
                  {item.monogram ?? item.title.slice(0, 2)}
                </span>
              )}
              <span className="absolute left-5 top-5 rounded-full border border-[var(--color-border)] bg-[rgba(4,6,26,0.6)] px-3 py-1 text-xs text-[var(--color-muted)] backdrop-blur">
                {item.category}
              </span>
            </div>
            <div className="flex flex-1 flex-col gap-5 p-7">
              <h3 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[var(--color-ink)]">
                {item.title}
              </h3>
              <dl className="space-y-4 text-sm leading-6">
                {(
                  [
                    ['Sorun', 'challenge'],
                    ['Ne yaptık', 'changed'],
                    ['Sonuç', 'impact'],
                  ] as const
                )
                  .filter(([, key]) => Boolean(item[key]))
                  .map(([label, key]) => (
                  <div key={key} className="grid grid-cols-[88px_1fr] gap-3">
                    <dt className="font-medium text-[var(--color-ink)]/80">{label}</dt>
                    <dd className="text-[var(--color-muted)]">
                      {item[key]}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </motion.article>
        ))}

        <motion.button
          type="button"
          onClick={() => onOpenLeadModal()}
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.2, duration: 0.6 }}
          className="group flex min-h-[420px] flex-col items-start justify-between rounded-[28px] border border-dashed border-[var(--color-border-strong)] p-7 text-left transition hover:border-[var(--color-primary)] hover:bg-white/[0.02]"
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-full border border-[var(--color-border-strong)] text-[var(--color-primary)] transition-transform duration-500 group-hover:rotate-90">
            <Plus size={24} />
          </span>
          <span className="space-y-4">
            <span className="font-display block text-3xl font-semibold tracking-[-0.03em] text-[var(--color-ink)]">
              {section.demoTitle}
            </span>
            <span className="block text-sm leading-6 text-[var(--color-muted)]">
              {section.demoText}
            </span>
            <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--color-primary)]">
              {section.demoCta}
              <ArrowUpRight size={16} className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </span>
          </span>
        </motion.button>
      </div>
    </Section>
  );
}
