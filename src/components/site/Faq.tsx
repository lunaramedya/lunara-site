import { AnimatePresence, motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useSiteContent } from '../../context/SiteContentContext';
import { cn } from '../../utils/cn';
import { Section } from '../common/Section';

export function Faq() {
  const { content } = useSiteContent();
  const section = content.faqSection;
  const [openId, setOpenId] = useState<string | null>(content.faqs[0]?.id ?? null);

  return (
    <Section id="faq" className="bg-[var(--color-surface)]">
      <div className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <p className="eyebrow flex items-center gap-3">
            <span className="tabular-nums text-[var(--color-ink)]">06</span>
            <span>{section.badge}</span>
          </p>
          <h2 className="font-display mt-6 text-[clamp(2.1rem,4vw,3.4rem)] font-medium leading-[1.04] tracking-[-0.035em] text-[var(--color-ink)]">
            {section.title}
          </h2>
          {section.subtitle ? (
            <p className="mt-5 max-w-md text-[15px] leading-7 text-[var(--color-muted)]">{section.subtitle}</p>
          ) : null}
        </div>

        <div className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)] lg:col-span-7">
          {content.faqs.map((faq) => {
            const isOpen = openId === faq.id;
            return (
              <div key={faq.id}>
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? null : faq.id)}
                  className="flex w-full items-center justify-between gap-6 py-6 text-left"
                  aria-expanded={isOpen}
                >
                  <span className="text-lg font-medium tracking-[-0.01em] text-[var(--color-ink)]">
                    {faq.question}
                  </span>
                  <span
                    className={cn(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--color-border)] text-[var(--color-ink)] transition-transform duration-300',
                      isOpen && 'rotate-45 bg-[var(--color-bg)]',
                    )}
                  >
                    <Plus size={16} />
                  </span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen ? (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="max-w-2xl pb-6 text-[15px] leading-7 text-[var(--color-muted)]">
                        {faq.answer}
                      </p>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </Section>
  );
}
