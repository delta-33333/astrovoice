import type { PhaseId } from './free-tools.ts';
import type { Compass, EveningStatus, HeightBand, PlanetId } from './tonight-sky.ts';

export type TonightLocale = 'fr' | 'en';

export interface TonightCopy {
  title: string;
  description: string;
  h1: string;
  intro: string;
  disclaimer: string;
  cityLabel: string;
  cityButton: string;
  geoButton: string;
  calculating: string;
  unknownCity: string;
  geoDenied: string;
  privacy: string;
  sunSet: string;
  sunRise: string;
  moonTitle: string;
  phase: string;
  lit: string;
  tableCaption: string;
  columns: {
    planet: string;
    status: string;
    rise: string;
    set: string;
    at21: string;
    constellation: string;
    distance: string;
    sign: string;
  };
  status: Record<EveningStatus, string>;
  height: Record<HeightBand, string>;
  direction: Record<Compass, string>;
  planets: Record<PlanetId, string>;
  signs: string[];
  constellations: Record<string, string>;
  nextDay: string;
  prevDay: string;
  none: string;
  methodTitle: string;
  method: string[];
  ctaTitle: string;
  ctaAsc: string;
  ctaTrial: string;
  ctaNote: string;
  phases: Record<PhaseId, string>;
  moonLink: string;
}

const STATUS_FR: Record<EveningStatus, string> = {
  naked: 'visible à l’œil nu',
  optical: 'pas à l’œil nu',
  glare: 'trop près du Soleil',
  low: 'trop basse',
  set: 'déjà couchée',
  later: 'se lève plus tard',
  morning: 'en fin de nuit',
  down: 'non visible',
};

const STATUS_EN: Record<EveningStatus, string> = {
  naked: 'visible to the naked eye',
  optical: 'not to the naked eye',
  glare: 'too close to the Sun',
  low: 'too low',
  set: 'already set',
  later: 'rises later',
  morning: 'late in the night',
  down: 'not visible',
};

const DIR_FR: Record<Compass, string> = {
  n: 'nord', ne: 'nord-est', e: 'est', se: 'sud-est', s: 'sud', sw: 'sud-ouest', w: 'ouest', nw: 'nord-ouest',
};

const DIR_EN: Record<Compass, string> = {
  n: 'north', ne: 'north-east', e: 'east', se: 'south-east', s: 'south', sw: 'south-west', w: 'west', nw: 'north-west',
};

const HEIGHT_FR: Record<HeightBand, string> = {
  below: 'sous l’horizon', low: 'basse', mid: 'moyenne', high: 'haute',
};

const HEIGHT_EN: Record<HeightBand, string> = {
  below: 'below the horizon', low: 'low', mid: 'medium', high: 'high',
};

const PLANETS_FR: Record<PlanetId, string> = {
  mercury: 'Mercure', venus: 'Vénus', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturne', uranus: 'Uranus', neptune: 'Neptune',
};

const PLANETS_EN: Record<PlanetId, string> = {
  mercury: 'Mercury', venus: 'Venus', mars: 'Mars', jupiter: 'Jupiter', saturn: 'Saturn', uranus: 'Uranus', neptune: 'Neptune',
};

const SIGNS_FR = ['Bélier', 'Taureau', 'Gémeaux', 'Cancer', 'Lion', 'Vierge', 'Balance', 'Scorpion', 'Sagittaire', 'Capricorne', 'Verseau', 'Poissons'];
const SIGNS_EN = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];

const CONST_FR: Record<string, string> = {
  Ari: 'Bélier', Tau: 'Taureau', Gem: 'Gémeaux', Cnc: 'Cancer', Leo: 'Lion', Vir: 'Vierge',
  Lib: 'Balance', Sco: 'Scorpion', Oph: 'Serpentaire', Sgr: 'Sagittaire', Cap: 'Capricorne',
  Aqr: 'Verseau', Psc: 'Poissons', Cet: 'Baleine', Ori: 'Orion', Aur: 'Cocher', Sex: 'Sextant',
  Ser: 'Serpent', Sct: 'Écu', Aql: 'Aigle', Peg: 'Pégase', And: 'Andromède', Per: 'Persée',
  Hya: 'Hydre', Crv: 'Corbeau', Crt: 'Coupe',
};

const PHASES_FR: Record<PhaseId, string> = {
  new: 'Nouvelle Lune',
  waxingCrescent: 'premier croissant',
  firstQuarter: 'premier quartier',
  waxingGibbous: 'gibbeuse croissante',
  full: 'Pleine Lune',
  waningGibbous: 'gibbeuse décroissante',
  lastQuarter: 'dernier quartier',
  waningCrescent: 'dernier croissant',
};

const PHASES_EN: Record<PhaseId, string> = {
  new: 'New Moon',
  waxingCrescent: 'waxing crescent',
  firstQuarter: 'first quarter',
  waxingGibbous: 'waxing gibbous',
  full: 'Full Moon',
  waningGibbous: 'waning gibbous',
  lastQuarter: 'last quarter',
  waningCrescent: 'waning crescent',
};

const METHOD_FR = [
  'Le coucher du Soleil est celui du bord supérieur, avec la réfraction usuelle, arrondi à la minute. La hauteur et la direction sont prises à 21 h, heure locale de la ville.',
  '« Visible à l’œil nu » : le centre de l’astre est à plus de 5° au-dessus de l’horizon à 21 h, à plus de 12° du Soleil, et sa magnitude est inférieure à 5,5. Au-delà, le tableau dit « pas à l’œil nu ». « Déjà couchée » : elle était au-dessus de l’horizon au coucher du Soleil, mais plus à 21 h. « Se lève plus tard » : elle se lève entre 21 h et 1 h. « En fin de nuit » : elle ne se lève qu’après 1 h, avant l’aube.',
  'La constellation est la figure du ciel. Le signe est la position dans le zodiaque tropical, celui des thèmes. Les deux ne coïncident pas : un astre peut être dans un signe et dans une autre constellation.',
  'La page affiche la ville par défaut. Une autre ville de la liste, ou la position indiquée par le navigateur, est calculée sur votre appareil. Rien n’est enregistré.',
];

const METHOD_EN = [
  'Sunset is the upper limb of the Sun, with standard refraction, rounded to the nearest minute. Height and direction are taken at 21:00, local time of the city.',
  '“Visible to the naked eye” means the body’s centre is more than 5° above the horizon at 21:00, more than 12° from the Sun, and brighter than magnitude 5.5. Fainter than that, the table says “not to the naked eye”. “Already set” means it was up at sunset but not at 21:00. “Rises later” means it rises between 21:00 and 01:00. “Late in the night” means it rises only after 01:00, before dawn.',
  'The constellation is the figure in the sky. The sign is the position in the tropical zodiac, the one used for charts. The two do not match: a body can be in one sign and in another constellation.',
  'The page shows the default city. Another city from the list, or the position reported by the browser, is calculated on your device. Nothing is stored.',
];

export const TONIGHT_COPY: Record<TonightLocale, TonightCopy> = {
  fr: {
    title: 'Le vrai ciel ce soir : planètes visibles et coucher du Soleil',
    description: 'Le vrai ciel ce soir à Paris : coucher du Soleil, Lune et planètes visibles, hauteur, direction et distance. Éphémérides, divertissement.',
    h1: 'Le vrai ciel ce soir',
    intro: 'Pour ce soir, à l’heure locale de la ville : le coucher du Soleil, la phase de la Lune, et pour Mercure, Vénus, Mars, Jupiter, Saturne, Uranus et Neptune, si l’astre est visible, son lever, son coucher, sa hauteur vers 21 h, sa constellation, sa distance et sa position dans le zodiaque tropical. Ce sont des positions calculées, pas une prédiction.',
    disclaimer: 'Calculé à partir d’éphémérides astronomiques. Divertissement. Les conseillères Callastral sont des IA.',
    cityLabel: 'Ville',
    cityButton: 'Afficher cette ville',
    geoButton: 'Utiliser ma position',
    calculating: 'Calcul…',
    unknownCity: 'Cette ville n’est pas dans la liste. Choisissez-en une, ou utilisez la position du navigateur.',
    geoDenied: 'La position du navigateur n’est pas disponible. La ville affichée ne change pas.',
    privacy: 'Le choix de ville reste dans la page. Rien n’est enregistré.',
    sunSet: 'Coucher du Soleil',
    sunRise: 'Lever du Soleil',
    moonTitle: 'Lune',
    phase: 'Phase',
    lit: 'partie éclairée',
    tableCaption: 'Planètes ce soir',
    columns: {
      planet: 'Planète',
      status: 'Ce soir',
      rise: 'Lever',
      set: 'Coucher',
      at21: 'Vers 21 h',
      constellation: 'Constellation',
      distance: 'Distance',
      sign: 'Signe tropical',
    },
    status: STATUS_FR,
    height: HEIGHT_FR,
    direction: DIR_FR,
    planets: PLANETS_FR,
    signs: SIGNS_FR,
    constellations: CONST_FR,
    nextDay: 'lendemain',
    prevDay: 'veille',
    none: '—',
    methodTitle: 'Comment c’est calculé',
    method: METHOD_FR,
    ctaTitle: 'Où tombe ce ciel dans TON thème ?',
    ctaAsc: 'Calculer mon ascendant',
    ctaTrial: 'Essayer 3 minutes',
    ctaNote: '3 min vraiment offertes, sans carte, aucun abonnement ; prix fixe, l’appel s’arrête tout seul.',
    phases: PHASES_FR,
    moonLink: 'La Lune aujourd’hui',
  },
  en: {
    title: 'The real sky tonight: visible planets and sunset time',
    description: 'The real sky tonight in London: sunset, the Moon and visible planets, with height, direction and distance. Ephemeris, entertainment.',
    h1: 'The real sky tonight',
    intro: 'For tonight, in the city’s local time: sunset, the Moon’s phase, and for Mercury, Venus, Mars, Jupiter, Saturn, Uranus and Neptune, whether the body is visible, its rise and set, its height around 21:00, its constellation, its distance and its place in the tropical zodiac. These are calculated positions, not a prediction.',
    disclaimer: 'Calculated from astronomical ephemerides. Entertainment. Callastral advisors are AIs.',
    cityLabel: 'City',
    cityButton: 'Show this city',
    geoButton: 'Use my location',
    calculating: 'Calculating…',
    unknownCity: 'That city is not in the list. Pick one, or use the browser’s location.',
    geoDenied: 'The browser location is not available. The city on the page stays as it is.',
    privacy: 'The city you pick stays on this page. Nothing is stored.',
    sunSet: 'Sunset',
    sunRise: 'Sunrise',
    moonTitle: 'Moon',
    phase: 'Phase',
    lit: 'illuminated',
    tableCaption: 'Planets tonight',
    columns: {
      planet: 'Planet',
      status: 'Tonight',
      rise: 'Rise',
      set: 'Set',
      at21: 'Around 21:00',
      constellation: 'Constellation',
      distance: 'Distance',
      sign: 'Tropical sign',
    },
    status: STATUS_EN,
    height: HEIGHT_EN,
    direction: DIR_EN,
    planets: PLANETS_EN,
    signs: SIGNS_EN,
    constellations: {},
    nextDay: 'next day',
    prevDay: 'day before',
    none: '—',
    methodTitle: 'How this is calculated',
    method: METHOD_EN,
    ctaTitle: 'Where does this sky fall in YOUR chart?',
    ctaAsc: 'Calculate my rising sign',
    ctaTrial: 'Try 3 free minutes',
    ctaNote: '3 minutes truly free, no card, no subscription; fixed price, the call stops by itself.',
    phases: PHASES_EN,
    moonLink: 'Moon sign today',
  },
};

export function formatDistanceKm(km: number, locale: TonightLocale): string {
  const fr = locale === 'fr';
  if (km >= 1e9) {
    const text = (km / 1e9).toFixed(2).replace('.', fr ? ',' : '.');
    return fr ? `${text} milliards de km` : `${text} billion km`;
  }
  const millions = km / 1e6;
  const text = (millions >= 100 ? Math.round(millions).toString() : millions.toFixed(1)).replace('.', fr ? ',' : '.');
  return fr ? `${text} millions de km` : `${text} million km`;
}

export function formatCivilDate(date: string, locale: TonightLocale): string {
  const [year, month, day] = date.split('-').map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return new Intl.DateTimeFormat(locale === 'fr' ? 'fr-FR' : 'en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(utc);
}
