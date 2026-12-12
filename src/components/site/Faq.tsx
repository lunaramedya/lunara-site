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
      <SectionHeading index="06" badge={section.badge} title={section.title} subtitle={section.subtitle} />

      <div className="border-t border-[var(--color-border-strong)] lg:ml-[25%]">
        {content.faqs.map((faq, index) => {
          const isOpen = openId === faq.id;
          return (
            <div key={faq.id} className="border-b border-[var(--color-border)]">
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? null : faq.id)}
                className="group grid w-full grid-cols-[48px_1fr_auto] items-baseline gap-4 py-7 text-left"
                aria-expanded={isOpen}
              >
                <span className="mono text-[var(--color-muted)]">{String(index + 1).padStart(2, '0')}</span>
                <span className="text-[19px] font-medium tracking-[-0.01em] text-[var(--color-ink)] transition-colors group-hover:text-[var(--color-primary)] md:text-[22px]">
                  {faq.question}
                </span>
                <Plus size={18} className={cn('text-[var(--color-muted)] transition-transform duration-500', isOpen && 'rotate-45 text-[var(--color-ink)]')} />
              </button>
              <AnimatePresence initial={false}>
                {isOpen ? (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className="overflow-hidden"
                  >
                    <p className="max-w-2xl pb-8 pl-[64px] text-[16px] leading-7 text-[var(--color-muted)]">{faq.answer}</p>
                  </motion.div>
                ) : null}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </Section>
  );
}
