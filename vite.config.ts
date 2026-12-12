import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import { readJsonBody, submitMailRequest } from './server/contact-mail';
import { insertEventLog } from './server/db';
import { getRequestMeta } from './server/request';

function contactApiPlugin(env: Record<string, string>): Plugin {
  return {
    name: 'lunara-contact-api',
    configureServer(server) {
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
          const meta = getRequestMeta(req as { headers?: Record<string, string> });
          const result = await submitMailRequest(payload, env, meta);
          res.statusCode = result.status;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(result.body));
        } catch {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              ok: false,
              message: 'Sunucu tarafında bir hata oluştu. Lütfen tekrar deneyin.',
            }),
          );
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
          const meta = getRequestMeta(req as { headers?: Record<string, string> });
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
        } catch {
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
    plugins: [react(), tailwindcss(), contactApiPlugin(env)],
  };
});
