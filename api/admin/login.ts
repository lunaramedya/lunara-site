import {
  createSession,
  destroySession,
  getBearerToken,
  isAdminPasswordConfigured,
  isLoginRateLimited,
  recordLoginAttempt,
  verifyAdminPassword,
} from '../../server/admin-auth.js';
import { isDatabaseConfigured } from '../../server/db.js';
import { clientIp, readBody, type ApiRequest, type ApiResponse } from '../../server/http.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'POST, DELETE, OPTIONS');
    res.status(204).end();
    return;
  }

  if (req.method === 'DELETE') {
    await destroySession(process.env, getBearerToken(req.headers)).catch(() => undefined);
    res.status(200).json({ ok: true });
    return;
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, DELETE, OPTIONS');
    res.status(405).json({ ok: false, message: 'Bu endpoint yalnızca POST isteklerini kabul eder.' });
    return;
  }

  try {
    if (!isAdminPasswordConfigured(process.env) || !isDatabaseConfigured(process.env)) {
      res.status(503).json({ ok: false, message: 'Admin girişi yapılandırılmamış.' });
      return;
    }

    const ip = clientIp(req);
    if (await isLoginRateLimited(process.env, ip)) {
      res.status(429).json({ ok: false, message: 'Çok fazla hatalı deneme. 15 dakika sonra tekrar deneyin.' });
      return;
    }

    const payload = await readBody(req);
    const password = payload?.password;
    if (!password || typeof password !== 'string') {
      res.status(400).json({ ok: false, message: 'Şifre zorunludur.' });
      return;
    }

    const ok = verifyAdminPassword(process.env, password.trim());
    await recordLoginAttempt(process.env, ip, ok);
    if (!ok) {
      res.status(401).json({ ok: false, message: 'Şifre hatalı.' });
      return;
    }

    const session = await createSession(process.env);
    res.status(200).json({ ok: true, token: session.token, expiresAt: session.expiresAt.toISOString() });
  } catch {
    res.status(500).json({ ok: false, message: 'Giriş yapılırken hata oluştu.' });
  }
}
