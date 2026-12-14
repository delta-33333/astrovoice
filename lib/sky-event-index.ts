import { BIG_THREE_PATHS, MOON_PATHS } from './free-tools.ts';
import { weekPath } from './zodiac/signs.ts';

/**
 * Index léger des pages « événement du ciel » (chemins, libellés, liens).
 * Le corps des articles reste dans sky-events.ts : l'accueil, l'horoscope du jour
 * et le sitemap n'ont pas à évaluer ces ~380 Ko à chaque invocation.
 */
export type SkyLocale = 'fr' | 'en';
export type SkyEventId = 'leonids2026' | 'mercuryVenusDirect' | 'newMoonScorpio' | 'fullMoonGemini' | 'sagittariusSeason' | 'mercuryRetrograde2027' | 'eclipses2027' | 'marsRetrograde2027' | 'fullMoons2027' | 'newMoons2027' | 'jupiterVirgo2027' | 'saturnRetrograde2027' | 'uranusGemini2027' | 'neptuneAries2027' | 'retrogrades2027' | 'equinoxes2027' | 'venus2027';

export const SKY_EVENT_IDS: SkyEventId[] = ['leonids2026', 'mercuryVenusDirect', 'newMoonScorpio', 'fullMoonGemini', 'sagittariusSeason', 'mercuryRetrograde2027', 'eclipses2027', 'marsRetrograde2027', 'fullMoons2027', 'newMoons2027', 'jupiterVirgo2027', 'saturnRetrograde2027', 'uranusGemini2027', 'neptuneAries2027', 'retrogrades2027', 'equinoxes2027', 'venus2027'];
export const SKY_EVENTS_ORIGIN = 'https://callastral.com';
export const SKY_EVENTS_PUBLISHED = '2026-10-30';

/** Date de publication (et de dernière mise à jour) par page. */
export const SKY_EVENT_PUBLISHED: Record<SkyEventId, string> = {
  leonids2026: '2026-11-17',
  mercuryVenusDirect: '2026-10-30',
  newMoonScorpio: '2026-10-30',
  fullMoonGemini: '2026-11-02',
  sagittariusSeason: '2026-11-02',
  mercuryRetrograde2027: '2026-11-09',
  eclipses2027: '2026-11-09',
  marsRetrograde2027: '2026-11-11',
  fullMoons2027: '2026-11-11',
  newMoons2027: '2026-11-16',
  jupiterVirgo2027: '2026-11-16',
  saturnRetrograde2027: '2026-11-18',
  uranusGemini2027: '2026-11-18',
  neptuneAries2027: '2026-11-20',
  retrogrades2027: '2026-11-20',
  equinoxes2027: '2026-12-07',
  venus2027: '2026-12-07',
};

/** Dernière modification (titres et maillage revus le 02/11/2026). */
export const SKY_EVENT_MODIFIED: Record<SkyEventId, string> = {
  leonids2026: '2026-11-17',
  mercuryVenusDirect: '2026-11-02',
  newMoonScorpio: '2026-11-02',
  fullMoonGemini: '2026-11-02',
  sagittariusSeason: '2026-11-02',
  mercuryRetrograde2027: '2026-12-07',
  eclipses2027: '2026-12-07',
  marsRetrograde2027: '2026-12-07',
  fullMoons2027: '2026-12-07',
  newMoons2027: '2026-11-16',
  jupiterVirgo2027: '2026-11-16',
  saturnRetrograde2027: '2026-11-18',
  uranusGemini2027: '2026-11-18',
  neptuneAries2027: '2026-12-07',
  retrogrades2027: '2026-11-20',
  equinoxes2027: '2026-12-07',
  venus2027: '2026-12-07',
};

export const SKY_EVENT_PATHS: Record<SkyEventId, Record<SkyLocale, string>> = {
  leonids2026: { en: '/en/leonids-2026', fr: '/fr/leonides-2026' },
  mercuryVenusDirect: { en: '/en/mercury-venus-direct-november-2026', fr: '/fr/mercure-venus-direct-novembre-2026' },
  newMoonScorpio: { en: '/en/new-moon-scorpio-november-2026', fr: '/fr/nouvelle-lune-scorpion-novembre-2026' },
  fullMoonGemini: { en: '/en/full-moon-gemini-november-2026', fr: '/fr/pleine-lune-gemeaux-novembre-2026' },
  sagittariusSeason: { en: '/en/sagittarius-season-2026', fr: '/fr/saison-sagittaire-2026' },
  mercuryRetrograde2027: { en: '/en/mercury-retrograde-2027', fr: '/fr/mercure-retrograde-2027' },
  eclipses2027: { en: '/en/eclipses-2027-calendar', fr: '/fr/calendrier-eclipses-2027' },
  marsRetrograde2027: { en: '/en/mars-retrograde-2027', fr: '/fr/mars-retrograde-2027' },
  fullMoons2027: { en: '/en/full-moon-calendar-2027', fr: '/fr/calendrier-pleines-lunes-2027' },
  newMoons2027: { en: '/en/new-moon-calendar-2027', fr: '/fr/calendrier-nouvelles-lunes-2027' },
  jupiterVirgo2027: { en: '/en/jupiter-in-virgo-2027', fr: '/fr/jupiter-en-vierge-2027' },
  saturnRetrograde2027: { en: '/en/saturn-retrograde-2027', fr: '/fr/saturne-retrograde-2027' },
  uranusGemini2027: { en: '/en/uranus-in-gemini-2027', fr: '/fr/uranus-en-gemeaux-2027' },
  neptuneAries2027: { en: '/en/neptune-in-aries-2027', fr: '/fr/neptune-en-belier-2027' },
  retrogrades2027: { en: '/en/retrograde-planets-2027', fr: '/fr/planetes-retrogrades-2027' },
  equinoxes2027: { en: '/en/equinox-solstice-2027', fr: '/fr/equinoxes-solstices-2027' },
  venus2027: { en: '/en/venus-2027', fr: '/fr/venus-2027' },
};

/** Même convention que les pages GEO : x-default = FR. */
export function skyEventAlternates(id: SkyEventId): Record<string, string> {
  return { fr: SKY_EVENT_PATHS[id].fr, en: SKY_EVENT_PATHS[id].en, 'x-default': SKY_EVENT_PATHS[id].fr };
}

export const SKY_LINKS: Record<SkyLocale, { chart: string; moon: string; horoscope: string; daily: string; chat: string; trial: string }> = {
  en: { chart: BIG_THREE_PATHS.en, moon: MOON_PATHS.en, horoscope: weekPath('en'), daily: '/en/daily-horoscope', chat: '/en/chat', trial: '/en/free-trial' },
  fr: { chart: BIG_THREE_PATHS.fr, moon: MOON_PATHS.fr, horoscope: weekPath('fr'), daily: '/fr/horoscope-du-jour', chat: '/fr/chat', trial: '/fr/essai' },
};

export const SKY_EVENT_LABELS: Record<SkyEventId, Record<SkyLocale, string>> = {
  leonids2026: { en: 'Leonids 2026: peak on the night of 17 to 18 November', fr: 'Léonides 2026 : pic dans la nuit du 17 au 18 novembre' },
  mercuryVenusDirect: { en: 'Mercury and Venus direct on 13–14 November 2026', fr: 'Mercure et Vénus directs les 13 et 14 novembre 2026' },
  newMoonScorpio: { en: 'New Moon in Scorpio on 9 November 2026', fr: 'Nouvelle Lune en Scorpion du 9 novembre 2026' },
  fullMoonGemini: { en: 'Full Moon in Gemini (Beaver supermoon) on 24 November 2026', fr: 'Pleine Lune en Gémeaux (super Lune) du 24 novembre 2026' },
  sagittariusSeason: { en: 'Sagittarius season 2026: 22 November to 21 December', fr: 'Saison du Sagittaire 2026 : du 22 novembre au 21 décembre' },
  mercuryRetrograde2027: { en: 'Mercury retrograde 2027: dates and times of the 3 periods', fr: 'Mercure rétrograde 2027 : les 3 dates exactes (heure Paris)' },
  eclipses2027: { en: 'Eclipses 2027: dates, times and effects by sign', fr: 'Éclipses 2027 : dates, heures et effets par signe' },
  marsRetrograde2027: { en: 'Mars retrograde 2027: 10 January to 1 April', fr: 'Mars rétrograde 2027 : du 10 janvier au 1er avril' },
  fullMoons2027: { en: 'Full Moon calendar 2027: the 12 Full Moons', fr: 'Calendrier des Pleines Lunes 2027 : les 12 dates' },
  newMoons2027: { en: 'New Moon calendar 2027: the 13 New Moons', fr: 'Calendrier des Nouvelles Lunes 2027 : les 13 dates' },
  jupiterVirgo2027: { en: 'Jupiter in Virgo 2027: from 26 July', fr: 'Jupiter en Vierge 2027 : à partir du 26 juillet' },
  saturnRetrograde2027: { en: 'Saturn retrograde 2027: 9 August to 24 December in Aries', fr: 'Saturne rétrograde 2027 : du 9 août au 24 décembre en Bélier' },
  uranusGemini2027: { en: 'Uranus in Gemini 2027: dates, retrograde and effects by sign', fr: 'Uranus en Gémeaux 2027 : dates, rétrograde et effets par signe' },
  neptuneAries2027: { en: 'Neptune in Aries 2027: retrograde dates and effects by sign', fr: 'Neptune en Bélier 2027 : rétrograde et effets par signe' },
  retrogrades2027: { en: 'Retrograde planets 2027: the full calendar', fr: 'Planètes rétrogrades 2027 : le calendrier complet' },
  equinoxes2027: { en: 'Equinoxes and solstices 2027: exact dates and times', fr: 'Équinoxes et solstices 2027 : dates et heures exactes' },
  venus2027: { en: 'Venus 2027: dates in every sign, no retrograde', fr: 'Vénus 2027 : dates dans chaque signe, sans rétrograde' },
};
