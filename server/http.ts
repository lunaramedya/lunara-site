// Vercel Node fonksiyonları ve Vite geliştirme sunucusu için ortak küçük yardımcılar.
export type ApiRequest = AsyncIterable<Uint8Array> & {
  method?: string;
  url?: string;
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
  headers?: Record<string, string | string[] | undefined>;
};

export type ApiResponse = {
  setHeader: (name: string, value: string | number) => void;
  status: (code: number) => ApiResponse;
  json: (body: unknown) => void;
  send: (body: unknown) => void;
  end: (body?: unknown) => void;
};

const MAX_BODY_BYTES = 2_000_000;

export async function readBody(req: ApiRequest): Promise<Record<string, unknown> | null> {
  if (req.body && typeof req.body === 'object' && !(req.body instanceof Uint8Array)) {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
    return req.body ? JSON.parse(req.body) : null;
  }
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      throw new Error('İstek gövdesi çok büyük.');
    }
    chunks.push(chunk);
  }
  if (!chunks.length) {
    return null;
  }
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : null;
}

export function getQuery(req: ApiRequest) {
  // Vercel yeniden yazmalarında parametreler req.query içinde gelir; ikisini birleştiriyoruz.
  const params = new URL(req.url ?? '/', 'http://localhost').searchParams;
  for (const [key, value] of Object.entries(req.query ?? {})) {
    const first = Array.isArray(value) ? value[0] : value;
    if (first !== undefined && !params.has(key)) params.set(key, first);
  }
  return params;
}

export function getHeader(req: ApiRequest, name: string) {
  const value = req.headers?.[name.toLowerCase()] ?? req.headers?.[name];
  return Array.isArray(value) ? value[0] : value;
}

export function clientIp(req: ApiRequest) {
  // Vercel, gerçek istemci adresini x-real-ip / x-vercel-forwarded-for ile verir; bunlar istemci tarafından
  // değiştirilemez. x-forwarded-for'un ilk değeri istemci tarafından uydurulabildiği için en son çare.
  const direct = getHeader(req, 'x-real-ip') ?? getHeader(req, 'x-vercel-forwarded-for');
  if (direct) return direct.split(',')[0]?.trim() || null;
  const forwarded = getHeader(req, 'x-forwarded-for');
  return forwarded ? forwarded.split(',').pop()?.trim() ?? null : null;
}

export function sendHtml(res: ApiResponse, status: number, html: string, extraHeaders: Record<string, string> = {}) {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('X-Robots-Tag', 'noindex, nofollow');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  for (const [key, value] of Object.entries(extraHeaders)) {
    res.setHeader(key, value);
  }
  res.status(status).send(html);
}

export function escapeHtml(value: unknown) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
