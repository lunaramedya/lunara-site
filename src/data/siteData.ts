import type {
  CaseStudy,
  ContactInfo,
  FaqItem,
  LegalSection,
  NavItem,
  PhaseStep,
  PricingPlan,
  ProblemItem,
  ServiceItem,
  SocialLink,
} from '../types/site';

export const navItems: NavItem[] = [
  { id: 'services', label: 'Hizmetler', href: '#services' },
  { id: 'process', label: 'Süreç', href: '#process' },
  { id: 'work', label: 'İşler', href: '#work' },
  { id: 'packages', label: 'Paketler', href: '#packages' },
  { id: 'faq', label: 'SSS', href: '#faq' },
  { id: 'contact', label: 'İletişim', href: '#contact' },
];

export const marqueeItems: string[] = [
  'Web Sitesi',
  'Landing Page',
  'Meta Ads',
  'Sosyal Medya Yönetimi',
  'Reels & İçerik',
  'Yazılım',
  'Otomasyon',
  'Marka Dili',
];

export const problemItems: ProblemItem[] = [
  {
    id: 'problem-traffic',
    title: 'Reklam var, dönüşüm hattı yok',
    description:
      'Trafik geliyor ama teklif, sayfa ve aksiyon akışı birleşmediği için bütçe görünürlüğe gidiyor.',
  },
  {
    id: 'problem-site',
    title: 'Site var, karar akışı yok',
    description:
      'Görünüm güçlü olsa da kullanıcıyı net başvuru adımına taşıyan ticari yapı eksik kalıyor.',
  },
  {
    id: 'problem-content',
    title: 'İçerik var, performans mantığı yok',
    description:
      'Kreatif üretimi kampanya hedeflerine bağlanmadığında talep kalitesi ve maliyet dengesi bozuluyor.',
  },
  {
    id: 'problem-consistency',
    title: 'Mesaj dağınık, güven zayıf',
    description:
      'Site, reklam ve sosyal medya farklı dil konuştuğunda marka algısı parçalanıyor.',
  },
];

export const services: ServiceItem[] = [
  {
    id: 'web',
    title: 'Web Sitesi & Landing Page',
    description:
      'Hızlı, mobil öncelikli ve satış odaklı sayfalar. Ziyaretçiyi forma, aramaya ya da WhatsApp’a taşıyan net bir akış kuruyoruz.',
    tags: ['Kurumsal site', 'Landing', 'Mobil uyum'],
  },
  {
    id: 'ads',
    title: 'Performans Reklamı',
    description:
      'Meta reklamlarını hedefe göre kurar, kreatifleri test eder, bütçeyi veriye bakarak yönetiriz.',
    tags: ['Meta Ads', 'Kreatif test', 'Dönüşüm takibi'],
  },
  {
    id: 'social',
    title: 'Sosyal Medya Yönetimi',
    description:
      'Marka dilinize uygun içerik planı, paylaşım takvimi ve düzenli hesap yönetimi.',
    tags: ['İçerik planı', 'Takvim', 'Hesap yönetimi'],
  },
  {
    id: 'content',
    title: 'Reels & İçerik Üretimi',
    description:
      'Hem reklamda hem organikte çalışacak kısa videolar: fikir, senaryo, çekim ve kurgu.',
    tags: ['Reels', 'Senaryo', 'Kurgu'],
  },
  {
    id: 'software',
    title: 'Yazılım & Otomasyon',
    description:
      'Randevu, teklif, form ve müşteri takibini otomatikleştiren, işinize özel yazılım çözümleri.',
    tags: ['Özel yazılım', 'Entegrasyon', 'Otomasyon'],
  },
];

export const phases: PhaseStep[] = [
  {
    id: 'new-moon',
    phase: 'Yeni Ay',
    title: 'Keşif',
    description: 'Hedefinizi, teklifinizi, kitlenizi ve bugünkü dijital durumunuzu birlikte netleştiriyoruz.',
  },
  {
    id: 'crescent',
    phase: 'Hilal',
    title: 'Kurgu',
    description: 'Mesaj, kreatif, reklam ve site yapısını tek bir plana bağlıyoruz.',
  },
  {
    id: 'half-moon',
    phase: 'İlk Dördün',
    title: 'Yayın',
    description: 'Site ve kampanyalar yayına alınır, ölçüm altyapısı devreye girer.',
  },
  {
    id: 'full-moon',
    phase: 'Dolunay',
    title: 'Büyüme',
    description: 'Veriye bakarak zayıf parçaları güçlendiriyor, çalışanı büyütüyoruz.',
  },
];

export const caseStudies: CaseStudy[] = [
  {
    id: 'master',
    title: 'Master Service',
    category: 'Otomotiv',
    challenge:
      'Teknik yetkinlik güçlü olmasına rağmen dijitalde servis otoritesini ve hızlı aksiyon akışını hissettiren yapı eksikti.',
    changed:
      'Bilgi mimarisi, iletişim katmanları ve görsel kontrast servis güveni merkezinde yeniden inşa edildi.',
    impact:
      'Kullanıcılar doğru bilgiye daha hızlı ulaştı; iletişim adımı daha az sürtünme ile tamamlanır hale geldi.',
    image: '/master-logo.png',
  },
  {
    id: 'fabrika',
    title: 'Fabrika Eğitim Akademi',
    category: 'Eğitim',
    changed:
      'Programları, hizmetleri ve branş derslerini tek yerde toplayan web sitesini kurduk. Ücretsiz seviye analizi başvurusu, bursluluk sınavı duyurusu, branşa göre WhatsApp bilgi hattı ve panelden güncellenen kazananlar listesi ekledik. Sosyal medya hesaplarını da biz yönetiyoruz.',
    image: '/fabrika-logo.png',
    monogram: 'FEA',
  },
];

export const pricingPlans: PricingPlan[] = [
  {
    id: 'foundation',
    name: 'Başlangıç',
    priceTRY: '15.000 ₺',
    badge: 'Dijital temel',
    bestFor: 'Dijital temelini güçlü bir yapıda toplamak isteyen işletmeler.',
    description: 'Güven veren bir web varlığı ve net bir iletişim akışı kurar.',
    outcome: 'Güçlü ilk izlenim, daha net başvuru akışı',
    includes: [
      'Tek sayfa web sitesi veya landing kurulumu',
      'Mesaj ve teklif hiyerarşisi',
      'Form ve WhatsApp aksiyon akışı',
      'Mobil uyum ve hızlı yayına alma',
    ],
  },
  {
    id: 'demand',
    name: 'Büyüme',
    priceTRY: '25.000 ₺',
    badge: 'En çok tercih edilen',
    bestFor: 'Reklam ve siteyi birlikte çalıştırmak isteyen markalar.',
    description: 'Talep üretimi için reklam ve dönüşüm katmanını birlikte işletir.',
    outcome: 'Daha nitelikli talep, daha sağlıklı reklam verimi',
    includes: [
      'Landing + Meta Ads başlangıç altyapısı',
      'Performans kreatif ve mesaj seti',
      'Dönüşüm takibi ve ilk optimizasyon',
      'Aylık performans değerlendirmesi',
    ],
    recommended: true,
  },
  {
    id: 'operator',
    name: 'Operasyon',
    priceTRY: '35.000 ₺',
    badge: 'Aylık yönetim',
    bestFor: 'Sürekli test ve iyileştirmeyle büyümek isteyen işletmeler.',
    description: 'Aylık büyüme operasyonu ile düzenli bir performans ritmi kurar.',
    outcome: 'Sürdürülebilir büyüme, veriye dayalı kararlar',
    includes: [
      'Meta Ads aylık yönetim ve optimizasyon',
      'Kreatif test planı ve yenileme',
      'Site performans iyileştirmeleri',
      'Haftalık değerlendirme ve öncelikli destek',
    ],
  },
];

export const faqs: FaqItem[] = [
  {
    id: 'f1',
    question: 'Kimlerle çalışıyorsunuz?',
    answer:
      'Yerel işletmeler, hizmet markaları ve kişisel markalarla çalışıyoruz. Her başvuruda önce proje uyumunu birlikte değerlendiriyoruz.',
  },
  {
    id: 'f2',
    question: 'Sadece web sitesi yaptırabilir miyim?',
    answer:
      'Evet. Ancak en güçlü etki web, reklam ve dönüşüm akışı birlikte kurgulandığında oluşur.',
  },
  {
    id: 'f3',
    question: 'Reklam bütçesi paket ücretine dahil mi?',
    answer:
      'Hayır. Paket bedelleri hizmet kapsamıdır. Reklam bütçesi platformlara ayrıca ödenir.',
  },
  {
    id: 'f4',
    question: 'Yayın ve teslim süresi neye göre değişiyor?',
    answer:
      'Kapsam, içeriklerin hazır olma düzeyi ve reklam altyapısına göre değişir. Keşif sonrası net takvim paylaşırız.',
  },
  {
    id: 'f5',
    question: 'Sonuçlar ne zaman görünmeye başlar?',
    answer:
      'Web tarafındaki etki yayına yakın hissedilir. Reklam tarafında sağlıklı yorum için genelde 2-6 haftalık veri gerekir.',
  },
  {
    id: 'f6',
    question: 'Uzaktan çalışıyor musunuz?',
    answer: 'Evet. Süreçlerimizi dijital ve planlı şekilde yönetiyoruz; İstanbul içinde yüz yüze de görüşebiliriz.',
  },
  {
    id: 'f7',
    question: 'Fiyatlandırma nasıl netleşiyor?',
    answer:
      'Paketler başlangıç çerçevesidir. Nihai teklif; kapsam, içerik yoğunluğu ve operasyon ihtiyacına göre netleşir.',
  },
];

export const contactInfo: ContactInfo = {
  phone: '0546 628 71 11',
  email: 'lunaramedya@gmail.com',
  whatsapp: '905466287111',
  instagramHandle: '@lunaramedya',
  instagramUrl: 'https://instagram.com/lunaramedya',
};

export const socialLinks: SocialLink[] = [
  { id: 'instagram', label: 'Instagram', href: 'https://instagram.com/lunaramedya' },
];

export const kvkkSections: LegalSection[] = [
  {
    id: 'controller',
    heading: '1. Veri sorumlusu',
    body:
      '6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") kapsamında veri sorumlusu [Şirket unvanı], [Adres], [MERSİS / Vergi no]. İletişim: [KVKK başvuru e-posta adresi].',
  },
  {
    id: 'data',
    heading: '2. İşlenen kişisel veriler',
    body:
      'Web sitemizdeki formlar aracılığıyla paylaştığınız ad soyad, telefon, e-posta, firma adı, Instagram hesabı ve mesaj içeriği ile site kullanımına ilişkin teknik kayıtlar. [Gerekirse güncellenecek]',
  },
  {
    id: 'purpose',
    heading: '3. İşleme amaçları',
    body:
      'Talebinize dönüş yapmak, teklif hazırlamak, hizmet sözleşmesi öncesi görüşmeleri yürütmek ve sitenin güvenliğini sağlamak. [Hukuki danışmanla netleştirilecek]',
  },
  {
    id: 'basis',
    heading: '4. Hukuki sebep ve toplama yöntemi',
    body:
      'Veriler, web sitesindeki formlar ve iletişim kanalları üzerinden elektronik ortamda toplanır; KVKK m.5/2 kapsamındaki [ilgili hukuki sebepler] dayanak alınır.',
  },
  {
    id: 'transfer',
    heading: '5. Aktarım',
    body:
      'Veriler, hizmet aldığımız barındırma, e-posta ve veri tabanı sağlayıcılarıyla [sağlayıcı adları ve ülkeleri] paylaşılabilir. [Yurt dışı aktarım durumu netleştirilecek]',
  },
  {
    id: 'rights',
    heading: '6. Haklarınız',
    body:
      'KVKK m.11 kapsamındaki haklarınızı kullanmak için [başvuru kanalı] üzerinden bize ulaşabilirsiniz.',
  },
];
