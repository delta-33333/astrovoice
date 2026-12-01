// Remplace le module natif `sweph` (addon Node) pour le build Cloudflare Workers.
// Même API minimale que celle utilisée par lib/chart-calc.ts, calculée en JS pur
// avec astronomy-engine (précision ~1′). Activé seulement si CF_BUILD=1 (next.config.ts).
import * as A from 'astronomy-engine';

export const constants = {
  OK: 0,
  ERR: -1,
  SE_GREG_CAL: 1,
  SEFLG_SWIEPH: 2,
  SEFLG_MOSEPH: 4,
  SEFLG_SPEED: 256,
  SE_SUN: 0,
  SE_MOON: 1,
  SE_MERCURY: 2,
  SE_VENUS: 3,
  SE_MARS: 4,
  SE_JUPITER: 5,
  SE_SATURN: 6,
  SE_URANUS: 7,
  SE_NEPTUNE: 8,
  SE_PLUTO: 9,
  SE_MEAN_NODE: 10,
} as const;

const BODY: Record<number, A.Body> = {
  0: A.Body.Sun,
  1: A.Body.Moon,
  2: A.Body.Mercury,
  3: A.Body.Venus,
  4: A.Body.Mars,
  5: A.Body.Jupiter,
  6: A.Body.Saturn,
  7: A.Body.Uranus,
  8: A.Body.Neptune,
  9: A.Body.Pluto,
};

const RAD = Math.PI / 180;
const norm = (x: number) => ((x % 360) + 360) % 360;

export function set_ephe_path(_dir: string): void {}

export function utc_to_jd(y: number, m: number, d: number, h: number, mi: number, s: number, _cal: number) {
  const ms = Date.UTC(y, m - 1, d, h, mi, 0) + s * 1000;
  const jdUt = ms / 86_400_000 + 2440587.5;
  const t = A.MakeTime(new Date(ms));
  const jdEt = t.tt + 2451545.0;
  return { flag: constants.OK, error: '', data: [jdEt, jdUt] };
}

function timeOf(jdUt: number): A.AstroTime {
  return A.MakeTime(jdUt - 2451545.0);
}

function lonAt(jdUt: number, id: number): number {
  const time = timeOf(jdUt);
  if (id === constants.SE_MEAN_NODE) {
    const T = time.tt / 36525;
    return norm(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T + (T * T * T) / 467441 - (T * T * T * T) / 60616000);
  }
  if (id === constants.SE_MOON) return norm(A.Ecliptic(A.GeoVector(A.Body.Moon, time, true)).elon);
  const body = BODY[id];
  return norm(A.Ecliptic(A.GeoVector(body, time, true)).elon);
}

export function calc_ut(jdUt: number, id: number, _flags: number) {
  try {
    if (id !== constants.SE_MEAN_NODE && !(id in BODY)) throw new Error('Astre non géré');
    const lon = lonAt(jdUt, id);
    const dt = id === constants.SE_MOON ? 0.05 : 0.5;
    let diff = lonAt(jdUt + dt, id) - lonAt(jdUt - dt, id);
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    const speed = diff / (2 * dt);
    return { flag: _flags, error: '', data: [lon, 0, 0, speed, 0, 0] };
  } catch (error) {
    return { flag: -1, error: error instanceof Error ? error.message : String(error), data: undefined as unknown as number[] };
  }
}

function eclFromRa(ra: number, eps: number): number {
  return norm(Math.atan2(Math.sin(ra * RAD), Math.cos(ra * RAD) * Math.cos(eps * RAD)) / RAD);
}

export function houses_ex2(jdUt: number, _iflag: number, lat: number, lon: number, _hsys: string) {
  const time = timeOf(jdUt);
  const eps = A.e_tilt(time).tobl;
  const armc = norm(A.SiderealTime(time) * 15 + lon);
  const e = eps * RAD;
  const phi = lat * RAD;
  const mc = eclFromRa(armc, eps);
  const asc = norm(
    Math.atan2(Math.cos(armc * RAD), -(Math.sin(armc * RAD) * Math.cos(e) + Math.tan(phi) * Math.sin(e))) / RAD
  );
  const cusps = new Array<number>(12);
  cusps[0] = asc;
  cusps[9] = mc;
  const polar = Math.abs(lat) >= 90 - eps;
  const placidus = (fraction: number, upper: boolean): number => {
    let ra = norm(armc + (upper ? 90 * fraction : 180 - 90 * fraction));
    for (let i = 0; i < 30; i += 1) {
      const l = eclFromRa(ra, eps);
      const decl = Math.asin(Math.sin(e) * Math.sin(l * RAD));
      const x = Math.tan(phi) * Math.tan(decl);
      const ad = Math.asin(Math.max(-1, Math.min(1, x))) / RAD;
      const next = upper ? norm(armc + fraction * (90 + ad)) : norm(armc + 180 - fraction * (90 - ad));
      if (Math.abs(next - ra) < 1e-7) {
        ra = next;
        break;
      }
      ra = next;
    }
    return eclFromRa(ra, eps);
  };
  if (!polar) {
    cusps[10] = placidus(1 / 3, true);
    cusps[11] = placidus(2 / 3, true);
    cusps[1] = placidus(2 / 3, false);
    cusps[2] = placidus(1 / 3, false);
  } else {
    // Porphyre au-delà du cercle polaire (Placidus indéfini).
    const arc = norm(asc - mc);
    cusps[10] = norm(mc + arc / 3);
    cusps[11] = norm(mc + (2 * arc) / 3);
    const arc2 = norm(mc + 180 - asc);
    cusps[1] = norm(asc + arc2 / 3);
    cusps[2] = norm(asc + (2 * arc2) / 3);
  }
  cusps[3] = norm(mc + 180);
  cusps[4] = norm(cusps[10] + 180);
  cusps[5] = norm(cusps[11] + 180);
  cusps[6] = norm(asc + 180);
  cusps[7] = norm(cusps[1] + 180);
  cusps[8] = norm(cusps[2] + 180);
  return {
    flag: constants.OK,
    error: polar ? 'Placidus indéfini, Porphyre utilisé' : '',
    data: { houses: cusps, points: [asc, mc, armc, 0, 0, 0, 0, 0] },
  };
}

export default { constants, set_ephe_path, utc_to_jd, calc_ut, houses_ex2 };
