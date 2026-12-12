import {
  clearSessionCookie,
  createSession,
  destroySession,
  getSessionToken,
  isAdminPasswordConfigured,
  isLoginRateLimited,
  isSameOriginRequest,
  MAX_PASSWORD_LENGTH,
  recordLoginAttempt,
  sessionCookie,
  verifyAdminPassword,
} from '../../server/admin-auth.js';
import { isDatabaseConfigured } from '../../server/db.js';
import { clientIp, getHeader, readBody, type ApiRequest, type ApiResponse } from '../../server/http.js';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export default async function handler(req: ApiRequest, res: ApiResponse) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'POST, DELETE, OPTIONS');
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST' && req.method !== 'DELETE') {
    res.setHeader('Allow', 'POST, DELETE, OPTIONS');
    res.status(405).json({ ok: false, message: 'Bu endpoint yalnızca POST isteklerini kabul eder.' });
    return;
  }

  if (!isSameOriginRequest(req.headers)) {
    res.status(403).json({ ok: false, message: 'Bu istek yalnızca panelden yapılabilir.' });
    return;
  }

  if (req.method === 'DELETE') {
    await destroySession(process.env, getSessionToken(req.headers)).catch(() => undefined);
    res.setHeader('Set-Cookie', clearSessionCookie());
    res.status(200).json({ ok: true });
    return;
  }

  try {
    if (!isAdminPasswordConfigured(process.env) || !isDatabaseConfigured(process.env)) {
      res.status(503).json({ ok: false, message: 'Admin girişi yapılandırılmamış.' });
      return;
    }

    if (!String(getHeader(req, 'content-type') ?? '').toLowerCase().includes('application/json')) {
      res.status(415).json({ ok: false, message: 'Geçersiz istek.' });
      return;
    }

    const ip = clientIp(req);
    if (await isLoginRateLimited(process.env, ip)) {
      res.status(429).json({ ok: false, message: 'Çok fazla hatalı deneme. 15 dakika sonra tekrar deneyin.' });
      return;
    }

    const payload = await readBody(req).catch(() => null);
    const password = payload?.password;
    if (!password || typeof password !== 'string' || password.length > MAX_PASSWORD_LENGTH) {
      res.status(400).json({ ok: false, message: 'Şifre zorunludur.' });
      return;
    }

    const ok = verifyAdminPassword(process.env, password.trim());
    await recordLoginAttempt(process.env, ip, ok);
    if (!ok) {
      // Otomatik denemeleri yavaşlatmak için kısa bekleme.
      await wait(700);
      res.status(401).json({ ok: false, message: 'Şifre hatalı.' });
      return;
    }

    const session = await createSession(process.env);
    res.setHeader('Set-Cookie', sessionCookie(session.token));
    res.status(200).json({ ok: true, expiresAt: session.expiresAt.toISOString() });
  } catch (error) {
    console.error('admin girişi başarısız', error);
    res.status(500).json({ ok: false, message: 'Giriş yapılırken hata oluştu.' });
  }
}
