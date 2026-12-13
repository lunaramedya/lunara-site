// Fırsat puanı: "Bu işletmeye Lunara'nın satabileceği bir şey var mı ve ödeme gücü var mı?"
// Her puan bir gerekçe ile gelir; eksik veri puan düşürmez, sadece "bilinmiyor" olarak yazılır.
import type { WebsiteAudit } from './audit.js';
import type { InstagramStats } from './instagram.js';

export type ScoreReason = { label: string; points: number; kind: 'firsat' | 'guc' | 'eksi' | 'bilgi' };

export type ScoreInput = {
  website: string | null;
  /** false: kaynak (ör. OpenStreetMap) web sitesini bilmiyor olabilir; "yok" diye sayılmaz. */
  websiteKnown?: boolean;
  rating: number | null;
  reviewCount: number | null;
  businessStatus: string | null;
  instagram: string | null;
  audit: WebsiteAudit | null;
  ig: InstagramStats | null;
  optedOut: boolean;
};

export function scoreBusiness(input: ScoreInput) {
  const reasons: ScoreReason[] = [];
  let opportunity = 0;

  if (input.optedOut) {
    return { score: 0, reasons: [{ label: 'İletişim istemedi (ret listesinde)', points: 0, kind: 'eksi' as const }] };
  }
  if (input.businessStatus && input.businessStatus !== 'OPERATIONAL') {
    reasons.push({ label: `Google durumu: ${input.businessStatus}`, points: -60, kind: 'eksi' });
    opportunity -= 60;
  }

  if (!input.website && input.websiteKnown === false) {
    opportunity += 15;
    reasons.push({ label: 'Web sitesi bilinmiyor (ücretsiz veri kaynağında yok, elle kontrol edin)', points: 15, kind: 'bilgi' });
  } else if (!input.website) {
    opportunity += 45;
    reasons.push({ label: 'Web sitesi yok', points: 45, kind: 'firsat' });
  } else if (input.audit) {
    for (const check of input.audit.checks) {
      if (check.ok === false) {
        opportunity += check.weight;
        reasons.push({ label: `${check.label}: ${check.evidence}`, points: check.weight, kind: 'firsat' });
      }
    }
    if (input.audit.platform && ['Wix', 'Squarespace'].includes(input.audit.platform)) {
      opportunity += 4;
      reasons.push({ label: `${input.audit.platform} şablonu, özel site fırsatı`, points: 4, kind: 'firsat' });
    }
  } else {
    reasons.push({ label: 'Site henüz incelenmedi', points: 0, kind: 'bilgi' });
  }

  if (!input.instagram) {
    opportunity += 6;
    reasons.push({ label: 'Instagram hesabı bulunamadı', points: 6, kind: 'firsat' });
  } else if (input.ig) {
    if (input.ig.postsLast30Days === 0) {
      opportunity += 10;
      reasons.push({ label: 'Instagram son 30 günde paylaşım yok', points: 10, kind: 'firsat' });
    } else if (input.ig.postsLast30Days < 4) {
      opportunity += 5;
      reasons.push({ label: `Instagram son 30 günde ${input.ig.postsLast30Days} paylaşım`, points: 5, kind: 'firsat' });
    }
    if (input.ig.engagementRate !== null && input.ig.engagementRate < 1) {
      opportunity += 4;
      reasons.push({ label: `Etkileşim oranı düşük (%${input.ig.engagementRate})`, points: 4, kind: 'firsat' });
    }
  }

  // Ödeme gücü / ciddiyet çarpanı: yorum sayısı ve puan.
  let multiplier = 1;
  const reviews = input.reviewCount ?? 0;
  if (reviews >= 200) {
    multiplier = 1.25;
    reasons.push({ label: `${reviews} Google yorumu, yerleşik işletme`, points: 0, kind: 'guc' });
  } else if (reviews >= 50) {
    multiplier = 1.1;
    reasons.push({ label: `${reviews} Google yorumu`, points: 0, kind: 'guc' });
  } else if (reviews < 10) {
    multiplier = 0.8;
    reasons.push({ label: `Az yorum (${reviews}), küçük veya yeni işletme`, points: 0, kind: 'bilgi' });
  }
  if (input.rating !== null && input.rating < 3.8 && reviews >= 10) {
    opportunity += 5;
    reasons.push({ label: `Google puanı ${input.rating}, itibar yönetimi fırsatı`, points: 5, kind: 'firsat' });
  }

  const score = Math.max(0, Math.min(100, Math.round(opportunity * multiplier)));
  reasons.sort((a, b) => b.points - a.points);
  return { score, reasons };
}
