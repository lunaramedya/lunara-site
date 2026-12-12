import { useId } from 'react';
import { cn } from '../../utils/cn';
import { asset } from '../../utils/asset';
import { shadowPath } from '../../utils/moonPhase';

type LunarDiscProps = {
  /** 0 = yeni ay, 0.5 = dolunay. Verilmezse dolunay çizilir. */
  fraction?: number;
  size?: 'sm' | 'lg';
  className?: string;
  priority?: boolean;
};

/** Ay görseli (disk, görselin %95'i) ve üstüne evreye göre yumuşak kenarlı gölge. Gölgede hafif "dünya ışığı" kalır. */
export function LunarDisc({ fraction = 0.5, size = 'sm', className, priority }: LunarDiscProps) {
  const id = useId().replace(/:/g, '');
  const showShadow = Math.abs(fraction - 0.5) > 0.004;

  return (
    <div className={cn('relative aspect-square select-none', className)}>
      <img
        src={asset(size === 'lg' ? 'moon/moon-1200.webp' : 'moon/moon-560.webp')}
        alt=""
        aria-hidden="true"
        draggable={false}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        className="absolute inset-0 h-full w-full"
      />
      {showShadow ? (
        <svg viewBox="-1 -1 2 2" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <defs>
            <filter id={`${id}-soft`} x="-10%" y="-10%" width="120%" height="120%">
              <feGaussianBlur stdDeviation="0.018" />
            </filter>
            <clipPath id={`${id}-clip`}>
              <circle cx="0" cy="0" r="0.948" />
            </clipPath>
          </defs>
          <g clipPath={`url(#${id}-clip)`}>
            <path d={shadowPath(fraction)} transform="scale(0.95)" fill="#08090d" fillOpacity="0.94" filter={`url(#${id}-soft)`} />
          </g>
        </svg>
      ) : null}
    </div>
  );
}
