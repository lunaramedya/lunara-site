import crypto from 'crypto';
import { createAdminSession, isDatabaseConfigured, runQuery, validateAdminSession, ensureSchema } from './db.js';

type EnvSource = Record<string, string | undefined>;

const SESSION_TTL_HOURS = 72;
const LOGIN_WINDOW_MINUTES = 15;
const LOGIN_MAX_ATTEMPTS = 8;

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

/** IP başına 15 dakikada en fazla 8 hatalı deneme. Veritabanı yoksa giriş kapalıdır. */
export async function isLoginRateLimited(env: EnvSource, ip?: string | null) {
  if (!isDatabaseConfigured(env)) {
    return false;
  }
  await ensureSchema(env);
  const rows = await runQuery(
    env,
    `SELECT COUNT(*)::int AS n FROM admin_login_attempts
     WHERE ip_hash = $1 AND success = false AND attempted_at > NOW() - ($2 || ' minutes')::interval`,
    [ipKey(ip), String(LOGIN_WINDOW_MINUTES)],
  );
  return Number(rows[0]?.n ?? 0) >= LOGIN_MAX_ATTEMPTS;
}

export async function recordLoginAttempt(env: EnvSource, ip: string | null | undefined, success: boolean) {
  if (!isDatabaseConfigured(env)) {
    return;
  }
  await ensureSchema(env);
  await runQuery(env, 'INSERT INTO admin_login_attempts (ip_hash, success) VALUES ($1, $2)', [ipKey(ip), success]);
  await runQuery(env, `DELETE FROM admin_login_attempts WHERE attempted_at < NOW() - interval '2 days'`);
}

export async function createSession(env: EnvSource) {
  if (!isDatabaseConfigured(env)) {
    throw new Error('DATABASE_URL_MISSING');
  }

  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + SESSION_TTL_HOURS * 60 * 60 * 1000);
  await createAdminSession(env, token, expiresAt);

  return { token, expiresAt };
}

export async function requireAdmin(env: EnvSource, token?: string | null) {
  if (!token || !isDatabaseConfigured(env)) {
    return false;
  }

  try {
    return await validateAdminSession(env, token);
  } catch {
    return false;
  }
}

export async function destroySession(env: EnvSource, token?: string | null) {
  if (!token || !isDatabaseConfigured(env)) {
    return;
  }
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  await runQuery(env, 'DELETE FROM admin_sessions WHERE token_hash = $1', [hash]);
}

export function getBearerToken(headers?: Record<string, string | string[] | undefined>) {
  const raw = headers?.authorization ?? headers?.Authorization;
  const auth = Array.isArray(raw) ? raw[0] : raw;
  if (!auth) {
    return null;
  }
  const [scheme, token] = auth.split(' ');
  if (scheme?.toLowerCase() !== 'bearer' || !token) {
    return null;
  }
  return token;
}
