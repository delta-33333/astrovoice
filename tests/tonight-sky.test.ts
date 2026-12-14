import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { DateTime } from 'luxon';
import { Body } from 'astronomy-engine';
import { formatArcminute, skyAtUtc } from '../lib/chart-calc.ts';
import { pageEntries } from '../lib/sitemap-public.ts';
import { PARIS } from '../lib/tonight-places.ts';
import { buildTonightSky, formatDistanceKm, sampleBody } from '../lib/tonight-sky.ts';

test('Neptune le 14 décembre 2026 à 19:00 à Paris, coucher du Soleil', () => {
  const when = DateTime.fromObject(
    { year: 2026, month: 12, day: 14, hour: 19, minute: 0 },
    { zone: 'Europe/Paris' },
  ).toJSDate();
  const neptune = sampleBody(PARIS, when, Body.Neptune);
  assert.equal(neptune.signIndex, 0);
  assert.equal(neptune.degree, 1);
  assert.ok(neptune.arcminute >= 34 && neptune.arcminute <= 39, `arcminute ${neptune.arcminute}`);
  assert.ok(Math.abs(neptune.distanceKm - 4.44e9) < 0.03e9, String(neptune.distanceKm));
  assert.equal(formatDistanceKm(neptune.distanceKm, 'fr').startsWith('4,44 milliards'), true);
  assert.equal(neptune.height, 'high');
  assert.equal(neptune.direction, 's');
  assert.ok(neptune.altitude > 35, String(neptune.altitude));
  assert.ok(neptune.azimuth > 160 && neptune.azimuth < 200, String(neptune.azimuth));

  const skyUtc = skyAtUtc(2026, 12, 14, 18, 0);
  const fromSite = skyUtc.bodies.find((body) => body.name === 'Neptune');
  assert.ok(fromSite);
  assert.equal(formatArcminute(fromSite.longitude).sign, 'Bélier');
  assert.ok(Math.abs(fromSite.longitude - neptune.longitude) < 0.05, `${fromSite.longitude} vs ${neptune.longitude}`);

  const sky = buildTonightSky(PARIS, '2026-12-14');
  assert.equal(sky.sunset?.local, '16:54');
  const minutes = sky.sunset ? Number(sky.sunset.local.slice(0, 2)) * 60 + Number(sky.sunset.local.slice(3)) : 0;
  assert.ok(Math.abs(minutes - (16 * 60 + 51)) <= 3, sky.sunset?.local);
  const row = sky.planets.find((planet) => planet.id === 'neptune');
  assert.ok(row);
  assert.equal(row.status, 'optical');
  assert.equal(row.constellation.symbol, 'Psc');
});

test('la page est au sitemap, liée depuis la Lune et le pied de page, sans fournisseur d’API', () => {
  const paths = pageEntries().map((entry) => entry.path);
  assert.equal(paths.includes('/fr/ciel-ce-soir'), true);
  assert.equal(paths.includes('/en/sky-tonight'), true);
  const footer = fs.readFileSync(new URL('../lib/internal-links.ts', import.meta.url), 'utf8');
  assert.match(footer, /skyTonightPath/);
  const moon = fs.readFileSync(new URL('../components/MoonTodayScreen.tsx', import.meta.url), 'utf8');
  assert.match(moon, /skyTonightPath/);
  const screen = fs.readFileSync(new URL('../components/TonightSkyScreen.tsx', import.meta.url), 'utf8');
  const panel = fs.readFileSync(new URL('../components/TonightSkyPanel.tsx', import.meta.url), 'utf8');
  const copy = fs.readFileSync(new URL('../lib/tonight-copy.ts', import.meta.url), 'utf8');
  const joined = `${screen}\n${panel}\n${copy}`;
  assert.match(joined, /Calculé à partir d’éphémérides astronomiques\. Divertissement\. Les conseillères Callastral sont des IA\./);
  assert.match(joined, /Où tombe ce ciel dans TON thème \?/);
  assert.match(joined, /3 min vraiment offertes, sans carte, aucun abonnement/);
  assert.match(joined, /data-cta="sky-tonight-ascendant"/);
  assert.match(joined, /data-cta="sky-tonight-trial"/);
  assert.match(joined, /utm_source/);
  assert.equal(/localStorage|sessionStorage/.test(panel), false);
  assert.equal(/astrology-api|astrotheme|astro-seek|cafeastrology|costar/i.test(joined), false);
  assert.match(screen, /"@type": "WebPage"|'@type': 'WebPage'/);
  assert.match(screen, /canonical: path/);
  assert.match(screen, /skyTonightAlternates/);
});
