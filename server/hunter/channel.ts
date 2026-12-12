// Kanal seçimi: her işletme için en iyi ilk temas kanalı + kalibrasyon için %X keşif.
import crypto from 'crypto';
import type { InstagramStats } from './instagram.js';

export type Channel = 'instagram' | 'email' | 'yuz_yuze';

const GENERIC_LOCAL = /^(info|iletisim|bilgi|hello|merhaba|contact|destek|support|satis|sales|rezervasyon|randevu|office|ofis|mail|admin|yonetim)$/i;
const FREE_MAIL = /@(gmail|hotmail|outlook|yahoo|yandex|icloud|live|msn)\./i;

export type EmailKind = 'kurumsal_genel' | 'kurumsal_kisi' | 'ucretsiz';

export function classifyEmail(email: string): EmailKind {
  const [local] = email.split('@');
  if (FREE_MAIL.test(email)) return 'ucretsiz';
  if (GENERIC_LOCAL.test(local)) return 'kurumsal_genel';
  return 'kurumsal_kisi';
}

/** En uygun e-posta: kurumsal genel adres > ücretsiz adres > kişi adı içeren adres. */
export function pickEmail(emails: string[]) {
  const order: Record<EmailKind, number> = { kurumsal_genel: 0, ucretsiz: 1, kurumsal_kisi: 2 };
  return [...emails].sort((a, b) => order[classifyEmail(a)] - order[classifyEmail(b)])[0] ?? null;
}

export type ChannelDecision = {
  channel: Channel;
  reason: string;
  explore: boolean;
  alternatives: Channel[];
};

export function decideChannel(input: {
  email: string | null;
  instagram: string | null;
  ig: InstagramStats | null;
  category: string | null;
  explorationRate: number;
  seed: string;
}): ChannelDecision {
  const hasEmail = Boolean(input.email);
  const hasIg = Boolean(input.instagram);
  const emailKind = input.email ? classifyEmail(input.email) : null;

  if (!hasEmail && !hasIg) {
    return { channel: 'yuz_yuze', reason: 'Ne e-posta ne Instagram bulundu; ziyaret listesine alındı.', explore: false, alternatives: [] };
  }
  if (hasIg && !hasEmail) {
    return { channel: 'instagram', reason: 'Yalnızca Instagram hesabı var.', explore: false, alternatives: ['yuz_yuze'] };
  }
  if (hasEmail && !hasIg) {
    return { channel: 'email', reason: 'Yalnızca e-posta adresi var.', explore: false, alternatives: ['yuz_yuze'] };
  }

  // İkisi de var: kurala göre seç.
  let preferred: Channel;
  let reason: string;
  const igActive = input.ig ? input.ig.postsLast30Days > 0 : null;
  const consumerCategory = /(kafe|cafe|restoran|restaurant|kuaför|berber|güzellik|beauty|salon|spa|butik|pastane|bar|fırın|fitness|spor|stüdyo|dövme|tırnak|nail)/i.test(
    input.category ?? '',
  );

  if (igActive === true) {
    preferred = 'instagram';
    reason = `Instagram aktif (son 30 günde ${input.ig?.postsLast30Days} paylaşım); DM'ye bakma ihtimali yüksek.`;
  } else if (igActive === false && emailKind === 'kurumsal_genel') {
    preferred = 'email';
    reason = 'Instagram 30 gündür sessiz, kurumsal genel e-posta var.';
  } else if (emailKind === 'kurumsal_kisi') {
    preferred = 'instagram';
    reason = 'E-posta bir kişiye ait görünüyor (İYS açısından bireysel sayılabilir); Instagram tercih edildi.';
  } else if (consumerCategory) {
    preferred = 'instagram';
    reason = 'Sektör müşteriyle Instagram üzerinden konuşuyor.';
  } else {
    preferred = 'email';
    reason = 'Kurumsal sektör; e-posta tercih edildi.';
  }

  // Kalibrasyon: belirli bir oranda diğer kanalı dene. Aynı işletme hep aynı sonucu alır.
  const roll = crypto.createHash('sha256').update(`lunara-channel:${input.seed}`).digest().readUInt32BE(0) / 0xffffffff;
  if (roll < input.explorationRate) {
    const other: Channel = preferred === 'instagram' ? 'email' : 'instagram';
    return {
      channel: other,
      reason: `Kalibrasyon denemesi: kural ${preferred === 'instagram' ? 'Instagram' : 'e-posta'} diyordu, karşılaştırma için ${other === 'instagram' ? 'Instagram' : 'e-posta'} seçildi.`,
      explore: true,
      alternatives: [preferred, 'yuz_yuze'],
    };
  }
  return { channel: preferred, reason, explore: false, alternatives: [preferred === 'instagram' ? 'email' : 'instagram', 'yuz_yuze'] };
}
