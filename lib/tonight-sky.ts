import { DateTime } from 'luxon';
import {
  AngleBetween,
  Body,
  Constellation,
  Ecliptic,
  Equator,
  GeoVector,
  Horizon,
  Illumination,
  KM_PER_AU,
  Observer,
  SearchRiseSet,
  SiderealTime,
  type Body as BodyName,
} from 'astronomy-engine';
import { moonPhase, type PhaseId } from './free-tools.ts';
import { defaultPlace, type SkyPlace } from './tonight-places.ts';

/**
 * Ciel d’un soir pour une ville.
 * Moteur : astronomy-engine, la même éphéméride que le Worker utilise
 * pour skyAtUtc / buildWeekSky (lib/cf/sweph-shim.ts). On ne rappelle pas
 * skyAtUtc ici : sur le Worker il ne renvoie ni la distance ni la hauteur,
 * et un second passage doublerait le CPU. Le test compare la longitude
 * tropicale à skyAtUtc.
 *
 * Le rendu serveur ne calcule que la ville par défaut, mémoïsée pour la
 * date locale. Une autre ville est calculée dans le navigateur.
 */

export const SAMPLE_HOUR = 21;

export type PlanetId = 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune';

export type Compass = 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w' | 'nw';

export type HeightBand = 'below' | 'low' | 'mid' | 'high';

/** Ce que l’on peut dire, factuellement, de la visibilité ce soir. */
export type EveningStatus = 'naked' | 'optical' | 'glare' | 'low' | 'set' | 'later' | 'morning' | 'down';

export interface SkyClock {
  iso: string;
  local: string;
  dayOffset: number;
}

export interface BodySample {
  longitude: number;
  signIndex: number;
  degree: number;
  arcminute: number;
  distanceKm: number;
  altitude: number;
  azimuth: number;
  direction: Compass;
  height: HeightBand;
  constellation: { symbol: string; en: string };
  magnitude: number | null;
  elongation: number;
  /** Ascension droite en heures, équateur de la date. Sert au lever/coucher analytique. */
  ra: number;
  dec: number;
}

export interface PlanetEvening extends BodySample {
  id: PlanetId;
  status: EveningStatus;
  rise: SkyClock | null;
  set: SkyClock | null;
}

export interface TonightSky {
  date: string;
  zone: string;
  placeId: string;
  latitude: number;
  longitude: number;
  sampleHour: number;
  sampleIso: string;
  sunset: SkyClock | null;
  sunrise: SkyClock | null;
  moon: {
    phase: PhaseId;
    illumination: number;
    rise: SkyClock | null;
    set: SkyClock | null;
    signIndex: number;
    degree: number;
    arcminute: number;
  };
  planets: PlanetEvening[];
}

const PLANETS: Array<{ id: PlanetId; body: BodyName }> = [
  { id: 'mercury', body: Body.Mercury },
  { id: 'venus', body: Body.Venus },
  { id: 'mars', body: Body.Mars },
  { id: 'jupiter', body: Body.Jupiter },
  { id: 'saturn', body: Body.Saturn },
  { id: 'uranus', body: Body.Uranus },
  { id: 'neptune', body: Body.Neptune },
];

const DIRS: Compass[] = ['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];
const NAKED_MAG = 5.5;
const ELONGATION_MIN = 12;
const ALT_MIN = 5;

export function zodiacOf(longitude: number): { signIndex: number; degree: number; arcminute: number } {
  let lon = ((longitude % 360) + 360) % 360;
  let signIndex = Math.floor(lon / 30) % 12;
  let within = lon - signIndex * 30;
  let degree = Math.floor(within + 1e-9);
  let arcminute = Math.round((within - degree) * 60);
  if (arcminute >= 60) {
    arcminute = 0;
    degree += 1;
  }
  if (degree >= 30) {
    degree = 0;
    signIndex = (signIndex + 1) % 12;
  }
  return { signIndex, degree, arcminute };
}

export function compassOf(azimuth: number): Compass {
  const az = ((azimuth % 360) + 360) % 360;
  return DIRS[Math.round(az / 45) % 8];
}

export function heightOf(altitude: number): HeightBand {
  if (altitude < 0) return 'below';
  if (altitude < 15) return 'low';
  if (altitude < 35) return 'mid';
  return 'high';
}

export { formatDistanceKm } from './tonight-copy.ts';

function atLocal(place: SkyPlace, date: string, hour: number, minute = 0): Date {
  let local = DateTime.fromISO(date, { zone: place.zone }).set({ hour, minute, second: 0, millisecond: 0 });
  if (!local.isValid) {
    local = DateTime.fromISO(date, { zone: place.zone }).set({ hour: hour + 1, minute, second: 0, millisecond: 0 });
  }
  if (!local.isValid) throw new Error('date');
  return local.toJSDate();
}

function clockOf(date: Date | null, zone: string, civilDate: string): SkyClock | null {
  if (!date) return null;
  const local = DateTime.fromJSDate(date, { zone });
  if (!local.isValid) return null;
  const rounded = local.plus({ seconds: 30 }).startOf('minute');
  const civil = DateTime.fromISO(civilDate, { zone }).startOf('day');
  const dayOffset = Math.round(rounded.startOf('day').diff(civil, 'days').days);
  return {
    iso: date.toISOString(),
    local: rounded.toFormat('HH:mm'),
    dayOffset,
  };
}

function vectorLength(vector: { x: number; y: number; z: number }): number {
  return Math.hypot(vector.x, vector.y, vector.z);
}

function observerOf(place: SkyPlace): Observer {
  return new Observer(place.latitude, place.longitude, 0);
}

/** Position apparente d’un astre à un instant, pour un lieu. */
export function sampleBody(place: SkyPlace, when: Date, body: BodyName, sunVector?: ReturnType<typeof GeoVector>): BodySample {
  const observer = observerOf(place);
  const ofDate = Equator(body, when, observer, true, true);
  const horizontal = Horizon(when, observer, ofDate.ra, ofDate.dec, 'normal');
  const j2000 = Equator(body, when, observer, false, true);
  const star = Constellation(j2000.ra, j2000.dec);
  const vector = GeoVector(body, when, true);
  const sun = sunVector ?? GeoVector(Body.Sun, when, true);
  const longitude = Ecliptic(vector).elon;
  const zodiac = zodiacOf(longitude);
  let magnitude: number | null = null;
  if (body !== Body.Sun) {
    try {
      magnitude = Illumination(body, when).mag;
    } catch {
      magnitude = null;
    }
  }
  return {
    longitude,
    ...zodiac,
    distanceKm: vectorLength(vector) * KM_PER_AU,
    altitude: horizontal.altitude,
    azimuth: horizontal.azimuth,
    direction: compassOf(horizontal.azimuth),
    height: heightOf(horizontal.altitude),
    constellation: { symbol: star.symbol, en: star.name },
    magnitude,
    elongation: AngleBetween(sun, vector),
    ra: ofDate.ra,
    dec: ofDate.dec,
  };
}

const DEG = Math.PI / 180;
/** Jour sidéral moyen, en millisecondes. */
const SIDEREAL_MS = 86_164_090.5;

function hourAngleHours(raHours: number, when: Date, longitude: number): number {
  const lst = SiderealTime(when) + longitude / 15;
  const ha = ((lst - raHours) % 24 + 24) % 24;
  return ha > 12 ? ha - 24 : ha;
}

/** Hauteur géométrique approchée, sans nouvelle position d’éphéméride. */
function altitudeFromRa(ra: number, decDeg: number, when: Date, latitude: number, longitude: number): number {
  const ha = hourAngleHours(ra, when, longitude) * 15 * DEG;
  const dec = decDeg * DEG;
  const phi = latitude * DEG;
  const sinAlt = Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(ha);
  return Math.asin(Math.max(-1, Math.min(1, sinAlt))) / DEG;
}

/**
 * Lever et coucher d’une planète à partir de l’ascension droite à 21 h.
 * La parallaxe est négligeable ; l’écart avec une recherche itérative reste de l’ordre de la minute.
 * Le Soleil et la Lune passent par SearchRiseSet (rayon et parallaxe).
 */
function planetRiseSet(sample: BodySample, place: SkyPlace, when: Date): { rise: Date | null; set: Date | null } {
  const h0 = -0.5667;
  const phi = place.latitude * DEG;
  const dec = sample.dec * DEG;
  const cosH = (Math.sin(h0 * DEG) - Math.sin(phi) * Math.sin(dec)) / (Math.cos(phi) * Math.cos(dec));
  if (!Number.isFinite(cosH) || Math.abs(cosH) > 1) return { rise: null, set: null };
  const siderealHourMs = SIDEREAL_MS / 24;
  const half = (Math.acos(cosH) / DEG / 15) * siderealHourMs;
  const ha = hourAngleHours(sample.ra, when, place.longitude);
  const transit = when.getTime() - ha * siderealHourMs;
  let rise = transit - half;
  let set = transit + half;
  if (sample.altitude < 0) {
    if (rise < when.getTime()) rise += 86_400_000;
    if (set < rise) set += 86_400_000;
  } else {
    if (rise > when.getTime()) rise -= 86_400_000;
    if (set < when.getTime()) set += 86_400_000;
  }
  return { rise: new Date(rise), set: new Date(set) };
}

function altitudeAt(body: BodyName, when: Date, observer: Observer): number {
  const ofDate = Equator(body, when, observer, true, true);
  return Horizon(when, observer, ofDate.ra, ofDate.dec, 'normal').altitude;
}

function riseSet(body: BodyName, observer: Observer, sunset: Date, upAtDusk: boolean): { rise: Date | null; set: Date | null } {
  if (upAtDusk) {
    return {
      rise: SearchRiseSet(body, observer, +1, sunset, -1.2)?.date ?? null,
      set: SearchRiseSet(body, observer, -1, sunset, 1.2)?.date ?? null,
    };
  }
  const rise = SearchRiseSet(body, observer, +1, sunset, 1.2)?.date ?? null;
  const set = SearchRiseSet(body, observer, -1, new Date(sunset.getTime() - 60_000), 1.5)?.date ?? null;
  return { rise, set };
}

function statusOf(sample: BodySample, altAtSunset: number | null, rise: Date | null, when21: Date, sunrise: Date | null, zone: string): EveningStatus {
  const nearSun = sample.elongation < ELONGATION_MIN;
  if (sample.altitude >= ALT_MIN) {
    if (nearSun) return 'glare';
    if (sample.magnitude !== null && sample.magnitude > NAKED_MAG) return 'optical';
    return 'naked';
  }
  if (sample.altitude >= 0) return nearSun ? 'glare' : 'low';
  if (altAtSunset !== null && altAtSunset >= ALT_MIN) return nearSun ? 'glare' : 'set';
  if (rise && sunrise && rise.getTime() > when21.getTime() && rise.getTime() < sunrise.getTime() - 60 * 60_000) {
    if (nearSun) return 'glare';
    const hour = DateTime.fromJSDate(rise, { zone }).hour;
    // Après 1 h, ce n’est plus « ce soir » : l’astre se lève en fin de nuit.
    if (hour >= 21 || hour < 1) return 'later';
    return 'morning';
  }
  return nearSun ? 'glare' : 'down';
}

export function buildTonightSky(place: SkyPlace, date: string): TonightSky {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('date');
  const observer = observerOf(place);
  const noon = atLocal(place, date, 12);
  const when21 = atLocal(place, date, SAMPLE_HOUR);
  const sunsetAt = SearchRiseSet(Body.Sun, observer, -1, noon, 1)?.date ?? null;
  const sunriseAt = SearchRiseSet(Body.Sun, observer, +1, sunsetAt ?? noon, 1)?.date ?? null;
  const sunVector = GeoVector(Body.Sun, when21, true);
  const sunLon = Ecliptic(sunVector).elon;
  const moonSample = sampleBody(place, when21, Body.Moon, sunVector);
  const moonEvents = sunsetAt ? riseSet(Body.Moon, observer, sunsetAt, altitudeAt(Body.Moon, sunsetAt, observer) > 0) : { rise: null, set: null };
  const phase = moonPhase(sunLon, moonSample.longitude);

  const planets: PlanetEvening[] = PLANETS.map(({ id, body }) => {
    const sample = sampleBody(place, when21, body, sunVector);
    const events = planetRiseSet(sample, place, when21);
    const altSunset = sunsetAt
      ? altitudeFromRa(sample.ra, sample.dec, sunsetAt, place.latitude, place.longitude)
      : null;
    return {
      id,
      ...sample,
      status: statusOf(sample, altSunset, events.rise, when21, sunriseAt, place.zone),
      rise: clockOf(events.rise, place.zone, date),
      set: clockOf(events.set, place.zone, date),
    };
  });

  return {
    date,
    zone: place.zone,
    placeId: place.id,
    latitude: place.latitude,
    longitude: place.longitude,
    sampleHour: SAMPLE_HOUR,
    sampleIso: when21.toISOString(),
    sunset: clockOf(sunsetAt, place.zone, date),
    sunrise: clockOf(sunriseAt, place.zone, date),
    moon: {
      phase: phase.id,
      illumination: phase.illumination,
      rise: clockOf(moonEvents.rise, place.zone, date),
      set: clockOf(moonEvents.set, place.zone, date),
      signIndex: moonSample.signIndex,
      degree: moonSample.degree,
      arcminute: moonSample.arcminute,
    },
    planets,
  };
}

const cache = new Map<string, TonightSky>();

/** Ville par défaut, une fois par date locale et par isolate. */
export function cachedDefaultSky(locale: 'fr' | 'en', now = new Date()): TonightSky {
  const place = defaultPlace(locale);
  const date = DateTime.fromJSDate(now, { zone: place.zone }).toISODate() ?? '';
  const key = `${place.id}:${date}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const sky = buildTonightSky(place, date);
  cache.set(key, sky);
  if (cache.size > 4) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  return sky;
}
