import { motion, useAnimationFrame, useMotionValue, useScroll, useSpring, useTransform, useVelocity } from 'framer-motion';
import { useRef } from 'react';
import { useSiteContent } from '../../context/SiteContentContext';

const wrap = (min: number, max: number, v: number) => {
  const range = max - min;
  return ((((v - min) % range) + range) % range) + min;
};

/** Kaydırma hızına göre hızlanan, yön değiştiren ve hafifçe eğilen şerit. */
export function Marquee() {
  const { content } = useSiteContent();
  const items = [...content.marqueeItems, ...content.marqueeItems, ...content.marqueeItems];

  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  const smooth = useSpring(velocity, { damping: 50, stiffness: 400 });
  const factor = useTransform(smooth, [-1500, 0, 1500], [-4, 0, 4], {
    clamp: false,
  });
  const skew = useTransform(smooth, [-2000, 0, 2000], [6, 0, -6]);
  const x = useTransform(baseX, (v) => `${wrap(-33.333, 0, v)}%`);
  const direction = useRef(-1);

  useAnimationFrame((_, delta) => {
    let move = direction.current * 0.9 * (delta / 1000);
    const f = factor.get();
    if (f < 0) direction.current = 1;
    else if (f > 0) direction.current = -1;
    move += direction.current * Math.abs(move) * Math.abs(f);
    baseX.set(baseX.get() + move);
  });

  return (
    <div className="relative overflow-hidden border-y border-[var(--color-border)] py-6">
      <div className="[mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]" aria-hidden="true">
        <motion.div style={{ x, skewX: skew }} className="flex w-max items-center">
          {items.map((item, index) => (
            <span key={`${item}-${index}`} className="flex items-center whitespace-nowrap">
              <span
                className={
                  index % 2 === 0
                    ? 'font-display px-8 text-[clamp(1.6rem,3.2vw,2.8rem)] font-medium tracking-[-0.03em] text-[var(--color-ink)]'
                    : 'serif-i px-8 text-[clamp(1.7rem,3.4vw,3rem)] text-[var(--color-primary)]'
                }
              >
                {item}
              </span>
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-primary)]/70" />
            </span>
          ))}
        </motion.div>
      </div>
      <span className="sr-only">{content.marqueeItems.join(', ')}</span>
    </div>
  );
}
