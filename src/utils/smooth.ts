import Lenis from 'lenis';

/** Sitenin tek yumuşak kaydırma örneği (Lenis). Yalnızca vitrin sitesinde açılır, admin panelinde yoktur. */
let lenis: Lenis | null = null;
let users = 0;

export function startSmoothScroll(): void {
  users += 1;
  if (lenis || typeof window === 'undefined') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  lenis = new Lenis({
    autoRaf: true,
    lerp: 0.085,
    wheelMultiplier: 0.9,
    anchors: false,
  });
}

export function stopSmoothScroll(): void {
  users = Math.max(0, users - 1);
  if (users === 0 && lenis) {
    lenis.destroy();
    lenis = null;
  }
}

export function getLenis(): Lenis | null {
  return lenis;
}

/** Modal açıkken sayfanın kaymasını durdurur. */
export function pauseSmoothScroll(paused: boolean): void {
  if (!lenis) return;
  if (paused) lenis.stop();
  else lenis.start();
}
