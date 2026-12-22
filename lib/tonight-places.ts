/** Villes du ciel du soir. Coordonnées fixes : aucun géocodage, aucun stockage. */

export interface SkyPlace {
  id: string;
  latitude: number;
  longitude: number;
  zone: string;
  names: { fr: string; en: string };
}

export const PARIS: SkyPlace = {
  id: 'paris',
  latitude: 48.8566,
  longitude: 2.3522,
  zone: 'Europe/Paris',
  names: { fr: 'Paris', en: 'Paris' },
};

export const LONDON: SkyPlace = {
  id: 'london',
  latitude: 51.5074,
  longitude: -0.1278,
  zone: 'Europe/London',
  names: { fr: 'Londres', en: 'London' },
};

export const SKY_PLACES: SkyPlace[] = [
  PARIS,
  { id: 'lyon', latitude: 45.764, longitude: 4.8357, zone: 'Europe/Paris', names: { fr: 'Lyon', en: 'Lyon' } },
  { id: 'marseille', latitude: 43.2965, longitude: 5.3698, zone: 'Europe/Paris', names: { fr: 'Marseille', en: 'Marseille' } },
  { id: 'toulouse', latitude: 43.6047, longitude: 1.4442, zone: 'Europe/Paris', names: { fr: 'Toulouse', en: 'Toulouse' } },
  { id: 'bordeaux', latitude: 44.8378, longitude: -0.5792, zone: 'Europe/Paris', names: { fr: 'Bordeaux', en: 'Bordeaux' } },
  { id: 'lille', latitude: 50.6292, longitude: 3.0573, zone: 'Europe/Paris', names: { fr: 'Lille', en: 'Lille' } },
  { id: 'nantes', latitude: 47.2184, longitude: -1.5536, zone: 'Europe/Paris', names: { fr: 'Nantes', en: 'Nantes' } },
  { id: 'strasbourg', latitude: 48.5734, longitude: 7.7521, zone: 'Europe/Paris', names: { fr: 'Strasbourg', en: 'Strasbourg' } },
  { id: 'nice', latitude: 43.7102, longitude: 7.262, zone: 'Europe/Paris', names: { fr: 'Nice', en: 'Nice' } },
  { id: 'rennes', latitude: 48.1173, longitude: -1.6778, zone: 'Europe/Paris', names: { fr: 'Rennes', en: 'Rennes' } },
  { id: 'brussels', latitude: 50.8503, longitude: 4.3517, zone: 'Europe/Brussels', names: { fr: 'Bruxelles', en: 'Brussels' } },
  { id: 'geneva', latitude: 46.2044, longitude: 6.1432, zone: 'Europe/Zurich', names: { fr: 'Genève', en: 'Geneva' } },
  LONDON,
  { id: 'manchester', latitude: 53.4808, longitude: -2.2426, zone: 'Europe/London', names: { fr: 'Manchester', en: 'Manchester' } },
  { id: 'edinburgh', latitude: 55.9533, longitude: -3.1883, zone: 'Europe/London', names: { fr: 'Édimbourg', en: 'Edinburgh' } },
  { id: 'madrid', latitude: 40.4168, longitude: -3.7038, zone: 'Europe/Madrid', names: { fr: 'Madrid', en: 'Madrid' } },
  { id: 'berlin', latitude: 52.52, longitude: 13.405, zone: 'Europe/Berlin', names: { fr: 'Berlin', en: 'Berlin' } },
  { id: 'rome', latitude: 41.9028, longitude: 12.4964, zone: 'Europe/Rome', names: { fr: 'Rome', en: 'Rome' } },
  { id: 'lisbon', latitude: 38.7223, longitude: -9.1393, zone: 'Europe/Lisbon', names: { fr: 'Lisbonne', en: 'Lisbon' } },
  { id: 'amsterdam', latitude: 52.3676, longitude: 4.9041, zone: 'Europe/Amsterdam', names: { fr: 'Amsterdam', en: 'Amsterdam' } },
  { id: 'montreal', latitude: 45.5017, longitude: -73.5673, zone: 'America/Toronto', names: { fr: 'Montréal', en: 'Montreal' } },
  { id: 'new-york', latitude: 40.7128, longitude: -74.006, zone: 'America/New_York', names: { fr: 'New York', en: 'New York' } },
  { id: 'los-angeles', latitude: 34.0522, longitude: -118.2437, zone: 'America/Los_Angeles', names: { fr: 'Los Angeles', en: 'Los Angeles' } },
];

export function defaultPlace(locale: 'fr' | 'en'): SkyPlace {
  return locale === 'fr' ? PARIS : LONDON;
}

export function placeName(place: SkyPlace, locale: 'fr' | 'en'): string {
  return place.names[locale];
}

function fold(value: string): string {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

/** Correspondance exacte sur le nom affiché. Pas de géocodage. */
export function findSkyPlace(query: string, locale: 'fr' | 'en'): SkyPlace | null {
  const key = fold(query);
  if (!key) return null;
  return SKY_PLACES.find((place) => fold(place.names.fr) === key || fold(place.names.en) === key) ?? null;
}

export function herePlace(latitude: number, longitude: number, zone: string, locale: 'fr' | 'en'): SkyPlace | null {
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
  if (Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return null;
  const ns = latitude >= 0 ? 'N' : 'S';
  const ew = longitude >= 0 ? 'E' : locale === 'fr' ? 'O' : 'W';
  const label = `${Math.abs(latitude).toFixed(2)}° ${ns}, ${Math.abs(longitude).toFixed(2)}° ${ew}`;
  const safeZone = safeTimeZone(zone);
  return {
    id: 'here',
    latitude,
    longitude,
    zone: safeZone,
    names: { fr: label, en: label },
  };
}

function safeTimeZone(zone: string): string {
  try {
    Intl.DateTimeFormat('en-GB', { timeZone: zone }).format(new Date());
    return zone;
  } catch {
    return 'UTC';
  }
}
