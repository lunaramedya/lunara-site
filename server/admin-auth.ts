import crypto from 'crypto';
import { hashToken, isDatabaseConfigured, runQuery, ensureSchema } from './db.js';

type EnvSource = Record<string, string | undefined>;

const SESSION_TTL_HOURS = 24;
const LOGIN_WINDOW_MINUTES = 15;
const LOGIN_MAX_ATTEMPTS = 8;
const LOGIN_MAX_GLOBAL_ATTEMPTS = 40;
export const MAX_PASSWORD_LENGTH = 200;

/**
 * Admin parolası iki şekilde verilebilir:
 *  - ADMIN_PASSWORD_HASH: `scrypt$<saltHex>$<hashHex>` (önerilen, `npm run admin:hash` ile üretilir)
 *  - ADMIN_PASSWORD: düz metin (eski kurulumlarla uyum için)
 * Hiçbiri yoksa giriş tamamen kapalıdır. Kodda varsayılan parola yoktur.
 */
export function isAdminPasswordConfigured(env: EnvSource) {
  return Boolean(env.ADMIN_PASSWORD_HASH?.trim() || env.ADMIN_PASSWORD?.trim());
}

export function hashAdminPassword(password: string) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64);
  return `scrypt$${salt.toString('hex')}$${hash.toString('hex')}`;
}

function safeEqual(a: Buffer, b: Buffer) {
  if (a.length !== b.length) {
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

export function verifyAdminPassword(env: EnvSource, password: string) {
  const storedHash = env.ADMIN_PASSWORD_HASH?.trim();
  if (storedHash) {
    const [scheme, saltHex, hashHex] = storedHash.split('$');
    if (scheme !== 'scrypt' || !saltHex || !hashHex) {
      throw new Error('ADMIN_PASSWORD_HASH_INVALID');
    }
    const expected = Buffer.from(hashHex, 'hex');
    const actual = crypto.scryptSync(password, Buffer.from(saltHex, 'hex'), expected.length);
    return safeEqual(actual, expected);
  }

  const plain = env.ADMIN_PASSWORD?.trim();
  if (!plain) {
    throw new Error('ADMIN_PASSWORD_MISSING');
  }
  // Uzunluk sızmasın diye iki tarafı da özetleyip karşılaştır.
  const a = crypto.createHash('sha256').update(password).digest();
  const b = crypto.createHash('sha256').update(plain).digest();
  return safeEqual(a, b);
}

function ipKey(ip?: string | null) {
  return crypto.createHash('sha256').update(`lunara-login:${ip ?? 'unknown'}`).digest('hex');
}

/** Parola değişince eski oturumların düşmesi için parolanın kısa bir parmak izi. */
function passwordFingerprint(env: EnvSource) {
  const source = env.ADMIN_PASSWORD_HASH?.trim() || env.ADMIN_PASSWORD?.trim() || '';
  return crypto.createHash('sha256').update(`lunara-session:${source}`).digest('hex').slice(0, 32);
}

/**
 * IP başına 15 dakikada en fazla 8 hatalı deneme; ayrıca IP değiştirerek deneyene karşı
 * tüm IP'lerden toplam 40 hatalı deneme. Veritabanı yoksa giriş zaten kapalıdır.
 */
export async function isLoginRateLimited(env: EnvSource, ip?: string | null) {
  if (!isDatabaseConfigured(env)) {
    return false;
  }
  await ensureSchema(env);
  const rows = await runQuery(
    env,
    `SELECT
       COUNT(*) FILTER (WHERE ip_hash = $1)::int AS by_ip,
       COUNT(*)::int AS total
     FROM admin_login_attempts
     WHERE success = false AND attempted_at > NOW() - ($2 || ' minutes')::interval`,
    [ipKey(ip), String(LOGIN_WINDOW_MINUTES)],
  );
  const byIp = Number(rows[0]?.by_ip ?? 0);
  const total = Number(rows[0]?.total ?? 0);
  return byIp >= LOGIN_MAX_ATTEMPTS || total >= LOGIN_MAX_GLOBAL_ATTEMPTS;
}

export async function recordLoginAttempt(env: EnvSource, ip: string | null | undefined, success: boolean) {
  if (!isDatabaseConfigured(env)) {
    return;
  }
  await ensureSchema(env);
  await runQuery(env, 'INSERT INTO admin_login_attempts (ip_hash, success) VALUES ($1, $2)', [ipKey(ip), success]);
  await runQuery(env, `DELETE FROM admin_login_attempts WHERE attempted_at < NOW() - interval '2 days'`);
}

async function ensureSessionColumns(env: EnvSource) {
  await ensureSchema(env);
  await runQuery(env, `ALTER TABLE admin_sessions ADD COLUMN IF NOT EXISTS pw_fp TEXT`);
}

export async function createSession(env: EnvSource) {
  if (!isDatabaseConfigured(env)) {
    throw new Error('DATABASE_URL_MISSING');
  }

  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 60 * 60 * 1000);
  await ensureSessionColumns(env);
  await runQuery(env, 'INSERT INTO admin_sessions (token_hash, expires_at, pw_fp) VALUES ($1, $2, $3)', [
    hashToken(token),
    expiresAt.toISOString(),
    passwordFingerprint(env),
  ]);
  await runQuery(env, `DELETE FROM admin_sessions WHERE expires_at < NOW()`);

  return { token, expiresAt };
}

export async function requireAdmin(env: EnvSource, token?: string | null) {
  if (!token || !/^[a-f0-9]{64}$/.test(token) || !isDatabaseConfigured(env) || !isAdminPasswordConfigured(env)) {
    return false;
  }

  try {
    await ensureSessionColumns(env);
    const rows = await runQuery(
      env,
      `UPDATE admin_sessions SET last_seen_at = NOW()
       WHERE token_hash = $1 AND expires_at > NOW() AND pw_fp = $2
       RETURNING token_hash`,
      [hashToken(token), passwordFingerprint(env)],
    );
    return rows.length > 0;
  } catch (error) {
    console.error('admin oturum doğrulanamadı', error);
    return false;
  }
}

export async function destroySession(env: EnvSource, token?: string | null) {
  if (!token || !isDatabaseConfigured(env)) {
    return;
  }
  await runQuery(env, 'DELETE FROM admin_sessions WHERE token_hash = $1', [hashToken(token)]);
}

export const SESSION_COOKIE = 'lunara_admin';

function cookieAttributes(maxAgeSeconds: number) {
  // HttpOnly: sayfadaki bir betik okuyamaz. SameSite=Strict: başka siteden gelen istekte gönderilmez.
  return `Path=/api/admin; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAgeSeconds}`;
}

export function sessionCookie(token: string) {
  return `${SESSION_COOKIE}=${token}; ${cookieAttributes(SESSION_TTL_HOURS * 60 * 60)}`;
}

export function clearSessionCookie() {
  return `${SESSION_COOKIE}=; ${cookieAttributes(0)}`;
}

export function getSessionToken(headers?: Record<string, string | string[] | undefined>) {
  const raw = headers?.cookie ?? headers?.Cookie;
  const cookie = Array.isArray(raw) ? raw.join('; ') : raw;
  if (!cookie) {
    return null;
  }
  for (const part of cookie.split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === SESSION_COOKIE) {
      const value = rest.join('=').trim();
      return value || null;
    }
  }
  return null;
}

/**
 * Değişiklik yapan isteklerin başka bir siteden tetiklenmediğini doğrular (CSRF).
 * Tarayıcı Origin gönderiyorsa sitemizin adresiyle aynı olmalı; Sec-Fetch-Site varsa "same-origin" olmalı.
 */
export function isSameOriginRequest(headers?: Record<string, string | string[] | undefined>) {
  const get = (name: string) => {
    const value = headers?.[name];
    return Array.isArray(value) ? value[0] : value;
  };
  const fetchSite = get('sec-fetch-site');
  if (fetchSite && fetchSite !== 'same-origin') {
    return false;
  }
  const origin = get('origin');
  if (!origin) {
    return Boolean(fetchSite);
  }
  const host = get('x-forwarded-host') ?? get('host');
  try {
    return Boolean(host) && new URL(origin).host === host;
  } catch {
    return false;
  }
}
