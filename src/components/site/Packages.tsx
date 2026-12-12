import { motion } from 'framer-motion';
import { useSiteContent } from '../../context/SiteContentContext';
import type { PricingPlan } from '../../types/site';
import { cn } from '../../utils/cn';
import { Section, SectionHeading } from '../common/Section';

type PackagesProps = {
  onOpenLeadModal: (plan?: PricingPlan | null, source?: 'package_card' | 'generic_cta') => void;
};

export function Packages({ onOpenLeadModal }: PackagesProps) {
  const { content } = useSiteContent();
  const section = content.packagesSection;

  return (
    <Section id="packages">
      <SectionHeading index="05" badge={section.badge} title={section.title} subtitle={section.subtitle} />

      {section.offer ? (
        <div className="mb-8 flex items-center gap-3 rounded-full border border-[var(--color-primary)]/40 bg-[var(--color-primary)]/10 px-5 py-3 text-[15px] text-[var(--color-ink)] sm:w-fit">
          <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--color-primary)] shadow-[0_0_12px_var(--color-primary)]" />
          {section.offer}
        </div>
      ) : null}

      <div className="grid gap-px border-y border-[var(--color-border-strong)] bg-[var(--color-border)] md:grid-cols-2 xl:grid-cols-4">
        {content.pricingPlans.map((plan, index) => (
          <motion.article
            key={plan.id}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ delay: index * 0.1, duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              'relative flex flex-col p-8 md:p-10 xl:p-8',
              plan.recommended ? 'panel-moon bg-[var(--color-bg)]' : 'bg-[var(--color-bg)]',
            )}
          >
            <div className="flex items-center justify-between gap-3">
              <span className="mono text-[var(--color-muted)]">0{index + 1}</span>
              {plan.badge ? <span className="mono text-[var(--color-ink)]">{plan.badge}</span> : null}
            </div>
            <h3 className="font-display mt-10 text-[2rem] font-medium tracking-[-0.03em] text-[var(--color-ink)]">{plan.name}</h3>
            <p className="mt-3 min-h-[3.5rem] text-[15px] leading-7 text-[var(--color-muted)]">{plan.bestFor}</p>

            <div className="mt-8 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-[var(--color-border)] pb-8">
              <p className="font-display text-[3rem] font-medium leading-none xl:text-[2.6rem] tracking-[-0.05em] text-[var(--color-ink)]">
                {plan.priceTRY}
              </p>
              {plan.period ? <span className="mono text-[var(--color-muted)]">{plan.period}</span> : null}
            </div>

            <ul className="mt-8 flex-1 space-y-3.5">
              {plan.includes.map((line, lineIndex) => (
                <li
                  key={`${plan.id}-${lineIndex}`}
                  className="grid grid-cols-[22px_1fr] text-[15px] leading-6 text-[var(--color-ink)]"
                >
                  <span className="mt-[0.6em] h-px w-3 bg-[var(--color-ink)]/50" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>

            <p className="mt-8 text-sm leading-6 text-[var(--color-muted)]">{plan.outcome}</p>

            <button
              type="button"
              onClick={() => onOpenLeadModal(plan, 'package_card')}
              className={cn(
                'mt-8 h-12 text-[15px] font-medium transition',
                plan.recommended
                  ? 'bg-[#120c02] text-[var(--color-bg)] hover:bg-[#2a1d06]'
                  : 'border border-[var(--color-border-strong)] text-[var(--color-ink)] hover:border-[var(--color-primary)] hover:bg-[var(--color-primary)] hover:text-[var(--color-on-primary)]',
              )}
            >
              Bu paketle başla
            </button>
          </motion.article>
        ))}
      </div>

      <p className="mono mt-8 text-[var(--color-muted)]">{section.footnote}</p>
    </Section>
  );
}
