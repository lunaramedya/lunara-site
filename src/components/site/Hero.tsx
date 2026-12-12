import { motion } from 'framer-motion';
import { ArrowDown, ArrowUpRight, MessageCircle } from 'lucide-react';
import { useSiteContent } from '../../context/SiteContentContext';
import { logEvent } from '../../utils/logging';
import { Moon } from '../common/Moon';

type HeroProps = {
  onNavigate: (id: string) => void;
  onOpenLeadModal: () => void;
};

const rise = {
  hidden: { opacity: 0, y: 28 },
  show: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: 0.12 * i, duration: 0.8, ease: [0.22, 1, 0.36, 1] },
  }),
};

export function Hero({ onNavigate, onOpenLeadModal }: HeroProps) {
  const { content } = useSiteContent();
  const { hero } = content;

  return (
    <section id="hero" className="relative mx-auto flex min-h-[100svh] max-w-7xl items-center px-5 pb-16 pt-32 sm:px-8 lg:pt-28">
      <div className="grid w-full items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="relative z-10 space-y-8">
          <motion.span
            custom={0}
            variants={rise}
            initial="hidden"
            animate="show"
            className="inline-flex items-center gap-2 rounded-full border border-[var(--color-border)] bg-white/[0.03] px-4 py-2 text-xs font-medium uppercase tracking-[0.22em] text-[var(--color-muted)] backdrop-blur"
          >
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--color-primary)] opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--color-primary)]" />
            </span>
            {hero.badge}
          </motion.span>

          <h1 className="font-display text-[clamp(2.9rem,8.4vw,6.6rem)] font-semibold leading-[0.92] tracking-[-0.045em] text-[var(--color-ink)]">
            <motion.span custom={1} variants={rise} initial="hidden" animate="show" className="block">
              {hero.titleStart}{' '}
              <span className="font-serif-accent text-moon pr-2 text-[1.08em]">
                {hero.titleAccent}
              </span>
            </motion.span>
            <motion.span custom={2} variants={rise} initial="hidden" animate="show" className="block">
              {hero.titleEnd}
            </motion.span>
          </h1>

          <motion.p
            custom={3}
            variants={rise}
            initial="hidden"
            animate="show"
            className="max-w-xl text-base leading-7 text-[var(--color-muted)] md:text-lg md:leading-8"
          >
            {hero.subtitle}
          </motion.p>

          <motion.div custom={4} variants={rise} initial="hidden" animate="show" className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenLeadModal()}
              className="group inline-flex h-14 items-center gap-2 rounded-full bg-[var(--color-ink)] pl-6 pr-2 text-base font-semibold text-[#05071a] transition hover:bg-white"
            >
              {content.cta.primary}
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#05071a] text-[var(--color-ink)] transition-transform group-hover:rotate-45">
                <ArrowUpRight size={18} />
              </span>
            </button>
            <a
              href={`https://wa.me/${content.contactInfo.whatsapp}`}
              target="_blank"
              rel="noreferrer"
              onClick={() => logEvent({ eventType: 'cta', eventName: 'whatsapp_click', metadata: { source: 'hero' } })}
              className="inline-flex h-14 items-center gap-2 rounded-full border border-[var(--color-border-strong)] px-6 text-base font-medium text-[var(--color-ink)] transition hover:border-[var(--color-primary)] hover:bg-white/5"
            >
              <MessageCircle size={18} />
              {content.cta.secondary}
            </a>
          </motion.div>

          <motion.button
            type="button"
            custom={5}
            variants={rise}
            initial="hidden"
            animate="show"
            onClick={() => onNavigate('services')}
            className="group inline-flex items-center gap-3 text-sm text-[var(--color-muted)] hover:text-[var(--color-ink)]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--color-border)]">
              <ArrowDown size={15} className="transition-transform group-hover:translate-y-0.5" />
            </span>
            {hero.secondaryCta}
          </motion.button>
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.4, ease: [0.22, 1, 0.36, 1] }}
          className="relative"
        >
          <Moon tags={hero.orbitTags} />
        </motion.div>
      </div>
    </section>
  );
}
