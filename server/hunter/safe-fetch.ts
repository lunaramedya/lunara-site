// İşletme sitelerini incelerken iç ağ adreslerine istek atılmasını engelleyen sınırlı HTTP istemcisi.
import dns from 'dns';
import http from 'http';
import https from 'https';
import net from 'net';

const MAX_BYTES = 1_500_000;
const TIMEOUT_MS = 9000;
const MAX_REDIRECTS = 4;

/** IPv6 adresini 8 parçaya açar (sonda IPv4 yazımı da desteklenir). Geçersizse null. */
function expandIpv6(address: string): number[] | null {
  let value = address.toLowerCase().split('%')[0];
  const v4 = /(\d+\.\d+\.\d+\.\d+)$/.exec(value);
  if (v4) {
    if (!net.isIPv4(v4[1])) return null;
    const [a, b, c, d] = v4[1].split('.').map(Number);
    value = `${value.slice(0, -v4[1].length)}${((a << 8) | b).toString(16)}:${((c << 8) | d).toString(16)}`;
  }
  const halves = value.split('::');
  if (halves.length > 2) return null;
  const head = halves[0] ? halves[0].split(':') : [];
  const tail = halves.length === 2 && halves[1] ? halves[1].split(':') : [];
  const missing = 8 - head.length - tail.length;
  if (halves.length === 1 ? missing !== 0 : missing < 1) return null;
  const parts = [...head, ...Array(halves.length === 2 ? missing : 0).fill('0'), ...tail].map((part) => parseInt(part, 16));
  return parts.length === 8 && parts.every((n) => Number.isInteger(n) && n >= 0 && n <= 0xffff) ? parts : null;
}

function isPrivateIp(address: string): boolean {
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
  const parts = expandIpv6(address);
  if (!parts) {
    return true;
  }
  // Yalnızca genel internet adreslerine (2000::/3) izin ver. ::1, ::ffff:x (IPv4 eşlemesi), 64:ff9b:: (NAT64),
  // fc00::/7, fe80::/10 ve ff00::/8 bu aralığın dışında kalır. İçine IPv4 gömen 6to4 ve Teredo da engellenir.
  const [first, second] = parts;
  if ((first & 0xe000) !== 0x2000) return true;
  if (first === 0x2002) return true;
  if (first === 0x2001 && (second === 0x0000 || second === 0x0db8)) return true;
  return false;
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

function requestOnce(target: URL, started: number, opts: { maxBytes: number; accept: string } = { maxBytes: MAX_BYTES, accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.5' }): Promise<{ status: number; headers: Record<string, string>; body: Buffer; truncated: boolean }> {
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
          Accept: opts.accept,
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
          if (size > opts.maxBytes) {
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
  // URL, IPv6 adreslerini köşeli parantezle verir ([::1]); parantezsiz hali kontrol edilmeli.
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if ((net.isIP(host) || url.hostname.startsWith('[')) && isPrivateIp(host)) {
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

export type SafeBinary = { finalUrl: string; status: number; contentType: string; buffer: Buffer; truncated: boolean };

/** Görsel gibi ikili içerikleri aynı iç ağ korumasıyla indirir. Sınırı aşan dosya "truncated" döner ve kullanılmamalıdır. */
export async function safeFetchBuffer(input: string, maxBytes = 3_500_000): Promise<SafeBinary> {
  const started = Date.now();
  let current = normalizeUrl(input);
  for (let i = 0; i <= MAX_REDIRECTS; i += 1) {
    const result = await requestOnce(current, started, { maxBytes, accept: 'image/avif,image/webp,image/png,image/jpeg,image/svg+xml,image/*;q=0.8' });
    if (result.status >= 300 && result.status < 400 && result.headers.location) {
      current = normalizeUrl(new URL(result.headers.location, current).toString());
      continue;
    }
    return {
      finalUrl: current.toString(),
      status: result.status,
      contentType: (result.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase(),
      buffer: result.body,
      truncated: result.truncated,
    };
  }
  throw new Error('Çok fazla yönlendirme');
}
