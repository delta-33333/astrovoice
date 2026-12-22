import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import CallastralLockup from '@/components/CallastralLockup';
import FreeToolLinks from '@/components/FreeToolLinks';
import JsonLd from '@/components/JsonLd';
import TonightSkyPanel from '@/components/TonightSkyPanel';
import { ascendantPath } from '@/lib/ascendant-tool';
import { trialPath } from '@/lib/free-call';
import { moonPath, skyTonightAlternates, skyTonightPath } from '@/lib/free-tools';
import { COMMON } from '@/lib/free-tools-copy';
import { localeHomePath } from '@/lib/seo';
import { appBaseUrl } from '@/lib/stripe';
import { TONIGHT_COPY, formatCivilDate, type TonightLocale } from '@/lib/tonight-copy';
import { cachedDefaultSky } from '@/lib/tonight-sky';

export async function tonightMetadata(props: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await props.params;
  if (locale !== 'fr' && locale !== 'en') return {};
  const copy = TONIGHT_COPY[locale];
  const path = skyTonightPath(locale);
  return {
    title: copy.title,
    description: copy.description,
    alternates: { canonical: path, languages: skyTonightAlternates() },
    openGraph: { title: copy.title, description: copy.description, url: path, type: 'website' },
  };
}

export default async function TonightSkyScreen(props: { params: Promise<{ locale: string }>; slug: string }) {
  const { locale: raw } = await props.params;
  if (raw !== 'fr' && raw !== 'en') notFound();
  const locale: TonightLocale = raw;
  const path = skyTonightPath(locale);
  if (`/${locale}/${props.slug}` !== path) permanentRedirect(path);
  const copy = TONIGHT_COPY[locale];
  const common = COMMON[locale];
  const sky = cachedDefaultSky(locale);
  const origin = appBaseUrl();
  const dateLabel = formatCivilDate(sky.date, locale);
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: copy.h1,
    url: `${origin}${path}`,
    description: copy.description,
    inLanguage: locale,
    dateModified: sky.sampleIso,
    isAccessibleForFree: true,
    publisher: { '@type': 'Organization', name: 'Callastral', url: origin },
  };

  return (
    <main className="pb-28 sm:pb-0">
      <header className="border-b border-white/10">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <Link href={localeHomePath(locale)} className="inline-flex items-center min-w-0">
            <CallastralLockup className="h-7 w-auto sm:h-8" />
          </Link>
          <nav aria-label="Langues" className="flex gap-2 text-xs text-white/70">
            <Link href={skyTonightPath('fr')} hrefLang="fr" className={locale === 'fr' ? 'text-celestial-gold' : 'hover:text-white'}>FR</Link>
            <Link href={skyTonightPath('en')} hrefLang="en" className={locale === 'en' ? 'text-celestial-gold' : 'hover:text-white'}>EN</Link>
          </nav>
        </div>
      </header>
      <JsonLd data={jsonLd} />
      <article className="max-w-3xl mx-auto px-4 py-8">
        <nav aria-label="breadcrumb" className="text-sm text-white/50 mb-4">
          <Link href={localeHomePath(locale)}>{common.home}</Link>
          <span> / </span>
          <span>{copy.h1}</span>
        </nav>
        <h1 className="font-[family-name:var(--font-cinzel)] text-3xl sm:text-4xl text-glow">{copy.h1}</h1>
        <p className="mt-4 text-lg text-white/90 leading-relaxed">{copy.intro}</p>
        <p className="mt-3 text-sm text-white/70">{dateLabel}. <Link href={moonPath(locale)} className="underline text-celestial-gold">{copy.moonLink}</Link>.</p>
        <p className="mt-3 text-sm text-white/60">{copy.disclaimer}</p>

        <TonightSkyPanel
          locale={locale}
          initial={sky}
          ascendantHref={ascendantPath(locale)}
          trialHref={trialPath(locale)}
        />

        <section className="mt-12">
          <h2 className="font-[family-name:var(--font-cinzel)] text-2xl text-celestial-gold">{copy.methodTitle}</h2>
          {copy.method.map((paragraph) => (
            <p key={paragraph.slice(0, 24)} className="mt-3 text-white/80 leading-relaxed">{paragraph}</p>
          ))}
        </section>
        <FreeToolLinks locale={locale} current="sky" />
      </article>
    </main>
  );
}
