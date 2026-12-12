import { motion } from 'framer-motion';
import { useSiteContent } from '../../context/SiteContentContext';

export function Manifesto() {
  const { content } = useSiteContent();

  return (
    <section id="manifesto" className="scroll-mt-24 py-24 md:py-32">
      <div className="container-x">
        <div className="eyebrow flex items-center gap-4 border-t border-[var(--color-border-strong)] pt-5">
          <span className="tabular-nums text-[var(--color-ink)]">01</span>
          <span>{content.manifesto.badge}</span>
        </div>

        <div className="mt-10 grid gap-12 lg:grid-cols-12">
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="font-display text-[clamp(1.6rem,3.2vw,2.6rem)] font-normal leading-[1.22] tracking-[-0.025em] text-[var(--color-ink)] lg:col-span-9"
          >
            {content.manifesto.text}
          </motion.p>
        </div>

        <div className="mt-16 grid border-t border-[var(--color-border)] sm:grid-cols-2 lg:grid-cols-4">
          {content.problemItems.map((item, index) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ delay: index * 0.06, duration: 0.5 }}
              className="border-b border-[var(--color-border)] py-8 sm:pr-8 lg:border-b-0 lg:[&:not(:last-child)]:border-r lg:[&:not(:first-child)]:pl-8"
            >
              <span className="text-xs tabular-nums text-[var(--color-muted)]">0{index + 1}</span>
              <h3 className="mt-4 text-lg font-medium tracking-[-0.01em] text-[var(--color-ink)]">{item.title}</h3>
              <p className="mt-3 text-[15px] leading-7 text-[var(--color-muted)]">{item.description}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
