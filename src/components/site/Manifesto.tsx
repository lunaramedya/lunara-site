import { motion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { useRef } from 'react';
import { useSiteContent } from '../../context/SiteContentContext';
import { Section } from '../common/Section';

function Word({ word, progress, range }: { word: string; progress: MotionValue<number>; range: [number, number] }) {
  const opacity = useTransform(progress, range, [0.12, 1]);
  const blur = useTransform(progress, range, ['blur(4px)', 'blur(0px)']);
  const y = useTransform(progress, range, ['0.18em', '0em']);
  return (
    <motion.span style={{ opacity, filter: blur, y }} className="mr-[0.24em] inline-block">
      {word}
    </motion.span>
  );
}

export function Manifesto() {
  const { content } = useSiteContent();
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 85%', 'end 50%'] });
  const words = content.manifesto.text.split(' ');

  return (
    <Section id="manifesto" className="border-t-0">
      <div className="grid gap-8 lg:grid-cols-12">
        <p className="mono flex items-center gap-3 pt-4 text-[var(--color-muted)] lg:col-span-3">
          <span className="text-[var(--color-primary)]">01</span>
          <span className="h-px w-6 bg-[var(--color-border-strong)]" />
          {content.manifesto.badge}
        </p>
        <p
          ref={ref}
          className="font-display text-[clamp(1.75rem,3.6vw,3.25rem)] font-normal leading-[1.14] tracking-[-0.03em] text-[var(--color-ink)] lg:col-span-9"
        >
          {words.map((word, index) => (
            <Word key={`${word}-${index}`} word={word} progress={scrollYProgress} range={[index / words.length, (index + 1) / words.length]} />
          ))}
        </p>
      </div>

      <div className="mt-24 grid border-t border-[var(--color-border)] sm:grid-cols-2 lg:grid-cols-4">
        {content.problemItems.map((item, index) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-40px' }}
            transition={{ delay: index * 0.08, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            className="border-b border-[var(--color-border)] py-8 sm:pr-8 lg:border-b-0 lg:border-r lg:px-8 lg:first:pl-0 lg:last:border-r-0"
          >
            <span className="mono text-[var(--color-muted)]">Sorun / 0{index + 1}</span>
            <h3 className="mt-6 text-xl font-medium tracking-[-0.015em] text-[var(--color-ink)]">{item.title}</h3>
            <p className="mt-3 text-[15px] leading-7 text-[var(--color-muted)]">{item.description}</p>
          </motion.div>
        ))}
      </div>
    </Section>
  );
}
