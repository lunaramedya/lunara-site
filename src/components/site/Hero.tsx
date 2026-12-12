import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import { useSiteContent } from '../../context/SiteContentContext';
import { logEvent } from '../../utils/logging';
import { getMoonPhase } from '../../utils/moonPhase';
import { LunarDisc } from '../common/LunarDisc';
import { Cursor } from '../fx/Cursor';
import { Magnetic, RevealWords } from '../fx/RevealWords';
import { startSmoothScroll, stopSmoothScroll } from '../../utils/smooth';

type HeroProps = {
  onNavigate: (id: string) => void;
  onOpenLeadModal: () => void;
};

const ease = [0.22, 1, 0.36, 1] as const;

export function Hero({ onNavigate, onOpenLeadModal }: HeroProps) {
  const { content } = useSiteContent();
  const { hero } = content;
  const ref = useRef<HTMLElement>(null);
  const tonight = useMemo(() => getMoonPhase(), []);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end start'],
  });
  const moonY = useTransform(scrollYProgress, [0, 1], ['0%', '22%']);
  const moonRotate = useTransform(scrollYProgress, [0, 1], [0, 8]);
  const fade = useTransform(scrollYProgress, [0, 0.8], [1, 0]);
  const titleY = useTransform(scrollYProgress, [0, 1], ['0%', '-18%']);

  useEffect(() => {
    startSmoothScroll();
    return () => stopSmoothScroll();
  }, []);

  return (
    <section id="hero" ref={ref} className="relative min-h-[100svh] overflow-hidden">
      <Cursor />
      {/* Ay */}
      <motion.div
        style={{ y: moonY, rotate: moonRotate }}
        className="pointer-events-none absolute right-[-38vw] top-[96px] w-[118vw] sm:right-[-22vw] sm:w-[80vw] lg:right-[-9vw] lg:top-1/2 lg:w-[min(64vw,96vh)] lg:-translate-y-1/2"
        aria-hidden="true"
      >
        <div className="moon-glow absolute inset-[-18%]" />
        <motion.div initial={{ opacity: 0, scale: 1.06 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 2.2, ease }}>
          <LunarDisc size="lg" priority className="w-full" />
        </motion.div>
      </motion.div>
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,transparent_35%,#08090d_92%)] lg:bg-[linear-gradient(90deg,#08090d_18%,rgba(8,9,13,0.55)_48%,transparent_72%),linear-gradient(180deg,transparent_70%,#08090d)]" />

      <motion.div style={{ opacity: fade }} className="container-x relative flex min-h-[100svh] flex-col pb-10 pt-[104px]">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2, duration: 1 }}
          className="mono flex flex-wrap items-center justify-between gap-x-8 gap-y-3 text-[var(--color-muted)]"
        >
          <span>{hero.badge}</span>
          <span className="flex items-center gap-2.5">
            <LunarDisc fraction={tonight.fraction} className="w-4" />
            Bu gece · {tonight.name} · %{Math.round(tonight.illumination * 100)}
          </span>
        </motion.div>

        <div className="mt-auto pt-[46vh] sm:pt-[38vh] lg:pt-16">
          <motion.h1
            style={{ y: titleY }}
            className="font-display max-w-[15ch] text-[clamp(2.9rem,8.6vw,8.2rem)] font-medium leading-[0.9] tracking-[-0.05em] text-[var(--color-ink)]"
          >
            <RevealWords
              immediate
              delay={0.35}
              stagger={0.07}
              parts={[
                { text: hero.titleStart },
                {
                  text: hero.titleAccent,
                  className: 'serif-i text-[var(--color-primary)]',
                },
                { text: hero.titleEnd },
              ]}
            />
          </motion.h1>

          <div className="mt-12 grid gap-8 border-t border-[var(--color-border)] pt-8 md:grid-cols-12 md:items-end">
            <motion.p
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.8, duration: 0.9, ease }}
              className="max-w-md text-[16px] leading-7 text-[var(--color-muted)] md:col-span-5"
            >
              {hero.subtitle}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.95, duration: 0.9, ease }}
              className="flex flex-wrap items-center gap-x-6 gap-y-4 md:col-span-5"
            >
              <Magnetic>
                <button
                  type="button"
                  onClick={() => onOpenLeadModal()}
                  className="group inline-flex h-14 items-center gap-3 bg-[var(--color-ink)] px-7 text-[15px] font-medium text-[#08090d] transition hover:bg-[var(--color-primary-strong)]"
                >
                  {content.cta.primary}
                  <ArrowUpRight
                    size={17}
                    className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  />
                </button>
              </Magnetic>
              <a
                href={`https://wa.me/${content.contactInfo.whatsapp}`}
                target="_blank"
                rel="noreferrer"
                onClick={() =>
                  logEvent({
                    eventType: 'cta',
                    eventName: 'whatsapp_click',
                    metadata: { source: 'hero' },
                  })
                }
                className="link-line pb-1 text-[15px] text-[var(--color-ink)]"
              >
                {content.cta.secondary}
              </a>
            </motion.div>

            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.2, duration: 1 }}
              onClick={() => onNavigate('services')}
              className="mono group hidden items-center justify-end gap-3 text-[var(--color-muted)] transition hover:text-[var(--color-ink)] md:col-span-2 md:flex"
            >
              {hero.secondaryCta}
              <ArrowDown size={14} className="transition-transform group-hover:translate-y-0.5" />
            </motion.button>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
