import {
  caseStudies,
  contactInfo,
  faqs,
  kvkkSections,
  marqueeItems,
  navItems,
  phases,
  pricingPlans,
  problemItems,
  services,
  socialLinks,
} from './siteData';

export const defaultContent = {
  navItems,
  marqueeItems,
  problemItems,
  services,
  phases,
  caseStudies,
  pricingPlans,
  faqs,
  contactInfo,
  socialLinks,
  kvkkSections,
  cta: {
    primary: 'Ön görüşme planla',
    secondary: "WhatsApp'tan yaz",
  },
  hero: {
    badge: 'İstanbul · Reklam + Yazılım Stüdyosu',
    titleStart: 'Markanızı',
    titleAccent: 'görünür',
    titleEnd: 'değil, seçilen yapıyoruz.',
    subtitle:
      'Web sitesi, performans reklamı, sosyal medya ve yazılımı tek ekipte topluyoruz. Siz işinize odaklanın; müşterinin sizi bulduğu, güvendiği ve ulaştığı yolu biz kuralım.',
    secondaryCta: 'Neler yapıyoruz?',
    orbitTags: ['Meta Ads', 'Web Sitesi', 'Reels', 'Landing', 'Otomasyon', 'Sosyal Medya'],
  },
  manifesto: {
    badge: 'Neden Lunara',
    text:
      'Çoğu işletme reklama para verir ama müşteriyi karşılayacak bir site, net bir teklif ve takip eden bir süreç kurmaz. Biz bu parçaları tek bir sistemde birleştiriyoruz.',
  },
  servicesSection: {
    badge: 'Hizmetler',
    title: 'Tek ekip, uçtan uca dijital büyüme.',
    subtitle: 'Ayrı ayrı ajanslarla uğraşmayın. Siteniz, reklamınız ve içeriğiniz aynı masada planlanır.',
    ctaTitle: 'Hepsi tek çatı altında',
    ctaText: 'Hangi parçadan başlamanız gerektiğini ilk görüşmede birlikte netleştirelim.',
  },
  processSection: {
    badge: 'Süreç',
    title: 'Dört adımlı, net bir çalışma düzeni.',
    subtitle: 'Dağınık revize döngüleri yerine, net teslim ve düzenli iyileştirme ritmiyle ilerliyoruz.',
  },
  casesSection: {
    badge: 'Seçili işler',
    title: 'Birlikte çalıştığımız markalar.',
    subtitle: 'Uydurma metrik yok. Neyi değiştirdiğimizi ve ne işe yaradığını anlatıyoruz.',
    demoTitle: 'Sıradaki sizin işletmeniz.',
    demoText: 'İşletmenize özel bir demo site taslağı hazırlayalım; beğenirseniz birlikte yayına alalım.',
    demoCta: 'Demo talep et',
  },
  packagesSection: {
    badge: 'Paketler',
    title: 'Şeffaf başlangıç modelleri.',
    subtitle:
      'Paketler başlangıç çerçevesidir. Kapsam, hedef ve ihtiyaca göre keşif görüşmesinde netleşir.',
    footnote: 'Paket bedelleri hizmet kapsamıdır. Reklam bütçesi platformlara ayrıca ödenir.',
  },
  faqSection: {
    badge: 'SSS',
    title: 'Karar vermeden önce.',
    subtitle: 'Çalışma modeli, bütçe ve süreyle ilgili en çok sorulanlar.',
  },
  contactSection: {
    badge: 'İletişim',
    title: 'Projenizi anlatın, yol haritasını birlikte çizelim.',
    subtitle: 'Formu doldurun; size uygun modeli ve ilk adımları netleştirip dönüş yapalım.',
  },
  finalCtaSection: {
    title: 'Nereden başlayacağınızı',
    titleAccent: 'birlikte belirleyelim.',
    subtitle: 'İlk görüşmede işletmenizi dinliyor, nereden başlamanız gerektiğini birlikte belirliyoruz.',
  },
  contactFormOptions: {
    sectorOptions: ['Yeme-İçme', 'Güzellik / Bakım', 'Sağlık / Klinik', 'Eğitim', 'Otomotiv', 'Hizmet', 'Perakende', 'Diğer'],
    serviceOptions: ['Web Sitesi', 'Performans Reklamı', 'Sosyal Medya', 'Reels & İçerik', 'Yazılım & Otomasyon', 'Hepsi'],
    budgetOptions: [
      'Henüz belirlenmedi',
      '15.000 TL altı',
      '15.000 - 30.000 TL',
      '30.000 - 60.000 TL',
      '60.000 TL ve üzeri',
    ],
    goalOptions: ['Daha fazla müşteri', 'Daha fazla randevu', 'Satışları artırmak', 'Marka bilinirliği'],
    creatorSupportOptions: ['Evet', 'Hayır', 'Birlikte karar verelim'],
  },
  kvkkPage: {
    title: 'KVKK Aydınlatma Metni',
    note: 'Bu metin taslaktır. Köşeli parantez içindeki alanlar şirket bilgileri netleştiğinde doldurulacaktır.',
  },
  footer: {
    description:
      'Lunara Medya; web, performans reklamı, sosyal medya ve yazılımı tek ekipte birleştiren İstanbul merkezli bir dijital stüdyodur.',
  },
};

export type SiteContent = typeof defaultContent;
