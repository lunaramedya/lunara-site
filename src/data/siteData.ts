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
    description: 'Trafik geliyor ama teklif, sayfa ve aksiyon akışı birleşmediği için bütçe görünürlüğe gidiyor.',
  },
  {
    id: 'problem-site',
    title: 'Site var, karar akışı yok',
    description: 'Görünüm güçlü olsa da kullanıcıyı net başvuru adımına taşıyan ticari yapı eksik kalıyor.',
  },
  {
    id: 'problem-content',
    title: 'İçerik var, performans mantığı yok',
    description: 'Kreatif üretimi kampanya hedeflerine bağlanmadığında talep kalitesi ve maliyet dengesi bozuluyor.',
  },
  {
    id: 'problem-consistency',
    title: 'Mesaj dağınık, güven zayıf',
    description: 'Site, reklam ve sosyal medya farklı dil konuştuğunda marka algısı parçalanıyor.',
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
    description: 'Meta reklamlarını hedefe göre kurar, kreatifleri test eder, bütçeyi veriye bakarak yönetiriz.',
    tags: ['Meta Ads', 'Kreatif test', 'Dönüşüm takibi'],
  },
  {
    id: 'social',
    title: 'Sosyal Medya Yönetimi',
    description: 'Marka dilinize uygun içerik planı, paylaşım takvimi ve düzenli hesap yönetimi.',
    tags: ['İçerik planı', 'Takvim', 'Hesap yönetimi'],
  },
  {
    id: 'content',
    title: 'Reels & İçerik Üretimi',
    description: 'Hem reklamda hem organikte çalışacak kısa videolar: fikir, senaryo, çekim ve kurgu.',
    tags: ['Reels', 'Senaryo', 'Kurgu'],
  },
  {
    id: 'software',
    title: 'Yazılım & Otomasyon',
    description: 'Randevu, teklif, form ve müşteri takibini otomatikleştiren, işinize özel yazılım çözümleri.',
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
    changed: 'Bilgi mimarisi, iletişim katmanları ve görsel kontrast servis güveni merkezinde yeniden inşa edildi.',
    impact: 'Kullanıcılar doğru bilgiye daha hızlı ulaştı; iletişim adımı daha az sürtünme ile tamamlanır hale geldi.',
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
    name: 'Web Sitesi',
    priceTRY: '15.000 ₺',
    period: 'tek sefer',
    badge: 'İlk adım',
    bestFor: 'İnternette düzgün bir vitrini olmayan, hızlıca yayına çıkmak isteyen işletmeler.',
    description: 'Mobil uyumlu, hızlı ve müşteriyi WhatsApp’a yönlendiren bir web sitesi kurar.',
    outcome: 'Yayından sonra bakım ve barındırma aylık 2.000 ₺.',
    includes: [
      '5 sayfaya kadar mobil uyumlu site',
      'WhatsApp, arama ve form butonları',
      'Google Haritalar işletme kaydı düzenlemesi',
      'Alan adı ve barındırma kurulumu',
    ],
  },
  {
    id: 'demand',
    name: 'Sosyal Medya',
    priceTRY: '9.900 ₺',
    period: '/ ay',
    badge: 'Instagram yönetimi',
    bestFor: 'Instagram’ı düzenli ve özenli yürüsün isteyen yerel işletmeler.',
    description: 'Hesabı içerik planından çekime kadar her ay biz yönetiriz.',
    outcome: 'En az 3 ay çalışırız. Çekimler İstanbul içinde yerinde yapılır.',
    includes: [
      'Ayda 8 paylaşım ve 4 Reels',
      'Yerinde fotoğraf ve video çekimi',
      'İçerik takvimi ve metinler',
      'Aylık kısa durum raporu',
    ],
  },
  {
    id: 'ads',
    name: 'Reklam Yönetimi',
    priceTRY: '20.000 ₺',
    period: '/ ay',
    badge: 'Meta reklamları',
    bestFor: 'Instagram ve Facebook reklamlarıyla düzenli yeni müşteri bulmak isteyen işletmeler.',
    description: 'Meta reklamlarını kurar, her hafta takip eder ve bütçeyi en iyi çalışan reklama kaydırırız.',
    outcome: 'Reklam bütçesi hariçtir, Meta’ya doğrudan ödenir.',
    includes: [
      'Meta reklam hesabı kurulumu ve yönetimi',
      'Hedef kitle ve kreatif testleri',
      'Reklam metinleri ve görselleri',
      'Aylık reklam raporu ve görüşme',
    ],
    recommended: true,
  },
  {
    id: 'operator',
    name: 'Web + Reklam',
    priceTRY: '25.000 ₺',
    period: '/ ay',
    badge: 'Site kurulumu 12.000 ₺',
    bestFor: 'Hem yeni bir siteye hem de o siteye müşteri getirecek reklamlara ihtiyacı olanlar.',
    description: 'Web sitesini kurar, reklamları yönetir ve gelen müşteriyi siteye ve WhatsApp’a bağlarız.',
    outcome: 'Site kurulumu bir kez 12.000 ₺. Aylık ücrete reklam yönetimi ve site bakımı dahil, reklam bütçesi hariç.',
    includes: [
      'Web Sitesi paketindeki her şey',
      'Reklam Yönetimi paketindeki her şey',
      'Site bakımı ve barındırma',
      'Reklamdan gelen talepleri siteye ve WhatsApp’a bağlama',
    ],
  },
];

export const faqs: FaqItem[] = [
  {
    id: 'f1',
    question: 'İstanbul’da sosyal medya ajansı olarak neler yapıyorsunuz?',
    answer:
      'Küçük ve orta ölçekli işletmelerin Instagram hesabını yönetiyor, içerikleri yerinde çekiyor, Meta reklamlarını kuruyor ve web sitesi yapıyoruz. Hepsini tek ekip olarak yürütüyoruz.',
  },
  {
    id: 'f2',
    question: 'Sosyal medya yönetimi aylık ne kadar?',
    answer:
      'Sosyal Medya paketimiz aylık 9.900 ₺. Ayda 8 paylaşım, 4 Reels, yerinde çekim ve içerik takvimi dahil. Meta reklam yönetimi ayrı bir paket ve aylık 20.000 ₺; reklam bütçesi buna dahil değil.',
  },
  {
    id: 'f3',
    question: 'Web sitesi yaptırmak ne kadar tutar?',
    answer:
      '5 sayfaya kadar mobil uyumlu bir web sitesi 15.000 ₺, sonrasında bakım ve barındırma aylık 2.000 ₺. Web + Reklam paketiyle çalışırsanız site kurulumu 12.000 ₺, aylık 25.000 ₺ ücrete reklam yönetimi ve site bakımı dahil olur.',
  },
  {
    id: 'f4',
    question: 'Sadece web sitesi yaptırabilir miyim?',
    answer: 'Evet. Siteyi tek başına da yapıyoruz; sosyal medya ya da reklam almak zorunda değilsiniz.',
  },
  {
    id: 'f5',
    question: 'Reklam bütçesi paket ücretine dahil mi?',
    answer: 'Hayır. Paket ücreti bizim hizmetimizin bedeli. Reklam bütçesini doğrudan Meta’ya kendi kartınızla ödersiniz.',
  },
  {
    id: 'f6',
    question: 'İstanbul’un hangi semtlerinde çalışıyorsunuz?',
    answer:
      'İstanbul’un her yerindeki işletmelerle çalışıyoruz, en çok da Beşiktaş ve çevresindeki işletmelerle. Görüşme ve çekim için işletmenize geliyoruz; isterseniz online da ilerleyebiliriz.',
  },
  {
    id: 'f7',
    question: 'Sonuçlar ne zaman görünmeye başlar?',
    answer:
      'Yeni site yayına girdiği gün çalışır. Reklamda sağlıklı yorum yapmak için genelde 2 ila 6 haftalık veri gerekir. Sosyal medyada düzenli paylaşımın etkisi birkaç ayda oturur.',
  },
  {
    id: 'f8',
    question: 'Fiyatlar nasıl netleşiyor?',
    answer:
      'Sitedeki fiyatlar başlangıç fiyatlarıdır. İlk 5 işletmeye %30 açılış indirimi uyguluyoruz. Ek sayfa, e-ticaret ya da daha fazla içerik gerekirse kısa bir görüşmeden sonra net teklif veririz.',
  },
];

export const contactInfo: ContactInfo = {
  phone: '0546 628 71 11',
  email: 'lunaramedya@gmail.com',
  whatsapp: '905466287111',
  instagramHandle: '@lunaramedya',
  instagramUrl: 'https://instagram.com/lunaramedya',
};

export const socialLinks: SocialLink[] = [{ id: 'instagram', label: 'Instagram', href: 'https://instagram.com/lunaramedya' }];

export const kvkkSections: LegalSection[] = [
  {
    id: 'controller',
    heading: '1. Veri sorumlusu',
    body: '6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") kapsamında veri sorumlusu Lunara Medya’dır. Şirket kuruluşu tamamlandığında unvan, adres ve sicil bilgileri bu metne eklenecektir. KVKK ile ilgili her talep için: lunaramedya@gmail.com.',
  },
  {
    id: 'data',
    heading: '2. İşlenen kişisel veriler',
    body: 'Web sitemizdeki formlar aracılığıyla paylaştığınız ad soyad, telefon, e-posta, işletme adı, Instagram hesabı veya web sitesi ve mesaj içeriği; ayrıca güvenlik ve site kullanımına ilişkin teknik kayıtlar (IP adresi, tarayıcı bilgisi, ziyaret edilen bölüm).',
  },
  {
    id: 'purpose',
    heading: '3. İşleme amaçları',
    body: 'Talebinize dönüş yapmak, teklif hazırlamak, hizmet sözleşmesi öncesi görüşmeleri yürütmek, sitenin güvenliğini sağlamak ve kötüye kullanımı önlemek.',
  },
  {
    id: 'basis',
    heading: '4. Hukuki sebep ve toplama yöntemi',
    body: 'Veriler, web sitesindeki formlar ve iletişim kanalları üzerinden elektronik ortamda toplanır. Dayanak, KVKK m.5/2-c (bir sözleşmenin kurulmasıyla doğrudan ilgili olması) ve m.5/2-f (temel hak ve özgürlüklerinize zarar vermemek kaydıyla meşru menfaatimiz) hükümleridir.',
  },
  {
    id: 'transfer',
    heading: '5. Aktarım',
    body: 'Verileriniz satılmaz ve pazarlama amacıyla üçüncü kişilerle paylaşılmaz. Siteyi ve formu çalıştırmak için kullandığımız barındırma (Vercel), e-posta (Google) ve veri tabanı (Neon) hizmet sağlayıcılarının sunucularında saklanır; bu sunucular yurt dışında bulunabilir.',
  },
  {
    id: 'retention',
    heading: '6. Saklama süresi',
    body: 'Form kayıtları, talebinizle ilgili görüşme sona erdikten sonra en geç 2 yıl saklanır, ardından silinir. Daha erken silinmesini istediğinizde talebinizi aşağıdaki adrese iletebilirsiniz.',
  },
  {
    id: 'outreach',
    heading: '7. İşletmelere yönelik tanıtım iletişimi',
    body:
      'Hizmetlerimizi tanıtmak için işletmelerin Google Haritalar ve kendi web sitelerinde herkese açık paylaştığı iş iletişim bilgilerini (işletme adı, adres, iş telefonu, iş e-postası, Instagram hesabı) kullanabilir, bu bilgilerle işletmeye özel bir tasarım önizlemesi hazırlayabiliriz. Her iletide ret bağlantısı bulunur; ret talebi kaydedilir ve bir daha ileti gönderilmez.',
  },
  {
    id: 'rights',
    heading: '8. Haklarınız',
    body: 'KVKK m.11 kapsamında verilerinizin işlenip işlenmediğini öğrenme, düzeltilmesini veya silinmesini isteme ve itiraz etme haklarına sahipsiniz. Taleplerinizi lunaramedya@gmail.com adresine yazabilirsiniz; en geç 30 gün içinde yanıtlarız.',
  },
];
