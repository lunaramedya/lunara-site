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
      <SectionHeading badge={section.badge} title={section.title} subtitle={section.subtitle} />

      <div className="grid gap-5 lg:grid-cols-3">
        {content.pricingPlans.map((plan, index) => (
          <motion.article
            key={plan.id}
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ delay: index * 0.1, duration: 0.6 }}
            className={cn(
              'relative flex flex-col rounded-[28px] p-7 md:p-8',
              plan.recommended
                ? 'glow-border shadow-[0_30px_90px_rgba(109,107,255,0.25)] lg:-translate-y-4'
                : 'border border-[var(--color-border)] bg-[var(--color-surface)]',
            )}
          >
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[var(--color-ink)]">
                {plan.name}
              </h3>
              {plan.badge ? (
                <span
                  className={cn(
                    'rounded-full px-3 py-1 text-xs font-medium',
                    plan.recommended ? 'bg-[var(--color-ink)] text-[#05071a]' : 'border border-[var(--color-border)] text-[var(--color-muted)]',
                  )}
                >
                  {plan.badge}
                </span>
              ) : null}
            </div>
            <p className="mt-3 text-sm leading-6 text-[var(--color-muted)]">
              {plan.bestFor}
            </p>
            <p className="font-display mt-8 text-5xl font-semibold tracking-[-0.04em] text-[var(--color-ink)]">
              {plan.priceTRY}
            </p>
            <p className="mt-1 text-xs uppercase tracking-[0.2em] text-[var(--color-muted)]">başlangıç</p>

            <ul className="mt-8 flex-1 space-y-3 border-t border-[var(--color-border)] pt-6">
              {plan.includes.map((line, lineIndex) => (
                <li key={`${plan.id}-${lineIndex}`} className="flex gap-3 text-sm leading-6 text-[var(--color-ink)]/90">
                  <Check size={18} className="mt-0.5 shrink-0 text-[var(--color-primary)]" />
                  <span className="flex-1">
                    {line}
                  </span>
                </li>
              ))}
            </ul>

            <p className="mt-6 rounded-2xl bg-white/[0.04] px-4 py-3 text-sm text-[var(--color-muted)]">
              <span className="text-[var(--color-ink)]">Sonuç: </span>
              {plan.outcome}
            </p>

            <button
              type="button"
              onClick={() => onOpenLeadModal(plan, 'package_card')}
              className={cn(
                'mt-6 h-12 rounded-full text-sm font-semibold transition',
                plan.recommended
                  ? 'bg-[var(--color-ink)] text-[#05071a] hover:bg-white'
                  : 'border border-[var(--color-border-strong)] text-[var(--color-ink)] hover:border-[var(--color-primary)] hover:bg-white/5',
              )}
            >
              Bu paketle başla
            </button>
          </motion.article>
        ))}
      </div>

      <p className="mt-10 text-center text-sm text-[var(--color-muted)]">
        {section.footnote}
      </p>
    </Section>
  );
}
