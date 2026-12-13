// Kişiye özel mesaj taslakları. Sistem hiçbir mesajı kendisi göndermez; taslak üretir.
import type { WebsiteAudit } from './audit.js';
import type { Channel } from './channel.js';
import type { InstagramStats } from './instagram.js';
import type { HunterSettings } from './settings.js';

type EnvSource = Record<string, string | undefined>;

export type MessageFacts = {
  /** Verinin geldiği yer: google_places, overture, osm, manuel. Mesajda doğru kaynağı söylemek için. */
  source?: string | null;
  businessName: string;
  category: string | null;
  district: string | null;
  rating: number | null;
  reviewCount: number | null;
  website: string | null;
  audit: WebsiteAudit | null;
  ig: InstagramStats | null;
  instagram: string | null;
  demoUrl: string | null;
  optOutUrl: string | null;
  bestReview: string | null;
};

export type Draft = { channel: Channel; step: number; subject: string | null; body: string; aiUsed: boolean; warnings: string[] };

const FINDING_PHRASES: Record<string, string> = {
  reachable: 'sitenize girmeye çalıştığımızda sayfa açılmadı',
  https: 'siteniz güvenli bağlantı (https) ile açılmıyor, tarayıcılar "güvenli değil" uyarısı gösterebiliyor',
  mobile: 'siteniz telefonda tam uyumlu görünmüyor; ziyaretçilerin çoğu telefondan geliyor',
  speed: 'siteniz biraz geç açılıyor',
  description: "Google'da sitenizin altında çıkan açıklama sizin yazdığınız bir metin değil",
  analytics: 'sitenize kaç kişinin geldiğini ölçen bir kod göremedik',
  pixel: 'reklam verdiğinizde sonuçları ölçecek bir piksel kurulu değil',
  whatsapp: 'sitede WhatsApp üzerinden hızlı yazma butonu yok',
  contact: 'sitede tıklayınca arayan bir telefon ya da form bulamadık',
  fresh: 'sitenin altbilgisindeki yıl eski kalmış, güncel görünmüyor',
  og: 'site WhatsApp veya Instagram’da paylaşılınca görsel çıkmıyor',
};

function topFindings(audit: WebsiteAudit | null, limit = 2) {
  if (!audit) return [] as string[];
  return audit.checks
    .filter((c) => c.ok === false && FINDING_PHRASES[c.id])
    .sort((a, b) => b.weight - a.weight)
    .slice(0, limit)
    .map((c) => FINDING_PHRASES[c.id]);
}

function compliment(f: MessageFacts) {
  if (f.rating && f.reviewCount && f.reviewCount >= 20 && f.rating >= 4.3) {
    return `Google’da ${f.reviewCount} yorumla ${f.rating.toLocaleString('tr-TR')} puanınız var, müşterileriniz sizi gerçekten seviyor.`;
  }
  if (f.ig?.followers && f.ig.followers > 1000) {
    return `Instagram’da ${f.ig.followers.toLocaleString('tr-TR')} takipçiniz var, güzel bir kitle kurmuşsunuz.`;
  }
  if (f.district) {
    return `${f.district} tarafındaki işletmelere bakarken sizi gördük.`;
  }
  // Yalnızca Google'dan gelen işletmeye "Google Haritalar'da gördük" denir; diğer kaynaklarda genel ve doğru bir cümle kullanılır.
  if (!f.source || f.source === 'google_places') return 'İşletmenizi Google Haritalar’da gördük.';
  if (f.instagram) return 'İşletmenizi Instagram’da gördük.';
  return 'Çevredeki işletmelere bakarken sizi gördük.';
}

export function emailFooter(settings: HunterSettings, optOutUrl: string | null) {
  const a = settings.agency;
  const identity = [a.legalName || a.brandName, a.mersisNo ? `MERSİS: ${a.mersisNo}` : a.taxNo ? `VKN: ${a.taxNo}` : null, a.address, a.phone, a.email]
    .filter(Boolean)
    .join(' · ');
  const optOut = optOutUrl
    ? `Bu tür e-postalar almak istemiyorsanız buraya tıklayın: ${optOutUrl} ya da bu e-postaya "RET" yazarak yanıt verin.`
    : 'Bu tür e-postalar almak istemiyorsanız bu e-postaya "RET" yazarak yanıt verin.';
  return `\n\n—\n${identity}\n${optOut}`;
}

function ruleDraft(channel: Channel, step: number, f: MessageFacts, settings: HunterSettings): { subject: string | null; body: string } {
  const sender = settings.agency.senderName ? `${settings.agency.senderName}, ${settings.agency.brandName}` : settings.agency.brandName;
  const findings = topFindings(f.audit);
  const hasSite = Boolean(f.website);
  const demoLine = f.demoUrl
    ? hasSite
      ? `Size özel yenilenmiş bir tasarım taslağı hazırladık, 1 dakikada bakabilirsiniz: ${f.demoUrl}`
      : `Sizin için gerçek bilgilerinizle örnek bir site hazırladık, bakmanız 1 dakika sürer: ${f.demoUrl}`
    : null;
  const problemLine = hasSite
    ? findings.length
      ? `Sitenize göz attık; ${findings.join(', bir de ')}.`
      : 'Sitenize göz attık, birkaç küçük dokunuşla daha fazla müşteri getirebileceğini düşünüyoruz.'
    : f.source && f.source !== 'google_places'
      ? 'Sizi internette aradığımızda bir web sitesine ulaşamadık; adres, saat ve iletişim bilgisini tek yerde göremeyen biri başka yere geçebiliyor.'
      : 'Google’da sizi arayan biri şu an web sitesi bulamıyor; adres, saat ve iletişim bilgisini tek yerde görmeden başka yere geçebiliyor.';

  if (channel === 'instagram') {
    if (step === 1) {
      return {
        subject: null,
        body: [
          `Merhaba ${f.businessName} ekibi 👋`,
          `${compliment(f)} ${problemLine}`,
          demoLine ?? 'İsterseniz size özel ücretsiz bir site taslağı hazırlayabiliriz.',
          'Beğenirseniz konuşuruz, beğenmezseniz hiç sorun değil.',
          `${sender}`,
          'İstemezseniz "hayır" yazmanız yeterli, bir daha yazmayız.',
        ].join('\n\n'),
      };
    }
    if (step === 2) {
      return {
        subject: null,
        body: [
          `Merhaba, geçen gün ${f.businessName} için hazırladığımız taslağı paylaşmıştık.`,
          f.demoUrl ? `Bakma fırsatınız olduysa ne düşündüğünüzü merak ediyoruz: ${f.demoUrl}` : 'Bakma fırsatınız olduysa ne düşündüğünüzü merak ediyoruz.',
          'Renk, yazı ya da fotoğraf değiştirmek isterseniz söylemeniz yeterli.',
        ].join('\n\n'),
      };
    }
    return {
      subject: null,
      body: [
        `Son kez yazıyoruz, ${f.businessName}. Taslak bir süre daha açık kalacak${f.demoUrl ? `: ${f.demoUrl}` : '.'}`,
        'İlgilenmezseniz hiç sorun değil, size iyi işler dileriz.',
      ].join('\n\n'),
    };
  }

  // E-posta
  if (step === 1) {
    return {
      subject: hasSite ? `${f.businessName} sitesi için hazırladığımız taslak` : `${f.businessName} için örnek web sitesi`,
      body: [
        'Merhaba,',
        `${compliment(f)} ${problemLine}`,
        demoLine ?? 'İsterseniz size özel, ücretsiz bir site taslağı hazırlayabiliriz.',
        `Biz İstanbul’da web sitesi ve reklam işleri yapan küçük bir ekibiz. Taslağı beğenirseniz 10 dakikalık bir görüşmede neler yapılabileceğini anlatırız; beğenmezseniz bu e-postayı yok sayabilirsiniz.`,
        `Saygılarımızla,\n${sender}${settings.outreach.emailSignature ? `\n${settings.outreach.emailSignature}` : ''}`,
      ].join('\n\n'),
    };
  }
  if (step === 2) {
    return {
      subject: `Re: ${f.businessName} için hazırladığımız taslak`,
      body: [
        'Merhaba,',
        `Birkaç gün önce ${f.businessName} için hazırladığımız taslağı göndermiştik${f.demoUrl ? ` (${f.demoUrl})` : ''}.`,
        'Bakma fırsatınız olduysa kısa bir geri dönüş bizi çok mutlu eder. Uygun olduğunuz bir saati yazarsanız arayabiliriz.',
        `Saygılarımızla,\n${sender}`,
      ].join('\n\n'),
    };
  }
  return {
    subject: `Re: ${f.businessName} için hazırladığımız taslak`,
    body: [
      'Merhaba,',
      'Bu konuda son e-postamız. Şimdilik uygun değilse hiç sorun değil; ileride ihtiyacınız olursa bu adresten bize ulaşabilirsiniz.',
      `İyi çalışmalar dileriz,\n${sender}`,
    ].join('\n\n'),
  };
}

export function isAiConfigured(env: EnvSource) {
  return Boolean(env.GEMINI_API_KEY?.trim());
}

async function aiRewrite(env: EnvSource, draft: { subject: string | null; body: string }, channel: Channel, f: MessageFacts, settings: HunterSettings) {
  const model = env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
  const facts = {
    isletme: f.businessName,
    sektor: f.category,
    semt: f.district,
    google_puani: f.rating,
    yorum_sayisi: f.reviewCount,
    site_var_mi: Boolean(f.website),
    site_bulgulari: topFindings(f.audit, 3),
    instagram_takipci: f.ig?.followers ?? null,
    instagram_son30gun_paylasim: f.ig?.postsLast30Days ?? null,
    bir_musteri_yorumundan_kisa_alinti: f.bestReview ? f.bestReview.slice(0, 160) : null,
    demo_linki: f.demoUrl,
    gonderen: settings.agency.senderName || settings.agency.brandName,
    ton: settings.outreach.tone,
  };
  const prompt = `Sen Lunara Medya adlı İstanbul'daki küçük bir web sitesi ve reklam ajansı için ilk temas mesajı yazıyorsun.
Kanal: ${channel === 'instagram' ? 'Instagram DM (en fazla 70 kelime, 3-4 kısa paragraf)' : 'E-posta (en fazla 130 kelime)'}.
Kurallar: Yalnızca aşağıdaki gerçekleri kullan, yeni bilgi uydurma. Abartılı vaat verme, fiyat yazma. Demo linkini aynen koru. Türkçe, ${settings.outreach.tone} ve saygılı yaz. "Siz" hitabı kullan. Spam kelimeleri (ücretsiz!!!, kaçırmayın, son fırsat) kullanma. ${channel === 'instagram' ? 'Son satırda istemezlerse "hayır" yazabileceklerini söyle.' : 'Yasal altbilgi ve ret satırı ayrıca eklenecek, sen ekleme.'}
Gerçekler (JSON): ${JSON.stringify(facts)}
Taslak (bunu daha doğal ve kişisel hale getir): ${JSON.stringify(draft)}
Yanıtı yalnızca şu JSON biçiminde ver: {"subject": string|null, "body": string}`;

  const ask = (name: string) =>
    fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(name)}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY!.trim() },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 700, responseMimeType: 'application/json' },
      }),
      signal: AbortSignal.timeout(20000),
    });
  let response = await ask(model);
  // Model adı değişmiş ya da kaldırılmışsa ücretsiz katmandaki eski hafif modele düşülür.
  if (response.status === 404 && model !== 'gemini-2.5-flash-lite') response = await ask('gemini-2.5-flash-lite');
  const data = (await response.json().catch(() => null)) as any;
  if (!response.ok) {
    throw new Error(data?.error?.message ? String(data.error.message).slice(0, 200) : `Gemini hatası (${response.status})`);
  }
  const text: string = data?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('') ?? '';
  const parsed = JSON.parse(text.replace(/^```(json)?|```$/g, '').trim());
  if (typeof parsed?.body !== 'string' || parsed.body.length < 20) {
    throw new Error('AI yanıtı geçersiz');
  }
  if (f.demoUrl && !parsed.body.includes(f.demoUrl)) {
    parsed.body += `\n\n${f.demoUrl}`;
  }
  return { subject: channel === 'email' ? String(parsed.subject || draft.subject || '').slice(0, 140) : null, body: String(parsed.body).slice(0, 3000) };
}

export async function buildDraft(
  env: EnvSource,
  input: { channel: Channel; step: number; facts: MessageFacts; settings: HunterSettings; useAi: boolean },
): Promise<Draft> {
  const warnings: string[] = [];
  let draft = ruleDraft(input.channel, input.step, input.facts, input.settings);
  let aiUsed = false;
  if (input.useAi && input.settings.ai.enabled && isAiConfigured(env) && input.channel !== 'yuz_yuze') {
    try {
      draft = await aiRewrite(env, draft, input.channel, input.facts, input.settings);
      aiUsed = true;
    } catch (error) {
      warnings.push(`AI kullanılamadı, kural tabanlı taslak gösteriliyor: ${error instanceof Error ? error.message : 'hata'}`);
    }
  }
  let body = draft.body;
  if (input.channel === 'email') {
    body += emailFooter(input.settings, input.facts.optOutUrl);
  }
  if (input.channel === 'yuz_yuze') {
    body = [
      `Ziyaret notu: ${input.facts.businessName}`,
      compliment(input.facts),
      input.facts.website ? `Sitede dikkat çeken: ${topFindings(input.facts.audit, 3).join('; ') || 'belirgin sorun yok'}` : 'Web sitesi yok.',
      input.facts.demoUrl ? `Telefonda göstermek için demo: ${input.facts.demoUrl}` : 'Önce demo oluşturun, ziyarette telefondan gösterin.',
    ].join('\n');
  }
  return { channel: input.channel, step: input.step, subject: draft.subject, body, aiUsed, warnings };
}
