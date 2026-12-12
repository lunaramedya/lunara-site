// vite build sonrasında çalışır: ana sayfayı HTML olarak doldurur, yapılandırılmış veri ve llms.txt üretir.
import { readFile, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const ssrDir = path.join(root, 'dist-ssr');
const SITE = 'https://www.lunaramedya.com';

const { render, seoData } = await import(pathToFileURL(path.join(ssrDir, 'entry-server.js')).href);
const { contactInfo, faqs, pricingPlans, services, socialLinks } = seoData;

const priceNumber = (text) => Number(String(text).replace(/[^\d]/g, ''));
const intlPhone = `+${contactInfo.whatsapp}`;

const business = {
  '@type': 'ProfessionalService',
  '@id': `${SITE}/#isletme`,
  name: 'Lunara Medya',
  alternateName: 'Lunara Medya Sosyal Medya ve Reklam Ajansı',
  url: `${SITE}/`,
  logo: `${SITE}/lunara-logo.jpg`,
  image: `${SITE}/lunara-logo.jpg`,
  description:
    'İstanbul’da küçük ve orta ölçekli işletmeler için sosyal medya yönetimi, Meta reklam yönetimi, içerik çekimi ve web sitesi hizmeti veren ajans.',
  telephone: intlPhone,
  email: contactInfo.email,
  priceRange: '₺₺',
  address: { '@type': 'PostalAddress', addressLocality: 'İstanbul', addressCountry: 'TR' },
  areaServed: [
    { '@type': 'City', name: 'İstanbul' },
    { '@type': 'AdministrativeArea', name: 'Beşiktaş, İstanbul' },
  ],
  knowsAbout: [
    'Sosyal medya yönetimi',
    'Instagram yönetimi',
    'Meta reklamları',
    'Reels çekimi',
    'Web sitesi tasarımı',
    'Yerel işletme pazarlaması',
  ],
  sameAs: socialLinks.map((link) => link.href),
  contactPoint: {
    '@type': 'ContactPoint',
    telephone: intlPhone,
    email: contactInfo.email,
    contactType: 'customer service',
    availableLanguage: ['tr'],
  },
  hasOfferCatalog: {
    '@type': 'OfferCatalog',
    name: 'Lunara Medya paketleri',
    itemListElement: pricingPlans.map((plan) => ({
      '@type': 'Offer',
      name: `${plan.name} paketi`,
      description: `${plan.description} ${plan.includes.join(', ')}. ${plan.outcome}`,
      price: priceNumber(plan.priceTRY),
      priceCurrency: 'TRY',
      ...(plan.period === '/ ay'
        ? {
            priceSpecification: {
              '@type': 'UnitPriceSpecification',
              price: priceNumber(plan.priceTRY),
              priceCurrency: 'TRY',
              unitText: 'ay',
            },
          }
        : {}),
      itemOffered: { '@type': 'Service', name: plan.name, areaServed: 'İstanbul' },
    })),
  },
  makesOffer: services.map((service) => ({
    '@type': 'Offer',
    itemOffered: { '@type': 'Service', name: service.title, description: service.description, areaServed: 'İstanbul' },
  })),
};

const graph = {
  '@context': 'https://schema.org',
  '@graph': [
    business,
    {
      '@type': 'WebSite',
      '@id': `${SITE}/#site`,
      url: `${SITE}/`,
      name: 'Lunara Medya',
      inLanguage: 'tr-TR',
      publisher: { '@id': `${SITE}/#isletme` },
    },
    {
      '@type': 'FAQPage',
      '@id': `${SITE}/#sss`,
      mainEntity: faqs.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: { '@type': 'Answer', text: item.answer },
      })),
    },
  ],
};

const jsonLd = JSON.stringify(graph).replace(/</g, '\\u003c');
const indexPath = path.join(dist, 'index.html');
let html = await readFile(indexPath, 'utf8');
const appHtml = render();
if (!html.includes('<div id="root"></div>')) throw new Error('index.html içinde boş #root bulunamadı');
html = html.replace('<div id="root"></div>', `<div id="root">${appHtml}</div>`);
html = html.replace('</head>', `    <script type="application/ld+json">${jsonLd}</script>\n  </head>`);
await writeFile(indexPath, html);

const llms = [
  '# Lunara Medya',
  '',
  '> İstanbul’da küçük ve orta ölçekli işletmeler için sosyal medya yönetimi, Meta (Instagram ve Facebook) reklam yönetimi, yerinde içerik çekimi ve web sitesi hizmeti veren ajans. Görüşme ve çekim için işletmeye gidiyoruz; en çok Beşiktaş ve çevresindeki işletmelerle çalışıyoruz.',
  '',
  '## Hizmetler',
  ...services.map((s) => `- ${s.title}: ${s.description}`),
  '',
  '## Paketler ve fiyatlar',
  ...pricingPlans.map(
    (p) => `- ${p.name}: ${p.priceTRY}${p.period ? ` ${p.period}` : ''}. ${p.includes.join(', ')}. ${p.outcome}`,
  ),
  '',
  '## Sık sorulan sorular',
  ...faqs.flatMap((f) => [`### ${f.question}`, f.answer, '']),
  '## İletişim',
  `- Web: ${SITE}/`,
  `- Telefon ve WhatsApp: ${contactInfo.phone}`,
  `- E-posta: ${contactInfo.email}`,
  `- Instagram: ${contactInfo.instagramUrl}`,
  '',
].join('\n');
await writeFile(path.join(dist, 'llms-full.txt'), llms);

const llmsShort = [
  '# Lunara Medya',
  '',
  '> İstanbul’da işletmeler için sosyal medya yönetimi, Meta reklam yönetimi, yerinde içerik çekimi ve web sitesi hizmeti veren ajans.',
  '',
  '## Özet',
  ...pricingPlans.map((p) => `- ${p.name} paketi: ${p.priceTRY}${p.period ? ` ${p.period}` : ''}`),
  `- Hizmet bölgesi: İstanbul, en çok Beşiktaş ve çevresi`,
  `- İletişim: ${contactInfo.phone}, ${contactInfo.email}`,
  '',
  '## Sayfalar',
  `- [Ana sayfa](${SITE}/): hizmetler, paketler, sık sorulan sorular ve iletişim`,
  `- [Ayrıntılı bilgi](${SITE}/llms-full.txt): tüm hizmetler, paket içerikleri ve sorular`,
  '',
].join('\n');
await writeFile(path.join(dist, 'llms.txt'), llmsShort);

await rm(ssrDir, { recursive: true, force: true });
console.log(`prerender: ${Math.round(appHtml.length / 1024)} KB HTML, ${faqs.length} SSS, llms.txt yazıldı`);
