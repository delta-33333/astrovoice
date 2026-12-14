// Point d'entrée Cloudflare Workers : handler vinext + cache HTML anonyme + crons + proxy médias.
import handler from 'vinext/server/fetch-handler';
import {
  cacheControlHeader,
  cacheKeyUrl,
  mayReadPublicCache,
  publicDocumentPlan,
  responseMayStore,
  type PublicCacheRequest,
} from '../lib/public-cache.ts';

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

function cacheRequest(request: Request, url: URL): PublicCacheRequest {
  return {
    method: request.method,
    pathname: url.pathname,
    searchParams: url.searchParams,
    cookie: request.headers.get('cookie'),
    userAgent: request.headers.get('user-agent'),
    accept: request.headers.get('accept'),
    rsc: request.headers.get('rsc'),
    prefetch: request.headers.get('next-router-prefetch'),
    purpose: request.headers.get('purpose') || request.headers.get('sec-purpose'),
    nextUrl: request.headers.get('next-url'),
    cacheControl: request.headers.get('cache-control'),
  };
}

function edgeCache(): Cache | null {
  const cachesGlobal = (globalThis as { caches?: { default?: Cache } }).caches;
  return cachesGlobal?.default ?? null;
}

function htmlResponse(response: Response, cacheStatus: 'HIT' | 'MISS', head: boolean): Response {
  const headers = new Headers(response.headers);
  headers.set('CF-Cache-Status', cacheStatus);
  if (head) return new Response(null, { status: response.status, statusText: response.statusText, headers });
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

async function serveApp(request: Request, env: Env, ctx: Ctx): Promise<Response> {
  const url = new URL(request.url);
  const info = cacheRequest(request, url);
  const now = new Date();
  const readable = mayReadPublicCache(info, now);
  const cache = edgeCache();
  const key = new Request(cacheKeyUrl(url), { method: 'GET' });

  if (readable && cache) {
    const hit = await cache.match(key);
    if (hit) return htmlResponse(hit, 'HIT', request.method === 'HEAD');
  }

  // curl -I envoie HEAD : on rend en GET pour pouvoir stocker le HTML.
  const upstream = request.method === 'HEAD' && publicDocumentPlan(info, now)
    ? new Request(request.url, { method: 'GET', headers: request.headers })
    : request;
  const response = await app.fetch(upstream, env, ctx);
  const plan = publicDocumentPlan(info, now);
  if (!plan || !cache || !responseMayStore(response.status, response.headers)) {
    if (request.method === 'HEAD' && upstream !== request) {
      return new Response(null, { status: response.status, statusText: response.statusText, headers: response.headers });
    }
    return response;
  }

  const headers = new Headers(response.headers);
  const control = cacheControlHeader(plan);
  headers.set('Cache-Control', control);
  headers.set('CDN-Cache-Control', control);
  headers.set('Vary', 'Accept-Encoding');
  const stored = new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  const copy = stored.clone();
  ctx.waitUntil(cache.put(key, copy));
  return htmlResponse(stored, 'MISS', request.method === 'HEAD');
}

export default {
  async fetch(request: Request, env: Env, ctx: Ctx): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/media/social/')) {
      return fetch(new Request(MEDIA_ORIGIN + url.pathname + url.search, request));
    }
    return serveApp(request, env, ctx);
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
