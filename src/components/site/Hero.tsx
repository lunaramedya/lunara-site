import { motion } from 'framer-motion';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { useSiteContent } from '../../context/SiteContentContext';
import { logEvent } from '../../utils/logging';

type HeroProps = {
  onNavigate: (id: string) => void;
  onOpenLeadModal: () => void;
};

const ease = [0.22, 1, 0.36, 1] as const;

function Bar({ w, className = '' }: { w: string; className?: string }) {
  return <span className={`block h-2 rounded-full bg-[#0d0f1c]/10 ${className}`} style={{ width: w }} />;
}

/** Illustrative product shot: a client website, a reel and a campaign card. No figures, only layout. */
function Showcase() {
  return (
    <div className="relative overflow-hidden rounded-[28px] bg-[var(--color-navy)] px-5 pb-0 pt-10 sm:px-10 sm:pt-14 lg:px-16">
      <div className="hairline-grid on-dark pointer-events-none absolute inset-0 opacity-40" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(185,193,255,0.35),transparent_65%)]"
        aria-hidden="true"
      />

      <div className="relative mx-auto grid max-w-5xl grid-cols-12 items-end gap-4 sm:gap-6">
        {/* Browser */}
        <div className="col-span-12 overflow-hidden rounded-t-2xl bg-white shadow-[0_-20px_60px_rgba(0,0,0,0.25)] sm:col-span-9">
          <div className="flex items-center gap-2 border-b border-black/5 px-4 py-3">
            <span className="h-2.5 w-2.5 rounded-full bg-black/10" />
            <span className="h-2.5 w-2.5 rounded-full bg-black/10" />
            <span className="h-2.5 w-2.5 rounded-full bg-black/10" />
            <span className="ml-3 h-5 flex-1 rounded-md bg-black/[0.04]" />
          </div>
          <div className="grid gap-6 p-5 sm:grid-cols-2 sm:p-8">
            <div className="space-y-4">
              <Bar w="40%" className="bg-[var(--color-primary)]/40" />
              <span className="block h-4 w-[90%] rounded-full bg-[#0d0f1c]/80" />
              <span className="block h-4 w-[70%] rounded-full bg-[#0d0f1c]/80" />
              <div className="space-y-2 pt-1">
                <Bar w="95%" />
                <Bar w="80%" />
              </div>
              <div className="flex gap-2 pt-2">
                <span className="h-8 w-28 rounded-full bg-[#0d0f1c]" />
                <span className="h-8 w-24 rounded-full border border-black/15" />
              </div>
            </div>
            <div className="hidden aspect-[4/3] rounded-xl bg-[linear-gradient(135deg,#e7e9ff,#f3efe6)] sm:block" />
          </div>
          <div className="hidden grid-cols-3 gap-4 border-t border-black/5 p-8 sm:grid">
            {[0, 1, 2].map((i) => (
              <div key={i} className="space-y-2">
                <span className="block h-8 w-8 rounded-lg bg-[var(--color-primary)]/15" />
                <Bar w="70%" />
                <Bar w="90%" />
              </div>
            ))}
          </div>
        </div>

        {/* Phone */}
        <div className="col-span-3 hidden sm:block">
          <div className="mb-6 rounded-2xl bg-white/95 p-3 shadow-xl">
            <div className="flex items-center gap-2">
              <span className="h-6 w-6 rounded-full bg-[linear-gradient(135deg,#4353d6,#b9c1ff)]" />
              <Bar w="55%" />
            </div>
            <div className="mt-3 space-y-1.5">
              <Bar w="100%" />
              <Bar w="75%" />
            </div>
          </div>
          <div className="overflow-hidden rounded-t-[26px] border-[6px] border-b-0 border-[#1f2654] bg-[#1f2654]">
            <div className="relative aspect-[9/14] rounded-t-[20px] bg-[linear-gradient(160deg,#4353d6_0%,#8f9cff_55%,#f1e6ff_100%)]">
              <div className="absolute inset-x-3 bottom-3 space-y-1.5">
                <span className="block h-2 w-2/3 rounded-full bg-white/80" />
                <span className="block h-2 w-1/2 rounded-full bg-white/60" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Hero({ onNavigate, onOpenLeadModal }: HeroProps) {
  const { content } = useSiteContent();
  const { hero } = content;

  return (
    <section id="hero" className="relative pt-[120px] sm:pt-[148px]">
      <div className="container-x">
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease }}
          className="eyebrow flex items-center gap-2.5"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-primary)]" />
          {hero.badge}
        </motion.p>

        <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:items-end">
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.05, ease }}
            className="font-display text-[clamp(2.75rem,7.2vw,6rem)] font-medium leading-[0.98] tracking-[-0.045em] text-[var(--color-ink)] lg:col-span-9"
          >
            {hero.titleStart} <span className="text-[var(--color-muted)]">{hero.titleAccent}</span> {hero.titleEnd}
          </motion.h1>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.15, ease }}
            className="space-y-7 lg:col-span-3 lg:pb-3"
          >
            <p className="text-base leading-7 text-[var(--color-muted)]">{hero.subtitle}</p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onOpenLeadModal()}
                className="group inline-flex h-12 items-center gap-2 rounded-full bg-[var(--color-ink)] px-6 text-[15px] font-medium text-white transition hover:bg-[var(--color-navy-soft)]"
              >
                {content.cta.primary}
                <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
              </button>
              <a
                href={`https://wa.me/${content.contactInfo.whatsapp}`}
                target="_blank"
                rel="noreferrer"
                onClick={() => logEvent({ eventType: 'cta', eventName: 'whatsapp_click', metadata: { source: 'hero' } })}
                className="inline-flex h-12 items-center gap-2 rounded-full border border-[var(--color-border-strong)] px-5 text-[15px] font-medium text-[var(--color-ink)] transition hover:border-[var(--color-ink)]"
              >
                <MessageCircle size={16} />
                {content.cta.secondary}
              </a>
            </div>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.25, ease }}
          className="mt-14 sm:mt-20"
        >
          <Showcase />
        </motion.div>

        <div className="grid grid-cols-2 border-b border-[var(--color-border)] md:grid-cols-4">
          {content.services.filter((s) => ['web', 'ads', 'social', 'software'].includes(s.id)).map((service, index) => (
            <button
              key={service.id}
              type="button"
              onClick={() => onNavigate('services')}
              className="group flex items-center justify-between gap-3 border-[var(--color-border)] py-6 pr-4 text-left max-md:[&:nth-child(odd)]:border-r md:[&:not(:last-child)]:border-r md:px-5 md:first:pl-0"
            >
              <span>
                <span className="block text-xs tabular-nums text-[var(--color-muted)]">0{index + 1}</span>
                <span className="mt-1 block text-[15px] font-medium text-[var(--color-ink)]">{service.title}</span>
              </span>
              <ArrowRight size={15} className="shrink-0 text-[var(--color-muted)] transition group-hover:translate-x-0.5 group-hover:text-[var(--color-ink)]" />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
