import { AnimatePresence, motion } from 'framer-motion';
import { Plus } from 'lucide-react';
import { useState } from 'react';
import { useSiteContent } from '../../context/SiteContentContext';
import { cn } from '../../utils/cn';
import { Section, SectionHeading } from '../common/Section';

export function Faq() {
  const { content } = useSiteContent();
  const section = content.faqSection;
  const [openId, setOpenId] = useState<string | null>(content.faqs[0]?.id ?? null);

  return (
    <Section id="faq">
      <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
        <SectionHeading badge={section.badge} title={section.title} subtitle={section.subtitle} />

        <div className="divide-y divide-[var(--color-border)] border-y border-[var(--color-border)]">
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
                  <span className="font-display text-lg font-medium tracking-[-0.01em] text-[var(--color-ink)] md:text-xl">
                    {faq.question}
                  </span>
                  <span
                    className={cn(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--color-border)] text-[var(--color-primary)] transition-transform duration-300',
                      isOpen && 'rotate-45 bg-white/5',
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
                      <p className="max-w-2xl pb-6 text-sm leading-7 text-[var(--color-muted)] md:text-base">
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
