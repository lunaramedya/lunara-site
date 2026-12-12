import nodemailer from 'nodemailer';
import { insertContact, insertLead, isDatabaseConfigured } from './db.js';

type BasePayload = {
  name?: string;
  phone?: string;
  website?: string;
};

export type ContactPayload = BasePayload & {
  kind: 'contact';
  company?: string;
  email?: string;
  instagram?: string;
  sector?: string;
  interestedService?: string;
  monthlyAdBudget?: string;
  primaryGoal?: string;
  creatorSupportNeeded?: string;
  message?: string;
};

export type LeadPayload = BasePayload & {
  kind: 'lead';
  service?: string;
  planId?: string;
  planName?: string;
  planPrice?: string;
  source?: 'package_card' | 'generic_cta';
};

export type MailPayload = ContactPayload | LeadPayload;

type EnvSource = Record<string, string | undefined>;

type RequestMeta = {
  ip?: string | null;
  userAgent?: string | null;
};

type ApiResult = {
  status: number;
  body: {
    ok: boolean;
    message: string;
  };
};

function escapeHtml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function readRequiredEnv(env: EnvSource) {
  const host = env.SMTP_HOST;
  const port = Number(env.SMTP_PORT);
  const user = env.SMTP_USER;
  const pass = env.SMTP_PASS?.replace(/\s+/g, '');
  const to = env.MAIL_TO ?? env.SMTP_USER;

  if (!host || !port || !user || !pass || !to) {
    throw new Error('MAIL_ENV_MISSING');
  }

  return { host, port, user, pass, to };
}

function ensureText(value: string | undefined, minLength = 1, maxLength = 200) {
  if (typeof value !== 'string') {
    return false;
  }
  const length = value.trim().length;
  return length >= minLength && length <= maxLength;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[0-9+()\s.-]{10,20}$/;

function isEmail(value: string | undefined) {
  return ensureText(value, 5, 160) && EMAIL_PATTERN.test((value ?? '').trim());
}

function isPhone(value: string | undefined) {
  return typeof value === 'string' && PHONE_PATTERN.test(value.trim()) && value.replace(/\D/g, '').length >= 10;
}

function singleLine(value: string | undefined) {
  return (value ?? '').replace(/[\r\n\t]+/g, ' ').trim();
}

// Botlar gizli "website" alanını doldurur; gerçek ziyaretçiler bu alanı görmez.
export function isHoneypotFilled(payload: unknown) {
  if (!payload || typeof payload !== 'object') {
    return false;
  }
  const value = (payload as { website?: unknown }).website;
  return typeof value === 'string' && value.trim().length > 0;
}

function validatePayload(payload: unknown): payload is MailPayload {
  if (!payload || typeof payload !== 'object') {
    return false;
  }

  const data = payload as Partial<MailPayload>;

  if (data.kind === 'contact') {
    return (
      ensureText(data.name, 2, 120) &&
      ensureText(data.company, 2, 160) &&
      isPhone(data.phone) &&
      isEmail(data.email) &&
      ensureText(data.instagram, 2, 200) &&
      ensureText(data.sector, 2, 80) &&
      ensureText(data.interestedService, 2, 80) &&
      ensureText(data.monthlyAdBudget, 2, 80) &&
      ensureText(data.primaryGoal, 2, 80) &&
      ensureText(data.creatorSupportNeeded, 2, 80) &&
      ensureText(data.message, 10, 3000)
    );
  }

  if (data.kind === 'lead') {
    const sourceValid = data.source === undefined || data.source === 'package_card' || data.source === 'generic_cta';
    const packageSourceHasPlan =
      data.source !== 'package_card' || (ensureText(data.planName, 2, 80) && ensureText(data.planPrice, 2, 40));

    return (
      ensureText(data.name, 2, 120) &&
      isPhone(data.phone) &&
      ensureText(data.service, 2, 80) &&
      (!data.planId || ensureText(data.planId, 2, 40)) &&
      (!data.planName || ensureText(data.planName, 2, 80)) &&
      (!data.planPrice || ensureText(data.planPrice, 2, 40)) &&
      sourceValid &&
      packageSourceHasPlan
    );
  }

  return false;
}

function formatLeadSource(source: LeadPayload['source']) {
  if (source === 'package_card') {
    return 'Paket kutusu > Teklif Al';
  }

  if (source === 'generic_cta') {
    return 'Genel CTA (Hero / Navbar / Footer)';
  }

  return '-';
}

function buildMail(payload: MailPayload) {
  if (payload.kind === 'contact') {
    const subject = `Yeni İletişim Formu - ${singleLine(payload.company)}`;
    const text = [
      'Lunara Medya web sitesi üzerinden yeni bir proje talebi geldi.',
      '',
      `Ad Soyad: ${payload.name}`,
      `Marka / Firma: ${payload.company}`,
      `Telefon: ${payload.phone}`,
      `E-posta: ${payload.email}`,
      `Instagram: ${payload.instagram}`,
      `Sektör: ${payload.sector}`,
      `İlgilendiği Model/Hizmet: ${payload.interestedService}`,
      `Aylık Reklam Bütçesi: ${payload.monthlyAdBudget}`,
      `Birincil Hedef: ${payload.primaryGoal}`,
      `Creator Desteği: ${payload.creatorSupportNeeded}`,
      '',
      'Proje Notu:',
      payload.message,
    ].join('\n');

    const html = `
      <div style="font-family:Arial,sans-serif;color:#0f172a;line-height:1.6">
        <h2 style="margin:0 0 18px">Yeni proje talebi</h2>
        <table style="border-collapse:collapse;width:100%;max-width:680px">
          <tr><td style="padding:8px 0;font-weight:700">Ad Soyad</td><td style="padding:8px 0">${escapeHtml(payload.name ?? '')}</td></tr>
          <tr><td style="padding:8px 0;font-weight:700">Marka / Firma</td><td style="padding:8px 0">${escapeHtml(payload.company ?? '')}</td></tr>
          <tr><td style="padding:8px 0;font-weight:700">Telefon</td><td style="padding:8px 0">${escapeHtml(payload.phone ?? '')}</td></tr>
          <tr><td style="padding:8px 0;font-weight:700">E-posta</td><td style="padding:8px 0">${escapeHtml(payload.email ?? '')}</td></tr>
          <tr><td style="padding:8px 0;font-weight:700">Instagram</td><td style="padding:8px 0">${escapeHtml(payload.instagram ?? '')}</td></tr>
          <tr><td style="padding:8px 0;font-weight:700">Sektör</td><td style="padding:8px 0">${escapeHtml(payload.sector ?? '')}</td></tr>
          <tr><td style="padding:8px 0;font-weight:700">İlgilendiği Model/Hizmet</td><td style="padding:8px 0">${escapeHtml(payload.interestedService ?? '')}</td></tr>
          <tr><td style="padding:8px 0;font-weight:700">Aylık Reklam Bütçesi</td><td style="padding:8px 0">${escapeHtml(payload.monthlyAdBudget ?? '')}</td></tr>
          <tr><td style="padding:8px 0;font-weight:700">Birincil Hedef</td><td style="padding:8px 0">${escapeHtml(payload.primaryGoal ?? '')}</td></tr>
          <tr><td style="padding:8px 0;font-weight:700">Creator Desteği</td><td style="padding:8px 0">${escapeHtml(payload.creatorSupportNeeded ?? '')}</td></tr>
        </table>
        <div style="margin-top:20px;padding:18px;border-radius:16px;background:#eef6ff;border:1px solid #c7d2fe">
          <div style="font-weight:700;margin-bottom:10px">Proje Notu</div>
          <div>${escapeHtml(payload.message ?? '').replace(/\n/g, '<br />')}</div>
        </div>
      </div>
    `;

    return {
      subject,
      text,
      html,
      replyTo: payload.email?.trim(),
    };
  }

  const subject = payload.planName
    ? `Yeni Teklif Talebi - ${singleLine(payload.planName)} (${singleLine(payload.planPrice) || '-'})`
    : `Yeni Teklif Talebi - ${singleLine(payload.service)}`;
  const text = [
    'Lunara Medya teklif modalı üzerinden yeni bir talep geldi.',
    '',
    `Ad Soyad: ${payload.name}`,
    `Telefon: ${payload.phone}`,
    `Secilen Paket: ${payload.planName ?? '-'}`,
    `Paket Fiyati: ${payload.planPrice ?? '-'}`,
    `İlgilendiği Hizmet: ${payload.service}`,
    `Tiklama Kaynagi: ${formatLeadSource(payload.source)}`,
  ].join('\n');

  const html = `
    <div style="font-family:Arial,sans-serif;color:#0f172a;line-height:1.6">
      <h2 style="margin:0 0 18px">Yeni teklif talebi</h2>
      <table style="border-collapse:collapse;width:100%;max-width:680px">
        <tr><td style="padding:8px 0;font-weight:700">Ad Soyad</td><td style="padding:8px 0">${escapeHtml(payload.name ?? '')}</td></tr>
        <tr><td style="padding:8px 0;font-weight:700">Telefon</td><td style="padding:8px 0">${escapeHtml(payload.phone ?? '')}</td></tr>
        <tr><td style="padding:8px 0;font-weight:700">Secilen Paket</td><td style="padding:8px 0">${escapeHtml(payload.planName ?? '-')}</td></tr>
        <tr><td style="padding:8px 0;font-weight:700">Paket Fiyati</td><td style="padding:8px 0">${escapeHtml(payload.planPrice ?? '-')}</td></tr>
        <tr><td style="padding:8px 0;font-weight:700">İlgilendiği Hizmet</td><td style="padding:8px 0">${escapeHtml(payload.service ?? '')}</td></tr>
        <tr><td style="padding:8px 0;font-weight:700">Tiklama Kaynagi</td><td style="padding:8px 0">${escapeHtml(formatLeadSource(payload.source))}</td></tr>
      </table>
    </div>
  `;

  return {
    subject,
    text,
    html,
    replyTo: undefined,
  };
}

export async function submitMailRequest(payload: unknown, env: EnvSource, meta?: RequestMeta): Promise<ApiResult> {
  if (isHoneypotFilled(payload)) {
    // Bota başarılı görünür, hiçbir şey kaydedilmez ve mail gitmez.
    return { status: 200, body: { ok: true, message: 'Mesajınız başarıyla gönderildi.' } };
  }

  let payloadSize = Infinity;
  try {
    payloadSize = JSON.stringify(payload ?? null).length;
  } catch {
    payloadSize = Infinity;
  }

  if (payloadSize > MAX_BODY_BYTES || !validatePayload(payload)) {
    return {
      status: 400,
      body: {
        ok: false,
        message: 'Form verileri eksik veya hatalı.',
      },
    };
  }

  try {
    const config = readRequiredEnv(env);
    const transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.port === 465,
      auth: {
        user: config.user,
        pass: config.pass,
      },
    });

    if (isDatabaseConfigured(env)) {
      if (payload.kind === 'lead') {
        const stored = {
          kind: payload.kind,
          name: payload.name,
          phone: payload.phone,
          service: payload.service,
          planId: payload.planId,
          planName: payload.planName,
          planPrice: payload.planPrice,
          source: payload.source,
        };
        await insertLead(env, {
          name: payload.name ?? '',
          phone: payload.phone ?? '',
          service: payload.service ?? '',
          planId: payload.planId,
          planName: payload.planName,
          planPrice: payload.planPrice,
          source: payload.source,
          payload: stored,
          ip: meta?.ip ?? null,
          userAgent: meta?.userAgent ?? null,
        });
      } else {
        const stored = {
          kind: payload.kind,
          name: payload.name,
          company: payload.company,
          phone: payload.phone,
          email: payload.email,
          instagram: payload.instagram,
          sector: payload.sector,
          interestedService: payload.interestedService,
          monthlyAdBudget: payload.monthlyAdBudget,
          primaryGoal: payload.primaryGoal,
          creatorSupportNeeded: payload.creatorSupportNeeded,
          message: payload.message,
        };
        await insertContact(env, {
          name: payload.name ?? '',
          company: payload.company ?? '',
          phone: payload.phone ?? '',
          email: payload.email ?? '',
          instagram: payload.instagram ?? '',
          sector: payload.sector ?? '',
          interestedService: payload.interestedService ?? '',
          monthlyAdBudget: payload.monthlyAdBudget ?? '',
          primaryGoal: payload.primaryGoal ?? '',
          creatorSupportNeeded: payload.creatorSupportNeeded ?? '',
          message: payload.message ?? '',
          payload: stored,
          ip: meta?.ip ?? null,
          userAgent: meta?.userAgent ?? null,
        });
      }
    }

    const mail = buildMail(payload);

    await transporter.sendMail({
      from: `"Lunara Medya Web Form" <${config.user}>`,
      to: config.to,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
      replyTo: mail.replyTo,
    });

    return {
      status: 200,
      body: {
        ok: true,
        message: 'Mesajınız başarıyla gönderildi.',
      },
    };
  } catch {
    return {
      status: 500,
      body: {
        ok: false,
        message: 'Mesaj gönderilirken bir hata oluştu. Lütfen tekrar deneyin.',
      },
    };
  }
}

const MAX_BODY_BYTES = 20_000;

export async function readJsonBody(request: AsyncIterable<Uint8Array>) {
  const chunks: Uint8Array[] = [];

  let size = 0;

  for await (const chunk of request) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      throw new Error('BODY_TOO_LARGE');
    }
    chunks.push(chunk);
  }

  if (!chunks.length) {
    return null;
  }

  const rawBody = Buffer.concat(chunks).toString('utf8');
  return rawBody ? JSON.parse(rawBody) : null;
}
