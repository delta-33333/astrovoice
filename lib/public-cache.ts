import { isBotUserAgent, VISITOR_COOKIE } from './attribution.ts';

/** Archives d'horoscope du jour : le texte ne change plus. */
export const PAST_DAILY_TTL = 60 * 60 * 24 * 30;
/** Accueil de langue : disponibilités, pas un contenu figé. */
export const HOME_TTL = 60 * 10;
/** Compatibilité, signes, fiches conseiller. */
export const PUBLIC_PAGE_TTL = 60 * 60 * 24;
const MIN_TTL = 60;

const DAILY_PREFIXES = ['/fr/horoscope-du-jour', '/en/daily-horoscope'] as const;

const COMPAT_PREFIXES = [
  '/fr/compatibilite/',
  '/en/compatibility/',
  '/es/compatibilidad/',
  '/de/kompatibilitaet/',
  '/it/compatibilita/',
] as const;

const SIGN_PREFIXES = [
  '/fr/signe/',
  '/en/sign/',
  '/es/signo/',
  '/de/sternzeichen/',
  '/it/segno/',
  '/fr/ascendant/',
  '/en/rising-sign/',
  '/es/ascendente/',
  '/de/aszendent/',
  '/it/ascendente/',
] as const;

const ADVISOR_PREFIXES = [
  '/fr/astrologue/',
  '/en/astrologer/',
  '/es/astrologo/',
  '/de/astrologe/',
  '/it/astrologo/',
] as const;

const WEEKLY_EXACT = new Set([
  '/fr/horoscope',
  '/en/weekly-horoscope',
  '/es/horoscopo-semanal',
  '/de/wochenhoroskop',
  '/it/oroscopo-settimanale',
]);

const LOCALE_HOMES = new Set(['/fr', '/en', '/es', '/de', '/it']);

const AUTH_COOKIES = ['lunara_session', 'lunara_user', 'callastral_admin', 'cl_chat'] as const;

export type PublicCacheKind = 'daily-past' | 'daily-current' | 'weekly' | 'catalog' | 'home';

export interface PublicCachePlan {
  ttl: number;
  swr: number;
  kind: PublicCacheKind;
}

export interface PublicCacheRequest {
  method: string;
  pathname: string;
  searchParams: URLSearchParams;
  cookie: string | null;
  userAgent: string | null;
  accept: string | null;
  rsc: string | null;
  prefetch: string | null;
  purpose: string | null;
  nextUrl: string | null;
  cacheControl: string | null;
}

export function parisDateISO(now: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Paris',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

function parisClock(now: Date): { weekdayIndex: number; elapsed: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Paris',
    hourCycle: 'h23',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(now);
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
  const weekdayIndex = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(value('weekday'));
  const elapsed = Number(value('hour')) * 3600 + Number(value('minute')) * 60 + Number(value('second'));
  return { weekdayIndex, elapsed };
}

export function secondsUntilParisMidnight(now: Date): number {
  return Math.max(MIN_TTL, 86400 - parisClock(now).elapsed);
}

/** Lundi 00:00 heure de Paris : l'horoscope hebdo change de semaine. */
export function secondsUntilNextParisMonday(now: Date): number {
  const { weekdayIndex, elapsed } = parisClock(now);
  const days = 7 - (weekdayIndex < 0 ? 0 : weekdayIndex);
  return Math.max(MIN_TTL, days * 86400 - elapsed);
}

function atLeast(seconds: number): number {
  return Math.max(MIN_TTL, Math.floor(seconds));
}

function dailyPlan(pathname: string, now: Date): PublicCachePlan | null {
  const prefix = DAILY_PREFIXES.find((item) => pathname === item || pathname.startsWith(`${item}/`));
  if (!prefix) return null;
  const rest = pathname.slice(prefix.length + 1);
  const first = rest.split('/')[0] ?? '';
  const today = parisDateISO(now);
  if (/^\d{4}-\d{2}-\d{2}$/.test(first) && first < today) {
    return { ttl: PAST_DAILY_TTL, swr: 60 * 60 * 24 * 7, kind: 'daily-past' };
  }
  return { ttl: atLeast(secondsUntilParisMidnight(now)), swr: 60, kind: 'daily-current' };
}

/** TTL du HTML anonyme, ou null si la route n'est pas un document public mis en cache. */
export function publicPageCache(pathname: string, now: Date): PublicCachePlan | null {
  if (!pathname.startsWith('/') || pathname.includes('//') || pathname.includes('..')) return null;
  const daily = dailyPlan(pathname, now);
  if (daily) return daily;
  if (WEEKLY_EXACT.has(pathname)) {
    return { ttl: atLeast(secondsUntilNextParisMonday(now)), swr: 60 * 60, kind: 'weekly' };
  }
  const catalog = COMPAT_PREFIXES.some((item) => pathname.startsWith(item))
    || SIGN_PREFIXES.some((item) => pathname.startsWith(item))
    || ADVISOR_PREFIXES.some((item) => pathname.startsWith(item));
  if (catalog) return { ttl: PUBLIC_PAGE_TTL, swr: 60 * 60, kind: 'catalog' };
  if (LOCALE_HOMES.has(pathname)) return { ttl: HOME_TTL, swr: 60 * 5, kind: 'home' };
  return null;
}

export function cacheControlHeader(plan: PublicCachePlan): string {
  return `public, s-maxage=${plan.ttl}, stale-while-revalidate=${plan.swr}`;
}

export function searchAllowsPublicCache(params: URLSearchParams): boolean {
  for (const key of params.keys()) {
    if (key === 'all') {
      if (params.get('all') !== '1') return false;
      continue;
    }
    return false;
  }
  return true;
}

function cookieNames(header: string | null): Set<string> {
  const names = new Set<string>();
  if (!header) return names;
  for (const part of header.split(';')) {
    const name = part.split('=')[0]?.trim();
    if (name) names.add(name);
  }
  return names;
}

function hasAuthCookie(names: Set<string>): boolean {
  return AUTH_COOKIES.some((name) => names.has(name));
}

/**
 * Requête dont le HTML peut être stocké : GET/HEAD, route publique, sans cookie de session,
 * sans query d'attribution, sans navigation RSC.
 */
export function publicDocumentPlan(input: PublicCacheRequest, now: Date): PublicCachePlan | null {
  if (input.method !== 'GET' && input.method !== 'HEAD') return null;
  const plan = publicPageCache(input.pathname, now);
  if (!plan) return null;
  if (!searchAllowsPublicCache(input.searchParams)) return null;
  const cookies = cookieNames(input.cookie);
  if (hasAuthCookie(cookies)) return null;
  if (input.rsc || input.prefetch || input.nextUrl) return null;
  if ((input.purpose || '').toLowerCase() === 'prefetch') return null;
  const cc = (input.cacheControl || '').toLowerCase();
  if (cc.includes('no-cache') || cc.includes('no-store')) return null;
  if (input.method === 'GET') {
    const accept = (input.accept || '').toLowerCase();
    if (accept && !accept.includes('text/html') && !accept.includes('*/*') && !accept.includes('text/*')) return null;
  }
  return plan;
}

/**
 * Lecture du cache : robots, ou humain qui a déjà son cookie visiteur.
 * La première visite humaine passe par l'origine pour que le middleware pose cl_vid / cl_ft.
 */
export function mayReadPublicCache(input: PublicCacheRequest, now: Date): PublicCachePlan | null {
  const plan = publicDocumentPlan(input, now);
  if (!plan) return null;
  const cookies = cookieNames(input.cookie);
  if (isBotUserAgent(input.userAgent) || cookies.has(VISITOR_COOKIE)) return plan;
  return null;
}

export function responseMayStore(status: number, headers: Headers): boolean {
  if (status !== 200) return false;
  const type = (headers.get('content-type') || '').toLowerCase();
  if (!type.includes('text/html')) return false;
  // Next marque les pages dynamiques private/no-store à cause de headers().
  // On remplace Cache-Control à l'écriture : le garde-fou est l'absence de Set-Cookie.
  if (typeof headers.getSetCookie === 'function' && headers.getSetCookie().length > 0) return false;
  if (headers.get('set-cookie')) return false;
  return true;
}

/** Clé de cache : chemin + ?all=1 seulement. */
export function cacheKeyUrl(url: URL): string {
  const key = new URL(`${url.origin}${url.pathname}`);
  if (url.searchParams.get('all') === '1' && searchAllowsPublicCache(url.searchParams)) {
    key.searchParams.set('all', '1');
  }
  return key.toString();
}
