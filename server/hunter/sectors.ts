// Sektöre göre demo varsayılanları: renk, örnek hizmet başlıkları ve temsili fotoğraflar.
// Temsili fotoğraflar Unsplash Lisansı ile ücretsiz kullanılabilir (unsplash.com/license); demo sayfasında "temsili" diye işaretlenir.
import type { DemoFamily } from './demo.js';

export type Sector = {
  key: string;
  label: string;
  family: DemoFamily;
  primary: string;
  accent: string;
  services: string[];
  stock: string[]; // images.unsplash.com/photo-<id>
  serif: boolean; // başlıklarda zarif tırnaklı yazı
};

export const SECTORS: Sector[] = [
  { key: 'kafe', label: 'Kafe', family: 'yeme_icme', primary: '#4a2c20', accent: '#e0a458', services: ['Kahve çeşitleri', 'Tatlılar', 'Kahvaltı', 'Paket servis'], stock: ['1501339847302-ac426a4a7cbb', '1495474472287-4d71bcdd2085'], serif: true },
  { key: 'firin', label: 'Fırın ve pastane', family: 'yeme_icme', primary: '#5a3418', accent: '#f0b964', services: ['Günlük ekmek', 'Pastalar', 'Kurabiyeler', 'Özel sipariş'], stock: ['1509440159596-0249088772ff', '1495474472287-4d71bcdd2085'], serif: true },
  { key: 'restoran', label: 'Restoran', family: 'yeme_icme', primary: '#6b2418', accent: '#f2b84b', services: ['Menü', 'Rezervasyon', 'Paket servis', 'Özel günler'], stock: ['1517248135467-4c7edcad34c4', '1504674900247-0877df9cc836', '1766832255363-c9f060ade8b0'], serif: true },
  { key: 'berber', label: 'Berber', family: 'guzellik', primary: '#1f1d1b', accent: '#c8a165', services: ['Saç kesimi', 'Sakal tıraşı', 'Çocuk tıraşı', 'Bakım'], stock: ['1585747860715-2ba37e788b70', '1503951914875-452162b0f3f1'], serif: false },
  { key: 'kuafor', label: 'Kuaför', family: 'guzellik', primary: '#4a2440', accent: '#e8b4c8', services: ['Kesim ve fön', 'Boya', 'Saç bakımı', 'Gelin saçı'], stock: ['1626379501846-0df4067b8bb9', '1626383137804-ff908d2753a2'], serif: true },
  { key: 'guzellik', label: 'Güzellik merkezi', family: 'guzellik', primary: '#5b2a4a', accent: '#f0c6d6', services: ['Cilt bakımı', 'Manikür ve pedikür', 'Kirpik ve kaş', 'Masaj'], stock: ['1544161515-4ab6ce6db874', '1604654894610-df63bc536371'], serif: true },
  { key: 'dis', label: 'Diş kliniği', family: 'saglik', primary: '#0e4a6b', accent: '#5fc4d9', services: ['Muayene', 'Diş temizliği', 'Dolgu', 'Estetik diş hekimliği'], stock: ['1629909613654-28e377c37b09'], serif: false },
  { key: 'klinik', label: 'Klinik', family: 'saglik', primary: '#0f4c5c', accent: '#7fd1c7', services: ['Muayene', 'Kontrol', 'Tedavi', 'Randevu'], stock: ['1629909613654-28e377c37b09'], serif: false },
  { key: 'veteriner', label: 'Veteriner', family: 'saglik', primary: '#1f5240', accent: '#f2c14e', services: ['Muayene', 'Aşı takibi', 'Bakım', 'Kontrol'], stock: ['1628009368231-7bb7cfcb0def'], serif: false },
  { key: 'spor', label: 'Spor salonu', family: 'hizmet', primary: '#16181d', accent: '#d7f25c', services: ['Üyelik', 'Kişisel antrenman', 'Grup dersleri', 'Programlar'], stock: ['1534438327276-14e5300c3a48'], serif: false },
  { key: 'oto', label: 'Oto servis', family: 'hizmet', primary: '#1b2430', accent: '#f08a24', services: ['Periyodik bakım', 'Arıza tespiti', 'Lastik', 'Kaporta'], stock: ['1619642751034-765dfdf7c58e'], serif: false },
  { key: 'egitim', label: 'Eğitim', family: 'hizmet', primary: '#1d3a5f', accent: '#f6c445', services: ['Kurslar', 'Birebir ders', 'Grup dersleri', 'Ön görüşme'], stock: ['1503676260728-1c00da094a0b'], serif: false },
  { key: 'emlak', label: 'Emlak', family: 'hizmet', primary: '#23324a', accent: '#d9b26f', services: ['Satılık', 'Kiralık', 'Değerleme', 'Danışmanlık'], stock: ['1560518883-ce09059eeffa'], serif: true },
  { key: 'butik', label: 'Butik', family: 'magaza', primary: '#2b2320', accent: '#d8a48f', services: ['Yeni sezon', 'Kombin önerileri', 'Hediye', 'Mağazada deneme'], stock: ['1567401893414-76b7b1e5a7a5'], serif: true },
  { key: 'cicek', label: 'Çiçekçi', family: 'magaza', primary: '#3c2a4d', accent: '#f4a7b9', services: ['Buketler', 'Saksı çiçekleri', 'Özel gün aranjmanları', 'Sipariş'], stock: ['1487070183336-b863922373d4'], serif: true },
  { key: 'kuyumcu', label: 'Kuyumcu', family: 'magaza', primary: '#2a1f14', accent: '#d4af37', services: ['Altın', 'Pırlanta', 'Alyans', 'Takı tamiri'], stock: ['1515562141207-7a88fb7ce338'], serif: true },
  { key: 'magaza', label: 'Mağaza', family: 'magaza', primary: '#1f2b24', accent: '#c9a96e', services: ['Ürünler', 'Yeni gelenler', 'Hediye', 'Sipariş'], stock: ['1567401893414-76b7b1e5a7a5'], serif: false },
  { key: 'hizmet', label: 'Hizmet', family: 'hizmet', primary: '#1d3a5f', accent: '#f0a03c', services: ['Keşif', 'Uygulama', 'Bakım', 'Destek'], stock: ['1497366216548-37526070297c'], serif: false },
];

const RULES: Array<[string, RegExp]> = [
  ['kafe', /(cafe|coffee|kafe|kahve|çay ?evi|tea)/],
  ['firin', /(bakery|fırın|firin|pastane|pastry|patisserie|börek|simit)/],
  ['restoran', /(restaurant|restoran|lokanta|kebap|kebab|pizza|burger|meyhane|ocakbaşı|balık|food|meal|dessert|tatlı|(?:^|[^a-z])bar(?:[^a-z]|$)|pub)/],
  ['berber', /(barber|berber|erkek kuaför)/],
  ['guzellik', /(beauty|nail|spa\b|güzellik|guzellik|cilt|makyaj|epilasyon|lazer|masaj|massage|tattoo|dövme)/],
  ['kuafor', /(hair|kuaför|kuafor|salon)/],
  ['dis', /(dentist|dental|diş|dis hekim|ağız)/],
  ['veteriner', /(veterinar|veteriner|pet|evcil)/],
  ['klinik', /(doctor|clinic|hospital|health|physio|klinik|doktor|sağlık|fizyo|psikolog|diyetisyen|eczane|pharmacy)/],
  ['spor', /(gym|fitness|spor|pilates|yoga|crossfit)/],
  ['oto', /(car_repair|car repair|auto|oto|lastik|kaporta|servis)/],
  ['egitim', /(school|education|kurs|eğitim|egitim|akademi|dershane|etüt|tutor)/],
  ['emlak', /(real_estate|real estate|emlak|gayrimenkul)/],
  ['cicek', /(florist|çiçek|cicek|flower)/],
  ['kuyumcu', /(jewel|kuyum|altın|pırlanta)/],
  ['butik', /(clothing|butik|giyim|moda|fashion|boutique|ayakkabı)/],
  ['magaza', /(store|shop|market|mağaza|magaza|mobilya)/],
];

export function sectorByKey(key: string | null | undefined) {
  return SECTORS.find((s) => s.key === key) ?? null;
}

/** Kategori ve Google türlerinden en yakın sektörü bulur. Aile elle değiştirildiyse o ailenin varsayılanına düşer. */
export function guessSector(category: string | null, types: string[] = [], family?: DemoFamily): Sector {
  const text = `${category ?? ''} ${types.join(' ')}`.toLocaleLowerCase('tr-TR');
  for (const [key, re] of RULES) {
    if (re.test(text)) {
      const s = sectorByKey(key)!;
      if (!family || s.family === family) return s;
    }
  }
  const fallback: Record<DemoFamily, string> = { yeme_icme: 'restoran', guzellik: 'guzellik', saglik: 'klinik', hizmet: 'hizmet', magaza: 'magaza' };
  return sectorByKey(fallback[family ?? 'hizmet'])!;
}

export function stockUrl(id: string, w: number) {
  return `https://images.unsplash.com/photo-${id}?w=${w}&q=75&auto=format&fit=crop`;
}
