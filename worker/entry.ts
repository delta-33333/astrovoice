// Point d'entrée Cloudflare Workers : handler vinext + crons (ex-vercel.json) + proxy des médias sociaux.
import handler from 'vinext/server/fetch-handler';

export * from 'vinext/server/fetch-handler';

type Env = Record<string, unknown> & { CRON_SECRET?: string };
type Ctx = { waitUntil(promise: Promise<unknown>): void; passThroughOnException?(): void };

// Mêmes horaires (UTC) que les crons Vercel d'origine.
const CRONS: Record<string, string> = {
  '0 5 * * *': '/api/cron/slots',
  '0 7 * * *': '/api/cron/reminders',
  '0 8 * * *': '/api/cron/weekly-renewal',
};

// /media/social/* (≈860 Mo de vidéos) n'est pas dans les assets du Worker : servi par le Worker callastral-media.
const MEDIA_ORIGIN = 'https://callastral-media.ju-descostes.workers.dev';

type FetchHandler = { fetch(request: Request, env: Env, ctx: Ctx): Promise<Response> };
const app = handler as unknown as FetchHandler;

export default {
  async fetch(request: Request, env: Env, ctx: Ctx): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/media/social/')) {
      return fetch(new Request(MEDIA_ORIGIN + url.pathname + url.search, request));
    }
    return app.fetch(request, env, ctx);
  },
  async scheduled(controller: { cron: string }, env: Env, ctx: Ctx): Promise<void> {
    const path = CRONS[controller.cron];
    const secret = typeof env.CRON_SECRET === 'string' ? env.CRON_SECRET : '';
    if (!path || !secret) return;
    const request = new Request(`https://callastral.com${path}`, {
      headers: { authorization: `Bearer ${secret}`, 'user-agent': 'cloudflare-cron' },
    });
    ctx.waitUntil(app.fetch(request, env, ctx).then((response) => console.log('cron', path, response.status)));
  },
};
