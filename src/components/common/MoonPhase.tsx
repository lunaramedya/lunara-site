type MoonPhaseProps = {
  /** 0 = yeni ay, 1 = dolunay */
  fill: number;
  size?: number;
  id: string;
};

/** Ay evresini SVG maskesiyle çizer; süreç adımlarında kullanılır. */
export function MoonPhase({ fill, size = 56, id }: MoonPhaseProps) {
  const r = 24;
  const clamped = Math.max(0, Math.min(1, fill));
  // Aydınlık kısmı soldan sağa kayan gölge dairesiyle maskeliyoruz.
  const shadowX = 26 + clamped * 52;

  return (
    <svg width={size} height={size} viewBox="0 0 52 52" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-lit`} cx="35%" cy="35%" r="75%">
          <stop offset="0%" stopColor="#f4fbff" />
          <stop offset="55%" stopColor="#bfe9ff" />
          <stop offset="100%" stopColor="#9d8cff" />
        </radialGradient>
        <mask id={`${id}-mask`}>
          <rect width="52" height="52" fill="black" />
          <circle cx="26" cy="26" r={r} fill="white" />
          {clamped < 1 ? <circle cx={shadowX - 52 + 26} cy="26" r={r} fill="black" /> : null}
        </mask>
      </defs>
      <circle cx="26" cy="26" r={r} fill="rgba(160,172,255,0.1)" stroke="rgba(160,190,255,0.35)" strokeWidth="1" />
      {clamped > 0 ? <circle cx="26" cy="26" r={r} fill={`url(#${id}-lit)`} mask={`url(#${id}-mask)`} /> : null}
    </svg>
  );
}
