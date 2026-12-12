// İleti almak istemeyen işletmeler için ret sayfası: /ret/<token>
// GET onay formu gösterir (bağlantı önizleyicileri yanlışlıkla ret vermesin), POST kaydeder.
import { runQuery as dbQuery } from '../server/db.js';
import { escapeHtml, getQuery, sendHtml, type ApiRequest, type ApiResponse } from '../server/http.js';
import { ensureHunterSchema } from '../server/hunter/schema.js';
import { actions } from '../server/hunter/service.js';

const runQuery = (env: Record<string, string | undefined>, sql: string, values: unknown[] = []) => dbQuery(env, sql, values) as Promise<Record<string, any>[]>;

function page(title: string, body: string) {
  return `<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${escapeHtml(title)}</title>
<body style="font-family:system-ui,-apple-system,sans-serif;background:#060b16;color:#e8ecf5;display:grid;place-items:center;min-height:100vh;margin:0;padding:20px">
<main style="max-width:480px;background:#0e1628;border:1px solid #23304a;border-radius:20px;padding:32px;text-align:center">${body}</main></body></html>`;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  const token = getQuery(req).get('t') ?? '';
  if (!/^[A-Za-z0-9_-]{16,40}$/.test(token)) {
    sendHtml(res, 404, page('Bulunamadı', '<h1>Bağlantı geçersiz</h1>'));
    return;
  }
  try {
    await ensureHunterSchema(process.env);
    const rows = await runQuery(process.env, 'SELECT id, name, opted_out FROM hunter_businesses WHERE optout_token = $1 LIMIT 1', [token]);
    const b = rows[0];
    if (!b) {
      sendHtml(res, 404, page('Bulunamadı', '<h1>Bağlantı geçersiz</h1>'));
      return;
    }
    if (req.method === 'POST') {
      if (!b.opted_out) {
        await actions.suppress(process.env, { businessId: b.id, reason: 'ret sayfası' });
      }
      sendHtml(res, 200, page('Kaydedildi', `<h1>Tamam, kaydettik</h1><p>${escapeHtml(b.name)} adına Lunara Medya’dan bir daha ticari ileti gönderilmeyecek.</p>`));
      return;
    }
    if (b.opted_out) {
      sendHtml(res, 200, page('Kayıtlı', `<h1>Zaten kayıtlı</h1><p>${escapeHtml(b.name)} için ileti gönderimi durduruldu.</p>`));
      return;
    }
    sendHtml(
      res,
      200,
      page(
        'İleti almak istemiyorum',
        `<h1 style="font-size:22px">İleti almak istemiyor musunuz?</h1><p>${escapeHtml(b.name)} adına Lunara Medya’dan bir daha e-posta veya mesaj almamak için onaylayın.</p>
<form method="post"><button style="background:#f4c76b;color:#111;border:0;border-radius:999px;padding:14px 26px;font-weight:700;font-size:16px;cursor:pointer">Evet, bir daha gönderilmesin</button></form>`,
      ),
    );
  } catch {
    sendHtml(res, 500, page('Hata', '<p>Şu an kaydedilemedi. Lütfen e-postaya "RET" yazarak yanıt verin.</p>'));
  }
}
