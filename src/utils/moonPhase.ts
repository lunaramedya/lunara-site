/** Ayın evresini tarihten hesaplar (ortalama sinodik ay; birkaç saatlik sapma olabilir). */
const SYNODIC_DAYS = 29.530588853;
// 6 Ocak 2000, 18:14 UTC: bilinen bir yeni ay
const REFERENCE_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);

export type MoonPhaseInfo = {
  /** 0 = yeni ay, 0.5 = dolunay, 1'e yaklaştıkça yeniden yeni ay */
  fraction: number;
  /** Aydınlık kısmın oranı, 0..1 */
  illumination: number;
  /** Yeni aydan bu yana geçen gün */
  ageDays: number;
  name: string;
};

const NAMES: Array<[number, string]> = [
  [1.85, 'Yeni Ay'],
  [5.54, 'Büyüyen Hilal'],
  [9.23, 'İlk Dördün'],
  [12.92, 'Büyüyen Ay'],
  [16.61, 'Dolunay'],
  [20.3, 'Küçülen Ay'],
  [23.99, 'Son Dördün'],
  [27.68, 'Küçülen Hilal'],
  [SYNODIC_DAYS + 1, 'Yeni Ay'],
];

export function getMoonPhase(date: Date = new Date()): MoonPhaseInfo {
  const days = (date.getTime() - REFERENCE_NEW_MOON) / 86_400_000;
  const ageDays = ((days % SYNODIC_DAYS) + SYNODIC_DAYS) % SYNODIC_DAYS;
  const fraction = ageDays / SYNODIC_DAYS;
  const illumination = (1 - Math.cos(2 * Math.PI * fraction)) / 2;
  const name = NAMES.find(([limit]) => ageDays < limit)?.[1] ?? 'Yeni Ay';
  return { fraction, illumination, ageDays, name };
}

/** Birim çember içinde (−1..1) ayın karanlık tarafını çizen SVG yolu. */
export function shadowPath(fraction: number, steps = 48): string {
  const f = ((fraction % 1) + 1) % 1;
  const theta = 2 * Math.PI * f;
  const waxing = f <= 0.5;
  const limb: string[] = [];
  const term: string[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const y = -1 + (2 * i) / steps;
    const w = Math.sqrt(Math.max(0, 1 - y * y));
    const xt = waxing ? Math.cos(theta) * w : -Math.cos(theta) * w;
    limb.push(`${(waxing ? -w : w).toFixed(4)},${y.toFixed(4)}`);
    term.push(`${xt.toFixed(4)},${y.toFixed(4)}`);
  }
  return `M${limb.join(' L')} L${term.reverse().join(' L')} Z`;
}
