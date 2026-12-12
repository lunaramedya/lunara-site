import { insertEventLog } from '../server/db.js';
import { getRequestMeta } from '../server/request.js';

type RequestLike = AsyncIterable<Uint8Array> & {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
};

type ResponseLike = {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => ResponseLike;
  json: (body: unknown) => void;
  end: () => void;
};

const MAX_BODY_BYTES = 8_000;
const MAX_METADATA_CHARS = 2_000;
const NAME_PATTERN = /^[a-z0-9_:.-]{1,64}$/i;

function shortText(value: unknown, max: number) {
  return typeof value === 'string' && value.length > 0 ? value.slice(0, max) : undefined;
}

async function readJsonBody(request: AsyncIterable<Uint8Array>) {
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

export default async function handler(req: RequestLike, res: ResponseLike) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'POST, OPTIONS');
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    res.status(405).json({ ok: false, message: 'Bu endpoint yalnızca POST isteklerini kabul eder.' });
    return;
  }

  try {
    const payload = req.body ?? (await readJsonBody(req));
    if (!payload || typeof payload !== 'object') {
      res.status(400).json({ ok: false, message: 'Log verisi eksik.' });
      return;
    }

    const data = payload as {
      eventType?: string;
      eventName?: string;
      page?: string;
      sessionId?: string;
      metadata?: unknown;
    };

    if (
      typeof data.eventType !== 'string' ||
      typeof data.eventName !== 'string' ||
      !NAME_PATTERN.test(data.eventType) ||
      !NAME_PATTERN.test(data.eventName)
    ) {
      res.status(400).json({ ok: false, message: 'Log alanları eksik veya hatalı.' });
      return;
    }

    let metadata: unknown = null;
    if (data.metadata !== undefined && data.metadata !== null) {
      const serialized = JSON.stringify(data.metadata);
      if (typeof data.metadata !== 'object' || serialized.length > MAX_METADATA_CHARS) {
        res.status(400).json({ ok: false, message: 'Log verisi çok büyük.' });
        return;
      }
      metadata = data.metadata;
    }

    const meta = getRequestMeta(req);
    await insertEventLog(process.env, {
      eventType: data.eventType,
      eventName: data.eventName,
      page: shortText(data.page, 300),
      sessionId: shortText(data.sessionId, 80),
      metadata,
      ip: meta.ip ?? null,
      userAgent: shortText(meta.userAgent, 400) ?? null,
      referrer: shortText(meta.referrer, 400) ?? null,
    });

    res.status(200).json({ ok: true });
  } catch {
    res.status(500).json({ ok: false, message: 'Log kaydı yapılamadı.' });
  }
}
