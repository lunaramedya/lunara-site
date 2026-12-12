import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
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

      <div className="grid gap-6 lg:grid-cols-3 lg:items-stretch">
        {content.pricingPlans.map((plan, index) => (
          <motion.article
            key={plan.id}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ delay: index * 0.08, duration: 0.5 }}
            className={cn(
              'relative flex flex-col rounded-2xl p-8',
              plan.recommended
                ? 'on-dark bg-[var(--color-navy)] shadow-[0_30px_80px_-30px_rgba(15,20,51,0.55)]'
                : 'border border-[var(--color-border)] bg-[var(--color-surface)]',
            )}
          >
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-xl font-medium tracking-[-0.01em] text-[var(--color-ink)]">{plan.name}</h3>
              {plan.badge ? (
                <span
                  className={cn(
                    'rounded-full px-3 py-1 text-xs font-medium',
                    plan.recommended ? 'bg-[var(--color-accent)] text-[#0f1433]' : 'border border-[var(--color-border)] text-[var(--color-muted)]',
                  )}
                >
                  {plan.badge}
                </span>
              ) : null}
            </div>
            <p className="mt-3 min-h-[3rem] text-[15px] leading-6 text-[var(--color-muted)]">{plan.bestFor}</p>
            <div className="mt-8 flex items-baseline gap-2">
              <p className="font-display text-5xl font-medium tracking-[-0.045em] text-[var(--color-ink)]">{plan.priceTRY}</p>
              <span className="text-sm text-[var(--color-muted)]">başlangıç</span>
            </div>

            <ul className="mt-8 flex-1 space-y-3 border-t border-[var(--color-border)] pt-6">
              {plan.includes.map((line, lineIndex) => (
                <li key={`${plan.id}-${lineIndex}`} className="flex gap-3 text-[15px] leading-6 text-[var(--color-ink)]">
                  <Check size={17} className="mt-1 shrink-0 text-[var(--color-primary)]" />
                  <span className="flex-1">{line}</span>
                </li>
              ))}
            </ul>

            <p className="mt-6 border-t border-[var(--color-border)] pt-5 text-sm leading-6 text-[var(--color-muted)]">
              {plan.outcome}
            </p>

            <button
              type="button"
              onClick={() => onOpenLeadModal(plan, 'package_card')}
              className={cn(
                'mt-6 h-12 rounded-full text-[15px] font-medium transition',
                plan.recommended
                  ? 'bg-white text-[#0f1433] hover:bg-[var(--color-accent)]'
                  : 'bg-[var(--color-ink)] text-white hover:bg-[var(--color-navy-soft)]',
              )}
            >
              Bu paketle başla
            </button>
          </motion.article>
        ))}
      </div>

      <p className="mt-10 text-sm text-[var(--color-muted)]">{section.footnote}</p>
    </Section>
  );
}
