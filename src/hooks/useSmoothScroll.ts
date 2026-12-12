import { useCallback } from 'react';
import { getLenis } from '../utils/smooth';

export function useSmoothScroll(offset = 84) {
  return useCallback(
    (id: string) => {
      const target = document.getElementById(id);

      if (!target) {
        return;
      }

      const lenis = getLenis();
      if (lenis) {
        lenis.scrollTo(target, {
          offset: -offset,
          duration: 1.4,
          easing: (t: number) => 1 - Math.pow(1 - t, 4),
        });
      } else {
        const top = target.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({ top, behavior: 'smooth' });
      }
      window.history.replaceState(null, '', `#${id}`);
    },
    [offset],
  );
}
