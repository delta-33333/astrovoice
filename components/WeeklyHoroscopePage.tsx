import type { Metadata } from 'next';
import Link from 'next/link';
import ChatCta from '@/components/ChatCta';
import JsonLd from '@/components/JsonLd';
import SeoChrome from '@/components/SeoChrome';
import { horoscopeLeadParts, horoscopeSectionParts, type InlinePart } from '@/lib/internal-links';
import { isLocale, type Locale } from '@/lib/seo';
import { appBaseUrl } from '@/lib/stripe';
import { isThinPath, publishedAlternates } from '@/lib/thin-content';
import { horoscopeModel, type HoroscopeModel } from '@/lib/weekly-sky';
import { articleJsonLd, ctaLinks } from '@/lib/zodiac/articles';

function InlineParagraph({ parts }: { parts: InlinePart[] }) {
  return (
    <p className="mt-4 text-white/80 leading-relaxed">
      {parts.map((part, index) => part.href ? (
        <Link key={`${part.href}-${index}`} href={part.href} className="text-celestial-gold underline">{part.text}</Link>
      ) : (
        <span key={`${part.text}-${index}`}>{part.text}</span>
      ))}
    </p>
  );
}

export async function horoscopeMetadata(
  localeAllowed: Locale,
  props: { params: Promise<{ locale: string }> },
): Promise<Metadata> {
  const { locale } = await props.params;
  if (locale !== localeAllowed || !isLocale(locale)) return {};
  const model = horoscopeModel(locale, new Date());
  const languages = publishedAlternates(locale, model.path, model.alternates);
  return {
    title: model.title,
    description: model.description,
    keywords: model.keywords,
    alternates: { canonical: model.path, languages },
    robots: isThinPath(model.path) ? { index: false, follow: true } : { index: true, follow: true },
    openGraph: { title: model.title, description: model.description, url: model.path, type: 'website' },
  };
}

export function HoroscopePage({ model }: { model: HoroscopeModel }) {
  const origin = appBaseUrl();
  const ctas = ctaLinks(model.locale);
  const alternate = (locale: Locale) => model.alternates[locale] ?? `/${locale}`;
  return (
    <main>
      <SeoChrome locale={model.locale} alternatePath={alternate} />
      <article className="max-w-3xl mx-auto px-4 py-8">
        <h1 className="font-[family-name:var(--font-cinzel)] text-3xl sm:text-4xl text-glow">{model.h1}</h1>
        <p className="mt-4 text-sm text-celestial-gold">{model.entertainment}</p>
        <section className="mt-8">
          <h2 className="font-[family-name:var(--font-cinzel)] text-2xl">
            {{ fr: 'Ciel de la semaine', en: 'Sky of the week', es: 'Cielo de la semana', de: 'Himmel der Woche', it: 'Cielo della settimana' }[model.locale]}
          </h2>
          {model.skyParagraphs.map((paragraph) => (
            <p key={paragraph} className="mt-4 text-white/80 leading-relaxed">{paragraph}</p>
          ))}
          <InlineParagraph parts={horoscopeLeadParts(model.locale)} />
          <div className="mt-5"><ChatCta locale={model.locale} placement="horoscope-top" className="w-full sm:w-auto" /></div>
        </section>
        {model.sections.map((section) => (
          <section key={section.id} id={section.slug} className="mt-10">
            <h2 className="font-[family-name:var(--font-cinzel)] text-2xl">{section.h2}</h2>
            {section.paragraphs.map((paragraph) => (
              <p key={paragraph} className="mt-3 text-white/80 leading-relaxed">{paragraph}</p>
            ))}
            <InlineParagraph parts={horoscopeSectionParts(model.locale, section.id)} />
          </section>
        ))}
        <section className="mt-10">
          <h2 className="font-[family-name:var(--font-cinzel)] text-2xl">
            {{ fr: 'Comment ce texte est calculé', en: 'How this text is calculated', es: 'Cómo se calcula este texto', de: 'Wie dieser Text berechnet wird', it: 'Come è calcolato questo testo' }[model.locale]}
          </h2>
          <p className="mt-4 text-white/75 leading-relaxed">{model.method}</p>
        </section>
        <div className="mt-10 flex flex-col sm:flex-row gap-3">
          <Link href={ctas.calc.href} className="btn-primary text-center">{ctas.calc.label}</Link>
          <Link href={ctas.book.href} data-funnel="book" className="btn-secondary text-center">{ctas.book.label}</Link>
        </div>
        <div className="mt-3"><ChatCta locale={model.locale} placement="horoscope" className="w-full sm:w-auto" /></div>
      </article>
      <JsonLd data={articleJsonLd(origin, model)} />
    </main>
  );
}

export { horoscopeModel };
