// Müşteri bulma paneli için tek uç nokta (Vercel Hobby planındaki fonksiyon sınırı nedeniyle).
// Tüm işlemler admin oturumu ister.
import { getSessionToken, isSameOriginRequest, requireAdmin } from '../../server/admin-auth.js';
import { runQuery as dbQuery } from '../../server/db.js';
import { getHeader, getQuery, readBody, type ApiRequest, type ApiResponse } from '../../server/http.js';
import { actions, prepare } from '../../server/hunter/service.js';

const GET_ACTIONS = new Set(['status', 'list', 'get', 'dashboard', 'suppressionList', 'searches', 'exportCsv', 'inbox', 'overture', 'recentChanges', 'auditRecoveryCandidates', 'today', 'pendingAudits', 'demoAlerts', 'report', 'duplicates', 'recentMerges', 'media']);
const POST_ACTIONS = new Set([
  'saveSettings',
  'search',
  'add',
  'update',
  'audit',
  'instagram',
  'details',
  'demo',
  'draft',
  'outreachUpdate',
  'suppress',
  'remove',
  'overtureStart',
  'overtureStep',
  'undo',
  'restoreToNew',
  'prepare',
  'bulkStage',
  'demoAlertSeen',
  'merge',
  'unmerge',
  'deepSearch',
  'mediaUpload',
  'mediaDelete',
]);

const runQuery = (env: Record<string, string | undefined>, sql: string, values: unknown[] = []) => dbQuery(env, sql, values) as Promise<Record<string, any>[]>;

async function inbox() {
  const [contacts, leads] = await Promise.all([
    runQuery(process.env, 'SELECT id, name, company, phone, email, instagram, sector, interested_service, monthly_ad_budget, primary_goal, message, created_at FROM contacts ORDER BY created_at DESC LIMIT 200'),
    runQuery(process.env, 'SELECT id, name, phone, service, plan_name, plan_price, source, created_at FROM leads ORDER BY created_at DESC LIMIT 200'),
  ]);
  return { contacts, leads };
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'GET, POST, OPTIONS');
    res.status(204).end();
    return;
  }

  const isAdmin = await requireAdmin(process.env, getSessionToken(req.headers));
  if (!isAdmin) {
    res.status(401).json({ ok: false, message: 'Oturum süresi doldu, tekrar giriş yapın.' });
    return;
  }

  if (req.method === 'POST') {
    // Başka bir sitenin, açık oturumu kullanarak işlem tetiklemesini engelle (CSRF).
    const contentType = String(getHeader(req, 'content-type') ?? '').toLowerCase();
    if (!isSameOriginRequest(req.headers) || !contentType.includes('application/json')) {
      res.status(403).json({ ok: false, message: 'Bu istek yalnızca panelden yapılabilir.' });
      return;
    }
  }

  const query = getQuery(req);
  const action = query.get('action') ?? '';

  try {
    await prepare(process.env);
    if (req.method === 'GET' && GET_ACTIONS.has(action)) {
      if (action === 'inbox') {
        res.status(200).json({ ok: true, ...(await inbox()) });
        return;
      }
      const fn = actions[action as keyof typeof actions] as (env: typeof process.env, q: URLSearchParams) => Promise<unknown>;
      const result = await fn(process.env, query);
      res.status(200).json({ ok: true, ...(result as object) });
      return;
    }
    if (req.method === 'POST' && POST_ACTIONS.has(action)) {
      const body = (await readBody(req)) ?? {};
      const fn = actions[action as keyof typeof actions] as (env: typeof process.env, b: Record<string, unknown>) => Promise<unknown>;
      const result = await fn(process.env, body);
      res.status(200).json({ ok: true, ...(result as object) });
      return;
    }
    res.status(400).json({ ok: false, message: 'Bilinmeyen işlem.' });
  } catch (error) {
    // Kendi yazdığımız hata mesajları (düz Error) panelde gösterilir. Veritabanı, ağ ve JSON
    // hataları ise iç ayrıntı sızdırmasın diye genel bir mesajla döner; ayrıntı sunucu loguna yazılır.
    const isOwnMessage = error instanceof Error && error.constructor === Error && error.message !== 'DATABASE_URL_MISSING';
    if (!isOwnMessage) {
      console.error(`hunter ${action} başarısız`, error);
      const message = error instanceof SyntaxError ? 'İstek okunamadı.' : 'İşlem sırasında sunucuda bir hata oluştu. Biraz sonra tekrar deneyin.';
      res.status(error instanceof SyntaxError ? 400 : 500).json({ ok: false, message });
      return;
    }
    const message = error.message;
    res.status(message.includes('sınırına') ? 429 : 400).json({ ok: false, message });
  }
}
