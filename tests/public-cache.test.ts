import assert from 'node:assert/strict';
import test from 'node:test';
import { DIRECTORY_RENDER_CAP, FEATURED_ADVISOR_LIMIT, directorySlice } from '../lib/home-offer.ts';
import {
  HOME_TTL,
  PAST_DAILY_TTL,
  PUBLIC_PAGE_TTL,
  cacheControlHeader,
  cacheKeyUrl,
  mayReadPublicCache,
  publicDocumentPlan,
  publicPageCache,
  responseMayStore,
  secondsUntilNextParisMonday,
  secondsUntilParisMidnight,
  type PublicCacheRequest,
} from '../lib/public-cache.ts';

const NOW = new Date('2026-12-13T22:30:00.000Z');

function request(partial: Partial<PublicCacheRequest> & { pathname: string }): PublicCacheRequest {
  return {
    method: 'GET',
    searchParams: new URLSearchParams(),
    cookie: null,
    userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
    accept: 'text/html',
    rsc: null,
    prefetch: null,
    purpose: null,
    nextUrl: null,
    cacheControl: null,
    ...partial,
  };
}

test('TTL : archives, jour courant, compatibilité, fiche, accueil', () => {
  const past = publicPageCache('/fr/horoscope-du-jour/2026-11-14/balance', NOW);
  assert.equal(past?.kind, 'daily-past');
  assert.equal(past?.ttl, PAST_DAILY_TTL);
  const today = publicPageCache('/en/daily-horoscope/2026-12-13/libra', NOW);
  assert.equal(today?.kind, 'daily-current');
  assert.equal(today?.ttl, secondsUntilParisMidnight(NOW));
  assert.ok((today?.ttl ?? 0) < 86400);
  const undated = publicPageCache('/fr/horoscope-du-jour/balance', NOW);
  assert.equal(undated?.kind, 'daily-current');
  const compat = publicPageCache('/it/compatibilita/gemelli-acquario', NOW);
  assert.equal(compat?.ttl, PUBLIC_PAGE_TTL);
  assert.equal(publicPageCache('/es/compatibilidad/geminis-acuario', NOW)?.kind, 'catalog');
  assert.equal(publicPageCache('/de/kompatibilitaet/zwillinge-wassermann', NOW)?.kind, 'catalog');
  assert.equal(publicPageCache('/fr/astrologue/thomas-fuchs', NOW)?.ttl, PUBLIC_PAGE_TTL);
  assert.equal(publicPageCache('/en/astrologer/thomas-fuchs', NOW)?.kind, 'catalog');
  const home = publicPageCache('/es', NOW);
  assert.equal(home?.ttl, HOME_TTL);
  assert.equal(publicPageCache('/fr/horoscope', NOW)?.kind, 'weekly');
  assert.equal(publicPageCache('/fr/horoscope', NOW)?.ttl, secondsUntilNextParisMonday(NOW));
  assert.equal(publicPageCache('/fr/horoscope-2027', NOW), null);
  assert.equal(publicPageCache('/api/natal-chart', NOW), null);
  assert.equal(publicPageCache('/auth', NOW), null);
  assert.equal(publicPageCache('/fr/chat', NOW), null);
  assert.equal(publicPageCache('/payment', NOW), null);
  assert.match(cacheControlHeader(past!), /s-maxage=\d+/);
  assert.match(cacheControlHeader(past!), /stale-while-revalidate=/);
});

test('le cache ignore les sessions, la première visite humaine et les query d’attribution', () => {
  const bot = request({ pathname: '/es' });
  assert.ok(mayReadPublicCache(bot, NOW));
  const human = request({
    pathname: '/es',
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36',
  });
  assert.equal(mayReadPublicCache(human, NOW), null);
  assert.ok(publicDocumentPlan(human, NOW));
  const returning = request({ ...human, cookie: 'cl_vid=aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee' });
  assert.ok(mayReadPublicCache(returning, NOW));
  const logged = request({ pathname: '/fr/astrologue/ada', cookie: 'lunara_session=abc' });
  assert.equal(mayReadPublicCache(logged, NOW), null);
  assert.equal(publicDocumentPlan(logged, NOW), null);
  const chat = request({ pathname: '/es', cookie: 'cl_chat=1' });
  assert.equal(publicDocumentPlan(chat, NOW), null);
  const utm = request({ pathname: '/es', searchParams: new URLSearchParams('utm_source=tiktok') });
  assert.equal(mayReadPublicCache(utm, NOW), null);
  const all = request({ pathname: '/es', searchParams: new URLSearchParams('all=1') });
  assert.ok(mayReadPublicCache(all, NOW));
  assert.equal(mayReadPublicCache(request({ pathname: '/es', searchParams: new URLSearchParams('all=2') }), NOW), null);
  const rsc = request({ pathname: '/es', rsc: '1' });
  assert.equal(mayReadPublicCache(rsc, NOW), null);
  assert.equal(cacheKeyUrl(new URL('https://callastral.com/es?all=1')), 'https://callastral.com/es?all=1');
  assert.equal(cacheKeyUrl(new URL('https://callastral.com/es')), 'https://callastral.com/es');
});

test('une réponse qui pose un cookie n’est pas stockée', () => {
  const ok = new Headers({ 'content-type': 'text/html; charset=utf-8' });
  assert.equal(responseMayStore(200, ok), true);
  assert.equal(responseMayStore(503, ok), false);
  const cookie = new Headers(ok);
  cookie.append('set-cookie', 'cl_vid=abc; Path=/');
  assert.equal(responseMayStore(200, cookie), false);
  const json = new Headers({ 'content-type': 'application/json' });
  assert.equal(responseMayStore(200, json), false);
});

test('?all=1 est plafonné', () => {
  const advisors = Array.from({ length: 80 }, (_, index) => index);
  assert.equal(directorySlice(advisors, false).length, FEATURED_ADVISOR_LIMIT);
  assert.equal(directorySlice(advisors, true).length, DIRECTORY_RENDER_CAP);
  assert.ok(DIRECTORY_RENDER_CAP < advisors.length);
  assert.equal(directorySlice(advisors.slice(0, 5), true).length, 5);
});
