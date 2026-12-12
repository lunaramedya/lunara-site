import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';
import { readJsonBody, submitMailRequest } from './server/contact-mail';
import { insertEventLog } from './server/db';
import { getRequestMeta } from './server/request';
// Geliştirmede /api/admin/*, /d/* ve /ret/* uçlarını Vercel'deki gibi çalıştırır.
const devRoutes = [
    { match: /^\/api\/admin\/login(?:\?|$)/, file: '/api/admin/login.ts' },
    { match: /^\/api\/admin\/hunter(?:\?|$)/, file: '/api/admin/hunter.ts' },
    { match: /^\/d\/([^/?]+)\/foto\/(\d+)/, file: '/api/demo.ts', query: (m) => ({ t: m[1], photo: m[2] }) },
    { match: /^\/d\/([^/?]+)/, file: '/api/demo.ts', query: (m) => ({ t: m[1] }) },
    { match: /^\/ret\/([^/?]+)/, file: '/api/optout.ts', query: (m) => ({ t: m[1] }) },
];
function vercelLikeResponse(res) {
    const api = res;
    api.status = (code) => {
        res.statusCode = code;
        return api;
    };
    api.json = (body) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify(body));
    };
    api.send = (body) => {
        res.end(typeof body === 'string' || body instanceof Uint8Array ? body : JSON.stringify(body));
    };
    return api;
}
function devApiPlugin(env) {
    let server;
    return {
        name: 'lunara-dev-api',
        configureServer(devServer) {
            server = devServer;
            Object.assign(process.env, env);
            server.middlewares.use(async (req, res, next) => {
                const url = req.url ?? '/';
                const route = devRoutes.find((r) => r.match.test(url));
                if (!route) {
                    next();
                    return;
                }
                try {
                    const extra = route.query?.(url.match(route.match)) ?? {};
                    const parsed = new URL(url, 'http://localhost');
                    for (const [k, v] of Object.entries(extra))
                        parsed.searchParams.set(k, v);
                    req.url = `${parsed.pathname}?${parsed.searchParams.toString()}`;
                    const mod = await server.ssrLoadModule(route.file);
                    await mod.default(req, vercelLikeResponse(res));
                }
                catch (error) {
                    res.statusCode = 500;
                    res.setHeader('Content-Type', 'application/json');
                    res.end(JSON.stringify({ ok: false, message: error instanceof Error ? error.message : 'Sunucu hatası' }));
                }
            });
            server.middlewares.use('/api/contact', async (req, res, next) => {
                if (req.method === 'OPTIONS') {
                    res.statusCode = 204;
                    res.end();
                    return;
                }
                if (req.method !== 'POST') {
                    next();
                    return;
                }
                try {
                    const payload = await readJsonBody(req);
                    const meta = getRequestMeta(req);
                    const result = await submitMailRequest(payload, env, meta);
                    res.statusCode = result.status;
                    res.setHeader('Content-Type', 'application/json');
                    res.end(JSON.stringify(result.body));
                }
                catch {
                    res.statusCode = 500;
                    res.setHeader('Content-Type', 'application/json');
                    res.end(JSON.stringify({
                        ok: false,
                        message: 'Sunucu tarafında bir hata oluştu. Lütfen tekrar deneyin.',
                    }));
                }
            });
            server.middlewares.use('/api/log', async (req, res) => {
                if (req.method === 'OPTIONS') {
                    res.statusCode = 204;
                    res.end();
                    return;
                }
                if (req.method !== 'POST') {
                    res.statusCode = 405;
                    res.end();
                    return;
                }
                try {
                    const payload = await readJsonBody(req);
                    const meta = getRequestMeta(req);
                    if (payload?.eventType && payload?.eventName) {
                        await insertEventLog(env, {
                            eventType: payload.eventType,
                            eventName: payload.eventName,
                            page: payload.page,
                            sessionId: payload.sessionId,
                            metadata: payload.metadata,
                            ip: meta.ip ?? null,
                            userAgent: meta.userAgent ?? null,
                            referrer: meta.referrer ?? null,
                        });
                    }
                    res.statusCode = 200;
                    res.setHeader('Content-Type', 'application/json');
                    res.end(JSON.stringify({ ok: true }));
                }
                catch {
                    res.statusCode = 500;
                    res.setHeader('Content-Type', 'application/json');
                    res.end(JSON.stringify({ ok: false }));
                }
            });
        },
    };
}
export default defineConfig(({ mode }) => {
    const env = loadEnv(mode, process.cwd(), '');
    return {
        plugins: [react(), tailwindcss(), devApiPlugin(env)],
    };
});
