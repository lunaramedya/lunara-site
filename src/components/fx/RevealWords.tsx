import { motion, useReducedMotion } from 'framer-motion';
import { Fragment, type ReactNode } from 'react';

const ease = [0.16, 1, 0.3, 1] as const;

type Part = { text: string; className?: string };

/**
 * Başlığı kelime kelime açar: her kelime kendi maskesinin altından hafif eğimle ve buğudan netleşerek yükselir.
 * `parts` ile bir bölümü (ör. serif vurgu) ayrı sınıfla yazmak mümkün.
 */
export function RevealWords({
  parts,
  delay = 0,
  stagger = 0.055,
  immediate = false,
}: {
  parts: Part[];
  delay?: number;
  stagger?: number;
  /** true: sayfa açılınca oynar (hero). false: görünür alana girince. */
  immediate?: boolean;
}) {
  const reduce = useReducedMotion();
  const words: { word: string; className?: string }[] = [];
  parts.forEach((part) => {
    part.text
      .split(/\s+/)
      .filter(Boolean)
      .forEach((word) => words.push({ word, className: part.className }));
  });

  const trigger = immediate
    ? { animate: 'shown' as const }
    : {
        whileInView: 'shown' as const,
        viewport: { once: true, margin: '-12% 0px' },
      };

  return (
    <motion.span initial="hidden" {...trigger} className="inline">
      {words.map(({ word, className }, index) => (
        <Fragment key={`${word}-${index}`}>
          <span className="inline-block overflow-hidden pb-[0.12em] align-top -mb-[0.12em]">
            <motion.span
              className={`inline-block will-change-transform ${className ?? ''}`}
              variants={{
                hidden: reduce ? { opacity: 0 } : { y: '110%', rotate: 4, opacity: 0, filter: 'blur(8px)' },
                shown: {
                  y: '0%',
                  rotate: 0,
                  opacity: 1,
                  filter: 'blur(0px)',
                  transition: {
                    delay: delay + index * stagger,
                    duration: 1.15,
                    ease,
                  },
                },
              }}
            >
              {word}
            </motion.span>
          </span>
          {index < words.length - 1 ? ' ' : null}
        </Fragment>
      ))}
    </motion.span>
  );
}

/** Fareyi hafifçe takip eden "mıknatıs" sarmalayıcı; dokunmatik ekranlarda hareketsiz kalır. */
export function Magnetic({ children, strength = 0.28 }: { children: ReactNode; strength?: number }) {
  return (
    <span
      className="inline-block transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
      onPointerMove={(event) => {
        if (event.pointerType !== 'mouse') return;
        const el = event.currentTarget;
        const rect = el.getBoundingClientRect();
        const x = (event.clientX - rect.left - rect.width / 2) * strength;
        const y = (event.clientY - rect.top - rect.height / 2) * strength;
        el.style.transform = `translate(${x}px, ${y}px)`;
      }}
      onPointerLeave={(event) => {
        event.currentTarget.style.transform = '';
      }}
    >
      {children}
    </span>
  );
}
