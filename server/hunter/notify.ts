// Demo açıldığında ekibe kısa bir e-posta: sitenin iletişim formunun zaten kullandığı SMTP ayarlarıyla, yalnızca ekibin kendi adresine.
import nodemailer from 'nodemailer';

type EnvSource = Record<string, string | undefined>;

export function isMailConfigured(env: EnvSource) {
  return Boolean(env.SMTP_HOST && Number(env.SMTP_PORT) && env.SMTP_USER && env.SMTP_PASS && (env.MAIL_TO ?? env.SMTP_USER));
}

export async function notifyTeam(env: EnvSource, subject: string, text: string) {
  if (!isMailConfigured(env)) return false;
  const port = Number(env.SMTP_PORT);
  const transport = nodemailer.createTransport({
    host: env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS!.replace(/\s+/g, '') },
  });
  await transport.sendMail({ from: env.SMTP_USER, to: env.MAIL_TO ?? env.SMTP_USER, subject: subject.slice(0, 160), text: text.slice(0, 4000) });
  return true;
}

/** Bağlantı önizlemesi yapan botlar (Instagram, WhatsApp vb.) demo açılışı sayılmaz. */
export function isBotAgent(userAgent: string | null | undefined) {
  if (!userAgent) return true;
  return /bot|crawl|spider|preview|facebookexternalhit|facebot|whatsapp|telegrambot|slack|discord|skype|embedly|vkshare|pinterest|headless|lighthouse|curl|wget|python|node-fetch|axios|go-http/i.test(userAgent);
}
