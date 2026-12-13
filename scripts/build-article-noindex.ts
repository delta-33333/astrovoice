import { writeFileSync } from 'node:fs';
import { assessProgrammatic } from '../lib/thin-content.ts';

const paths = assessProgrammatic(new Date())
  .rows
  .filter((row) => row.kind !== 'horoscope' && row.noindex)
  .map((row) => row.path)
  .sort();

const body = `// Généré par scripts/build-article-noindex.ts — ne pas éditer à la main.
// Pages signes / ascendants / compatibilités sous le seuil (noindex). L'horoscope
// hebdomadaire reste calculé à la volée : il dépend du ciel de la semaine.
export const ARTICLE_NOINDEX: readonly string[] = ${JSON.stringify(paths, null, 2)};
`;

writeFileSync(new URL('../lib/article-noindex.ts', import.meta.url), body);
console.log(`article-noindex: ${paths.length} chemins`);
