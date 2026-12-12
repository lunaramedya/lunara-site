import { motion } from 'framer-motion';
import { ArrowUpRight, Bot, Clapperboard, LayoutTemplate, Megaphone, MessagesSquare, type LucideIcon } from 'lucide-react';
import type { PointerEvent } from 'react';
import { useSiteContent } from '../../context/SiteContentContext';
import { cn } from '../../utils/cn';
import { Section, SectionHeading } from '../common/Section';

const icons: Record<string, LucideIcon> = {
  web: LayoutTemplate,
  ads: Megaphone,
  social: MessagesSquare,
  content: Clapperboard,
  software: Bot,
};

// Bento yerleşimi: ilk ve son kart geniş.
const spans = ['lg:col-span-4', 'lg:col-span-2', 'lg:col-span-2', 'lg:col-span-2', 'lg:col-span-2'];

function trackPointer(event: PointerEvent<HTMLElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  event.currentTarget.style.setProperty('--x', `${event.clientX - rect.left}px`);
  event.currentTarget.style.setProperty('--y', `${event.clientY - rect.top}px`);
}

export function Services({ onOpenLeadModal }: { onOpenLeadModal: () => void }) {
  const { content } = useSiteContent();
  const section = content.servicesSection;

  return (
    <Section id="services">
      <SectionHeading badge={section.badge} title={section.title} subtitle={section.subtitle} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        {content.services.map((service, index) => {
          const Icon = icons[service.id] ?? Bot;
          return (
            <motion.article
              key={service.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ delay: (index % 3) * 0.08, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
              onPointerMove={trackPointer}
              className={cn(
                'spotlight group flex min-h-[280px] flex-col justify-between overflow-hidden rounded-[28px] border border-[var(--color-border)] bg-[var(--color-surface)] p-7 backdrop-blur transition-colors hover:border-[var(--color-border-strong)]',
                spans[index] ?? 'lg:col-span-2',
              )}
            >
              <div className="flex items-start justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--color-border)] bg-white/[0.04] text-[var(--color-primary)] transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110">
                  <Icon size={22} />
                </span>
                <span className="font-display text-sm text-[var(--color-muted)]">0{index + 1}</span>
              </div>
              <div className="space-y-4">
                <h3 className="font-display text-2xl font-semibold tracking-[-0.02em] text-[var(--color-ink)] md:text-[1.75rem]">
                  {service.title}
                </h3>
                <p className="max-w-md text-sm leading-6 text-[var(--color-muted)] md:text-[15px]">
                  {service.description}
                </p>
                <ul className="flex flex-wrap gap-2">
                  {service.tags.map((tag, tagIndex) => (
                    <li
                      key={`${tag}-${tagIndex}`}
                      className="rounded-full border border-[var(--color-border)] px-3 py-1 text-xs text-[var(--color-muted)]"
                    >
                      {tag}
                    </li>
                  ))}
                </ul>
              </div>
            </motion.article>
          );
        })}

        <motion.button
          type="button"
          onClick={() => onOpenLeadModal()}
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="group relative flex min-h-[280px] flex-col justify-between overflow-hidden rounded-[28px] bg-[linear-gradient(135deg,#8be4ff,#b49cff_60%,#ffd9f5)] p-7 text-left text-[#05071a] lg:col-span-6"
        >
          <span className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/30 blur-3xl transition-transform duration-700 group-hover:scale-125" />
          <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-[#05071a] text-white transition-transform duration-500 group-hover:rotate-45">
            <ArrowUpRight size={22} />
          </span>
          <span className="relative space-y-3">
            <span className="font-display block text-3xl font-semibold tracking-[-0.03em] md:text-5xl">
              {section.ctaTitle}
            </span>
            <span className="block max-w-lg text-sm leading-6 text-[#05071a]/75 md:text-base">
              {section.ctaText}
            </span>
          </span>
        </motion.button>
      </div>
    </Section>
  );
}
