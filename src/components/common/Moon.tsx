import { motion, useMotionTemplate, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { useEffect } from 'react';

function orbitPosition(angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180;
  return { left: `${50 + 50 * Math.cos(rad)}%`, top: `${50 + 50 * Math.sin(rad)}%` };
}

type MoonProps = {
  tags: string[];
};

/** Hero'daki ışıklı ay: yörüngelerde dönen hizmet etiketleri ve imleçle hafif paralaks. */
export function Moon({ tags }: MoonProps) {
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 18 });
  const sy = useSpring(my, { stiffness: 60, damping: 18 });
  const rotateX = useTransform(sy, (v) => v * -8);
  const rotateY = useTransform(sx, (v) => v * 8);
  const glowX = useTransform(sx, (v) => `${50 + v * 20}%`);
  const glowY = useTransform(sy, (v) => `${50 + v * 20}%`);
  const moonSurface = useMotionTemplate`radial-gradient(circle at ${glowX} ${glowY}, #ffffff 0%, #cdeeff 22%, #9fb8ff 55%, #5b4fd6 82%, #241a6b 100%)`;

  useEffect(() => {
    const handle = (event: PointerEvent) => {
      mx.set(event.clientX / window.innerWidth - 0.5);
      my.set(event.clientY / window.innerHeight - 0.5);
    };
    window.addEventListener('pointermove', handle);
    return () => window.removeEventListener('pointermove', handle);
  }, [mx, my]);

  const inner = tags.slice(0, 3);
  const outer = tags.slice(3, 6);

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[560px] [perspective:1200px]">
      <div className="absolute inset-[12%] rounded-full bg-[radial-gradient(circle,rgba(139,228,255,0.35),rgba(109,107,255,0.18)_45%,transparent_70%)] blur-3xl" />

      {/* Dış yörünge */}
      <div className="absolute inset-0 rounded-full border border-[var(--color-border)] animate-orbit-slow">
        {outer.map((tag, index) => {
          const angle = (index / outer.length) * 360 + 20;
          return (
            <span
              key={tag}
              className="absolute"
              style={orbitPosition(angle)}
            >
              <span className="animate-counter-slow block -translate-x-1/2 -translate-y-1/2">
                <span className="block whitespace-nowrap rounded-full border border-[var(--color-border-strong)] bg-[rgba(8,11,36,0.75)] px-3.5 py-1.5 text-xs font-medium text-[var(--color-ink)] shadow-[0_8px_30px_rgba(4,6,26,0.6)] backdrop-blur-md">
                  {tag}
                </span>
              </span>
            </span>
          );
        })}
      </div>

      {/* İç yörünge */}
      <div className="absolute inset-[16%] rounded-full border border-dashed border-[var(--color-border)] animate-orbit-fast">
        {inner.map((tag, index) => {
          const angle = (index / inner.length) * 360 + 70;
          return (
            <span
              key={tag}
              className="absolute"
              style={orbitPosition(angle)}
            >
              <span className="animate-counter-fast block -translate-x-1/2 -translate-y-1/2">
                <span className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[var(--color-ink)] px-3 py-1 text-xs font-semibold text-[#05071a]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-indigo)]" />
                  {tag}
                </span>
              </span>
            </span>
          );
        })}
      </div>

      {/* Ay */}
      <motion.div
        style={{ rotateX, rotateY }}
        className="absolute inset-[29%] rounded-full [transform-style:preserve-3d] shadow-[0_0_80px_rgba(139,228,255,0.35),0_0_200px_rgba(109,107,255,0.35)]"
      >
        <motion.div
          className="relative h-full w-full overflow-hidden rounded-full"
          style={{ background: moonSurface }}
        >
          {/* Kraterler */}
          <span className="absolute left-[22%] top-[30%] h-[16%] w-[16%] rounded-full bg-[radial-gradient(circle_at_40%_35%,rgba(36,26,107,0.05),rgba(36,26,107,0.28))]" />
          <span className="absolute left-[58%] top-[22%] h-[9%] w-[9%] rounded-full bg-[radial-gradient(circle_at_40%_35%,rgba(36,26,107,0.05),rgba(36,26,107,0.25))]" />
          <span className="absolute left-[46%] top-[58%] h-[22%] w-[22%] rounded-full bg-[radial-gradient(circle_at_40%_35%,rgba(36,26,107,0.04),rgba(36,26,107,0.24))]" />
          <span className="absolute left-[18%] top-[64%] h-[8%] w-[8%] rounded-full bg-[radial-gradient(circle_at_40%_35%,rgba(36,26,107,0.05),rgba(36,26,107,0.25))]" />
          {/* Hilal gölgesi */}
          <span className="absolute -right-[18%] top-0 h-full w-full rounded-full bg-[radial-gradient(circle_at_70%_50%,rgba(4,6,26,0.85),rgba(4,6,26,0.4)_55%,transparent_75%)]" />
        </motion.div>
      </motion.div>
    </div>
  );
}
