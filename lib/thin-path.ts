import { ARTICLE_NOINDEX } from './article-noindex.ts';
import { LOCALES, type Locale } from './seo.ts';

const NOINDEX = new Set(ARTICLE_NOINDEX);

/**
 * Signe, ascendant, compatibilité : décision noindex précalculée.
 * N'importe pas l'éphéméride ni le corpus entier (ça dépassait le CPU du Worker).
 */
export function articleIsThin(path: string): boolean {
  return NOINDEX.has(path);
}

/** hreflang publié : les pages noindex ne restent pas dans le groupe des pages indexables. */
export function publishedAlternates(
  locale: Locale,
  path: string,
  alternates: Record<string, string>,
  thin: (path: string) => boolean = articleIsThin,
): Record<string, string> {
  if (thin(path)) return { [locale]: path, 'x-default': path };
  const published: Record<string, string> = {};
  for (const item of LOCALES) {
    const href = alternates[item];
    if (href && !thin(href)) published[item] = href;
  }
  if (!published[locale]) published[locale] = path;
  const fallback = LOCALES.map((item) => published[item]).find((href): href is string => Boolean(href)) ?? path;
  published['x-default'] = published.fr ?? fallback;
  return published;
}
