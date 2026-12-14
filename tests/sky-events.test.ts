import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SKY_EVENT_IDS,
  SKY_EVENT_PATHS,
  SKY_FACTS,
  formatParis,
  formatUtc,
  signRows,
  skyEventCopy,
  skyEventJsonLd,
  solarHouse,
} from '../lib/sky-events.ts';
import { pageEntries } from '../lib/sitemap-public.ts';

test('heures de Paris et UTC (heure d’hiver depuis le 25/10/2026)', () => {
  assert.equal(formatUtc(SKY_FACTS.mercuryStationDirect.utc, 'en'), '13 November 2026, 15:54 UTC');
  assert.equal(formatParis(SKY_FACTS.mercuryStationDirect.utc, 'en'), '13 November 2026, 16:54 Paris time');
  assert.equal(formatParis(SKY_FACTS.venusStationDirect.utc, 'fr'), '14 novembre 2026 à 1 h 27 (heure de Paris)');
  assert.equal(formatParis(SKY_FACTS.newMoon.utc, 'en'), '9 November 2026, 08:02 Paris time');
  // Avant le changement d’heure : UTC+2.
  assert.equal(formatParis(SKY_FACTS.mercuryStationRetro.utc, 'en'), '24 October 2026, 09:13 Paris time');
});

test('maisons solaires', () => {
  assert.equal(solarHouse(0, 7), 8); // Bélier : Scorpion en maison 8
  assert.equal(solarHouse(7, 7), 1);
  assert.equal(solarHouse(1, 7), 7);
  assert.equal(solarHouse(8, 7), 12);
});

test('chaque page couvre les 12 signes, FAQ, réponse d’abord et JSON-LD sans AggregateRating', () => {
  for (const id of SKY_EVENT_IDS) {
    for (const locale of ['en', 'fr'] as const) {
      const copy = skyEventCopy(id, locale);
      assert.equal(copy.path, SKY_EVENT_PATHS[id][locale]);
      const rows = signRows(id, locale);
      assert.equal(rows.length, 12);
      assert.equal(new Set(rows.map((r) => r.text)).size, 12);
      assert.ok(copy.faqs.length >= 5);
      assert.ok(copy.description.length <= 170, `${copy.path} description ${copy.description.length}`);
      const ld = JSON.stringify(skyEventJsonLd(copy));
      for (const type of ['FAQPage', 'Article', 'BreadcrumbList']) assert.ok(ld.includes(`"${type}"`));
      assert.equal(ld.includes('AggregateRating'), false);
      const links = copy.links.map((l) => l.href).join(' ');
      for (const needle of ['/chat', locale === 'fr' ? '/fr/essai' : '/en/free-trial', locale === 'fr' ? '/fr/lune-aujourdhui' : '/en/moon-sign-today']) {
        assert.ok(links.includes(needle), needle);
      }
    }
  }
  assert.match(skyEventCopy('newMoonScorpio', 'en').answer[0], /07:02 UTC/);
  assert.match(skyEventCopy('mercuryVenusDirect', 'fr').answer[0], /16 h 54/);
});

test('les pages événement sont au sitemap avec hreflang fr/en', () => {
  const entries = pageEntries();
  for (const id of SKY_EVENT_IDS) {
    for (const locale of ['en', 'fr'] as const) {
      const entry = entries.find((item) => item.path === SKY_EVENT_PATHS[id][locale]);
      assert.ok(entry, SKY_EVENT_PATHS[id][locale]);
      assert.equal(entry?.languages?.en, SKY_EVENT_PATHS[id].en);
      assert.equal(entry?.languages?.fr, SKY_EVENT_PATHS[id].fr);
    }
  }
});

test('Pleine Lune en Gémeaux et saison du Sagittaire : heures calculées, liens horoscope du jour', () => {
  assert.equal(formatUtc(SKY_FACTS.fullMoon.utc, 'en'), '24 November 2026, 14:53 UTC');
  assert.equal(formatParis(SKY_FACTS.fullMoon.utc, 'fr'), '24 novembre 2026 à 15 h 53 (heure de Paris)');
  assert.equal(formatParis(SKY_FACTS.sunSagittarius.utc, 'en'), '22 November 2026, 08:23 Paris time');
  assert.equal(formatParis(SKY_FACTS.sunCapricorn.utc, 'fr'), '21 décembre 2026 à 21 h 50 (heure de Paris)');
  assert.match(skyEventCopy('fullMoonGemini', 'en').answer[0], /14:53 UTC/);
  assert.match(skyEventCopy('sagittariusSeason', 'fr').answer[0], /8 h 23/);
  for (const id of SKY_EVENT_IDS) {
    for (const locale of ['en', 'fr'] as const) {
      const copy = skyEventCopy(id, locale);
      const hrefs = copy.links.map((l) => l.href);
      assert.ok(hrefs.includes(locale === 'fr' ? '/fr/horoscope-du-jour' : '/en/daily-horoscope'), `${copy.path} daily`);
      assert.equal(new Set([...hrefs, copy.related.href]).size, hrefs.length + 1, `${copy.path} liens en double`);
      assert.ok(copy.description.length <= 160, `${copy.path} ${copy.description.length}`);
      assert.equal(/Astrology-API/i.test(JSON.stringify(copy)), false);
    }
  }
});

test('Mars rétrograde 2027 et Pleines Lunes 2027 : heures calculées DE440', () => {
  assert.match(skyEventCopy('marsRetrograde2027', 'fr').answer[0], /13 h 59/);
  assert.match(skyEventCopy('marsRetrograde2027', 'en').answer[0], /16:08 Paris/);
  const fm = skyEventCopy('fullMoons2027', 'en');
  assert.equal(fm.rows.length, 12);
  assert.equal(fm.rows[0].utc, '22 January 2027, 12:17 UTC');
  assert.equal(skyEventCopy('fullMoons2027', 'fr').rows[8].paris, '16 septembre 2027 à 1 h 04 (heure de Paris)');
});

test('Nouvelles Lunes 2027 et Jupiter en Vierge 2027 : heures calculées DE440', () => {
  const nm = skyEventCopy('newMoons2027', 'en');
  assert.equal(nm.rows.length, 13);
  assert.equal(nm.rows[0].utc, '7 January 2027, 20:24 UTC');
  assert.equal(skyEventCopy('newMoons2027', 'fr').rows[3].paris, '7 avril 2027 à 1 h 51 (heure de Paris)');
  assert.match(skyEventCopy('jupiterVirgo2027', 'fr').answer[0], /26 juillet, 6 h 49 Paris \(4 h 49 UTC\)/);
  assert.match(skyEventCopy('jupiterVirgo2027', 'en').answer[0], /26 July, 06:49 Paris \(04:49 UTC\)/);
});

test('Saturne rétrograde 2027 et Uranus en Gémeaux 2027 : heures calculées DE440', () => {
  assert.match(skyEventCopy('saturnRetrograde2027', 'en').answer[0], /9 August, 20:06 Paris \(18:06 UTC\)/);
  assert.match(skyEventCopy('saturnRetrograde2027', 'fr').answer[0], /24 décembre, 3 h 46 Paris \(2 h 46 UTC\)/);
  assert.match(skyEventCopy('uranusGemini2027', 'en').answer[0], /8 February, 13:30 Paris \(12:30 UTC\)/);
  assert.match(skyEventCopy('uranusGemini2027', 'fr').answer[0], /15 septembre, 11 h 09 Paris \(9 h 09 UTC\)/);
  for (const id of ['saturnRetrograde2027', 'uranusGemini2027'] as const) {
    for (const locale of ['en', 'fr'] as const) {
      const text = JSON.stringify([skyEventCopy(id, locale), signRows(id, locale)]);
      assert.equal(text.includes('—'), false, `${id} ${locale} tiret cadratin`);
      assert.equal(/1,99|per minute|par minute/i.test(text), false, `${id} ${locale} prix`);
    }
  }
});

test('Neptune en Bélier 2027 et planètes rétrogrades 2027 : heures calculées DE440', () => {
  assert.match(skyEventCopy('neptuneAries2027', 'en').answer[0], /10 July, 00:41 Paris \(9 July, 22:41 UTC\)/);
  assert.match(skyEventCopy('neptuneAries2027', 'fr').answer[0], /15 décembre, 10 h 07 Paris \(9 h 07 UTC\)/);
  assert.match(skyEventCopy('retrogrades2027', 'en').sections[1].paragraphs[0], /13 April, 04:11 Paris \(02:11 UTC\)/);
  assert.match(skyEventCopy('retrogrades2027', 'fr').sections[1].paragraphs[0], /8 mai, 14 h 56 Paris \(12 h 56 UTC\)/);
  for (const id of ['neptuneAries2027', 'retrogrades2027'] as const) {
    for (const locale of ['en', 'fr'] as const) {
      const text = JSON.stringify([skyEventCopy(id, locale), signRows(id, locale)]);
      assert.equal(text.includes('—'), false, `${id} ${locale} tiret cadratin`);
      assert.equal(/1,99|per minute|par minute|AggregateRating|Astrology-API/i.test(text), false, `${id} ${locale} interdit`);
    }
  }
});

test('Équinoxes et solstices 2027 et Vénus 2027 : heures calculées DE440', () => {
  assert.match(skyEventCopy('equinoxes2027', 'en').answer[0], /20 March, 21:25 Paris \(20:25 UTC\)/);
  assert.match(skyEventCopy('equinoxes2027', 'fr').answer[0], /21 juin, 16 h 11 Paris \(14 h 11 UTC\)/);
  assert.match(skyEventCopy('equinoxes2027', 'fr').answer[0], /22 décembre, 3 h 42 Paris \(2 h 42 UTC\)/);
  assert.match(skyEventCopy('venus2027', 'en').answer[1], /12 August, 02:21 Paris \(00:21 UTC\)/);
  assert.match(signRows('venus2027', 'fr')[7].text, /jusqu’au 7 janvier et du 8 octobre au 1er novembre/);
  assert.match(signRows('venus2027', 'en')[10].text, /from 19 December \(until 13 January 2028\)/);
  assert.match(signRows('equinoxes2027', 'en')[9].text, /21 December 2026 to 20 January 2027/);
  for (const id of ['equinoxes2027', 'venus2027'] as const) {
    for (const locale of ['en', 'fr'] as const) {
      const text = JSON.stringify([skyEventCopy(id, locale), signRows(id, locale)]);
      assert.equal(text.includes('—'), false, `${id} ${locale} tiret cadratin`);
      assert.equal(/1,99|per minute|par minute|AggregateRating|Astrology-API|undefined/i.test(text), false, `${id} ${locale} interdit`);
    }
  }
});

test('Super Lunes 2027 et nœuds lunaires 2027 : heures calculées DE440', () => {
  assert.match(skyEventCopy('supermoons2027', 'en').answer[0], /22 January, 13:17 Paris \(12:17 UTC\)/);
  assert.match(skyEventCopy('supermoons2027', 'fr').answer[1], /20 mai, 12 h 59 Paris \(10 h 59 UTC\)/);
  assert.match(skyEventCopy('supermoons2027', 'fr').answer[1], /31 août, 19 h 41 Paris \(17 h 41 UTC\)/);
  assert.match(skyEventCopy('supermoons2027', 'en').answer[1], /24 December, 02:28 Paris \(01:28 UTC\)/);
  assert.match(skyEventCopy('lunarNodes2027', 'en').answer[1], /18 August, 21:24 Paris \(19:24 UTC\)/);
  assert.match(skyEventCopy('lunarNodes2027', 'fr').answer[1], /7 mars, 9 h 11 Paris \(8 h 11 UTC\)/);
  assert.match(signRows('lunarNodes2027', 'fr')[10].text, /maison solaire 1 /);
  assert.match(signRows('supermoons2027', 'en')[4].text, /1st solar house/);
  for (const id of ['supermoons2027', 'lunarNodes2027'] as const) {
    for (const locale of ['en', 'fr'] as const) {
      const text = JSON.stringify([skyEventCopy(id, locale), signRows(id, locale)]);
      assert.equal(text.includes('—'), false, `${id} ${locale} tiret cadratin`);
      assert.equal(/1,99|per minute|par minute|AggregateRating|Astrology-API|undefined/i.test(text), false, `${id} ${locale} interdit`);
      assert.equal(new Set(skyEventCopy(id, locale).rows.map((r) => r.label)).size, skyEventCopy(id, locale).rows.length, `${id} ${locale} libellés uniques`);
    }
  }
});
