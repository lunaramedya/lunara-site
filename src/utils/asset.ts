/** public/ içindeki bir dosyanın adresi. Site farklı bir alt yolda (ör. önizleme) açılsa da doğru yeri gösterir. */
export function asset(path: string): string {
  if (/^(https?:|data:|blob:)/.test(path)) return path;
  return import.meta.env.BASE_URL.replace(/\/$/, '') + '/' + path.replace(/^\.?\//, '');
}
