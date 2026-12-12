// İşletme sitelerini incelerken iç ağ adreslerine istek atılmasını engelleyen sınırlı HTTP istemcisi.
import dns from 'dns';
import http from 'http';
import https from 'https';
import net from 'net';

const MAX_BYTES = 1_500_000;
const TIMEOUT_MS = 9000;
const MAX_REDIRECTS = 4;

function isPrivateIp(address: string) {
  if (net.isIPv4(address)) {
    const [a, b] = address.split('.').map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0) ||
      (a === 198 && (b === 18 || b === 19)) ||
      a >= 224
    );
  }
  const lower = address.toLowerCase();
  if (lower.startsWith('::ffff:')) {
    return isPrivateIp(lower.slice(7));
  }
  return lower === '::1' || lower === '::' || lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80') || lower.startsWith('ff');
}

const safeLookup: net.LookupFunction = (hostname, options, callback) => {
  dns.lookup(hostname, { ...(options as dns.LookupOptions), all: true }, (error, addresses) => {
    if (error) {
      (callback as any)(error);
      return;
    }
    const list = (addresses as dns.LookupAddress[]).filter((entry) => !isPrivateIp(entry.address));
    if (!list.length) {
      (callback as any)(new Error('İç ağ adresine istek engellendi'));
      return;
    }
    if ((options as dns.LookupOptions).all) {
      (callback as any)(null, list);
    } else {
      (callback as any)(null, list[0].address, list[0].family);
    }
  });
};

export type SafeResponse = {
  url: string;
  finalUrl: string;
  status: number;
  headers: Record<string, string>;
  body: string;
  bytes: number;
  elapsedMs: number;
  redirects: string[];
  truncated: boolean;
};

function requestOnce(target: URL, started: number): Promise<{ status: number; headers: Record<string, string>; body: Buffer; truncated: boolean }> {
  return new Promise((resolve, reject) => {
    const client = target.protocol === 'https:' ? https : http;
    const req = client.request(
      target,
      {
        method: 'GET',
        lookup: safeLookup,
        timeout: TIMEOUT_MS,
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; LunaraSiteCheck/1.0; +https://www.lunaramedya.com)',
          Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5',
          'Accept-Language': 'tr-TR,tr;q=0.9,en;q=0.5',
        },
      },
      (res) => {
        const chunks: Buffer[] = [];
        let size = 0;
        let truncated = false;
        res.on('data', (chunk: Buffer) => {
          if (truncated) return;
          size += chunk.length;
          if (size > MAX_BYTES) {
            truncated = true;
            res.destroy();
            return;
          }
          chunks.push(chunk);
        });
        const finish = () => {
          const headers: Record<string, string> = {};
          for (const [key, value] of Object.entries(res.headers)) {
            headers[key] = Array.isArray(value) ? value.join(', ') : String(value ?? '');
          }
          resolve({ status: res.statusCode ?? 0, headers, body: Buffer.concat(chunks), truncated });
        };
        res.on('end', finish);
        res.on('close', finish);
        res.on('error', reject);
      },
    );
    req.on('timeout', () => req.destroy(new Error(`Zaman aşımı (${Date.now() - started} ms)`)));
    req.on('error', reject);
    req.end();
  });
}

export function normalizeUrl(input: string) {
  let value = input.trim();
  if (!/^https?:\/\//i.test(value)) {
    value = `http://${value}`;
  }
  const url = new URL(value);
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new Error('Yalnızca http/https');
  }
  if (url.port && !['80', '443'].includes(url.port)) {
    throw new Error('Standart dışı port');
  }
  if (net.isIP(url.hostname) && isPrivateIp(url.hostname)) {
    throw new Error('İç ağ adresi');
  }
  url.username = '';
  url.password = '';
  return url;
}

export async function safeFetch(input: string): Promise<SafeResponse> {
  const started = Date.now();
  let current = normalizeUrl(input);
  const redirects: string[] = [];
  for (let i = 0; i <= MAX_REDIRECTS; i += 1) {
    const result = await requestOnce(current, started);
    if (result.status >= 300 && result.status < 400 && result.headers.location) {
      const next = normalizeUrl(new URL(result.headers.location, current).toString());
      redirects.push(next.toString());
      current = next;
      continue;
    }
    const charsetMatch = /charset=([\w-]+)/i.exec(result.headers['content-type'] ?? '');
    let body: string;
    try {
      body = new TextDecoder(charsetMatch?.[1] ?? 'utf-8').decode(result.body);
    } catch {
      body = result.body.toString('utf8');
    }
    return {
      url: input,
      finalUrl: current.toString(),
      status: result.status,
      headers: result.headers,
      body,
      bytes: result.body.length,
      elapsedMs: Date.now() - started,
      redirects,
      truncated: result.truncated,
    };
  }
  throw new Error('Çok fazla yönlendirme');
}
