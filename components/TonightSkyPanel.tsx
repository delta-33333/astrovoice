'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { TONIGHT_COPY, formatCivilDate, formatDistanceKm, type TonightLocale } from '@/lib/tonight-copy';
import { findSkyPlace, herePlace, placeName, SKY_PLACES, type SkyPlace } from '@/lib/tonight-places';
import type { SkyClock, TonightSky } from '@/lib/tonight-sky';

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const;

function withUtm(href: string, utm: string): string {
  if (!utm) return href;
  return href.includes('?') ? `${href}&${utm}` : `${href}?${utm}`;
}

function clockLabel(clock: SkyClock | null, copy: (typeof TONIGHT_COPY)['fr'], none: string): string {
  if (!clock) return none;
  if (clock.dayOffset > 0) return `${clock.local} (${copy.nextDay})`;
  if (clock.dayOffset < 0) return `${clock.local} (${copy.prevDay})`;
  return clock.local;
}

export default function TonightSkyPanel({
  locale,
  initial,
  ascendantHref,
  trialHref,
}: {
  locale: TonightLocale;
  initial: TonightSky;
  ascendantHref: string;
  trialHref: string;
}) {
  const copy = TONIGHT_COPY[locale];
  const [sky, setSky] = useState(initial);
  const [query, setQuery] = useState(placeName(SKY_PLACES.find((place) => place.id === initial.placeId) ?? SKY_PLACES[0], locale));
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [utm, setUtm] = useState('');

  useEffect(() => {
    const incoming = new URLSearchParams(window.location.search);
    const keep = new URLSearchParams();
    for (const key of UTM_KEYS) {
      const value = incoming.get(key);
      if (value) keep.set(key, value.slice(0, 120));
    }
    setUtm(keep.toString());
  }, []);

  async function showPlace(place: SkyPlace) {
    setBusy(true);
    setNote(null);
    try {
      const { buildTonightSky } = await import('@/lib/tonight-sky');
      setSky(buildTonightSky(place, initial.date));
      setQuery(placeName(place, locale));
    } catch {
      setNote(copy.unknownCity);
    } finally {
      setBusy(false);
    }
  }

  function onCity(event: FormEvent) {
    event.preventDefault();
    const found = findSkyPlace(query, locale);
    if (!found) {
      setNote(copy.unknownCity);
      return;
    }
    void showPlace(found);
  }

  function onGeo() {
    if (!navigator.geolocation) {
      setNote(copy.geoDenied);
      return;
    }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const place = herePlace(
          position.coords.latitude,
          position.coords.longitude,
          Intl.DateTimeFormat().resolvedOptions().timeZone,
          locale,
        );
        if (!place) {
          setBusy(false);
          setNote(copy.geoDenied);
          return;
        }
        void showPlace(place);
      },
      () => {
        setBusy(false);
        setNote(copy.geoDenied);
      },
      { enableHighAccuracy: false, maximumAge: 60_000, timeout: 8000 },
    );
  }

  const dateLabel = formatCivilDate(sky.date, locale);
  const shown = SKY_PLACES.find((place) => place.id === sky.placeId);
  const cityLabel = shown ? placeName(shown, locale) : query;

  return (
    <div>
      <p className="mt-2 text-sm text-white/70">
        {cityLabel} · {dateLabel} · {copy.columns.at21}
      </p>
      <form onSubmit={onCity} className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
        <label className="block flex-1 text-sm">
          <span className="text-white/70">{copy.cityLabel}</span>
          <input
            name="city"
            value={query}
            list="sky-cities"
            autoComplete="off"
            onChange={(event) => setQuery(event.target.value)}
            className="mt-1 w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-white"
          />
        </label>
        <button type="submit" disabled={busy} className="btn-secondary">{busy ? copy.calculating : copy.cityButton}</button>
        <button type="button" disabled={busy} onClick={onGeo} className="btn-secondary">{copy.geoButton}</button>
      </form>
      <datalist id="sky-cities">
        {SKY_PLACES.map((place) => <option key={place.id} value={placeName(place, locale)} />)}
      </datalist>
      <p className="mt-2 text-xs text-white/50">{copy.privacy}</p>
      {note ? <p className="mt-2 text-sm text-celestial-gold" role="status">{note}</p> : null}

      <section className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="card-glow rounded-2xl border border-celestial-gold/30 bg-celestial-purple/10 p-4">
          <p className="text-xs uppercase tracking-widest text-celestial-gold">{copy.sunSet}</p>
          <p className="mt-1 font-[family-name:var(--font-cinzel)] text-2xl">{clockLabel(sky.sunset, copy, copy.none)}</p>
          {sky.sunrise ? <p className="mt-1 text-xs text-white/60">{copy.sunRise} {clockLabel(sky.sunrise, copy, copy.none)}</p> : null}
        </div>
        <div className="card-glow rounded-2xl border border-celestial-gold/30 bg-celestial-purple/10 p-4">
          <p className="text-xs uppercase tracking-widest text-celestial-gold">{copy.moonTitle}</p>
          <p className="mt-1 font-[family-name:var(--font-cinzel)] text-2xl capitalize">{copy.phases[sky.moon.phase]}</p>
          <p className="mt-1 text-xs text-white/60">{sky.moon.illumination} % {copy.lit}</p>
        </div>
        <div className="card-glow rounded-2xl border border-celestial-gold/30 bg-celestial-purple/10 p-4">
          <p className="text-xs uppercase tracking-widest text-celestial-gold">{copy.phase}</p>
          <p className="mt-1 text-sm text-white/80">{copy.columns.rise} {clockLabel(sky.moon.rise, copy, copy.none)}</p>
          <p className="mt-1 text-sm text-white/80">{copy.columns.set} {clockLabel(sky.moon.set, copy, copy.none)}</p>
          <p className="mt-1 text-xs text-white/60">{copy.signs[sky.moon.signIndex]} {sky.moon.degree}°{String(sky.moon.arcminute).padStart(2, '0')}′</p>
        </div>
      </section>

      <div className="mt-8 overflow-x-auto">
        <table className="w-full min-w-[44rem] text-sm">
          <caption className="sr-only">{copy.tableCaption}</caption>
          <thead>
            <tr className="text-left text-white/60">
              <th scope="col" className="py-2 pr-3">{copy.columns.planet}</th>
              <th scope="col" className="py-2 pr-3">{copy.columns.status}</th>
              <th scope="col" className="py-2 pr-3">{copy.columns.rise}</th>
              <th scope="col" className="py-2 pr-3">{copy.columns.set}</th>
              <th scope="col" className="py-2 pr-3">{copy.columns.at21}</th>
              <th scope="col" className="py-2 pr-3">{copy.columns.constellation}</th>
              <th scope="col" className="py-2 pr-3">{copy.columns.distance}</th>
              <th scope="col" className="py-2">{copy.columns.sign}</th>
            </tr>
          </thead>
          <tbody>
            {sky.planets.map((planet) => {
              const altitude = Math.round(planet.altitude);
              const height = `${copy.height[planet.height]}, ${altitude}° · ${copy.direction[planet.direction]}`;
              return (
                <tr key={planet.id} className="border-t border-white/10 align-top">
                  <th scope="row" className="py-2 pr-3 font-semibold text-left">{copy.planets[planet.id]}</th>
                  <td className="py-2 pr-3">{copy.status[planet.status]}</td>
                  <td className="py-2 pr-3 whitespace-nowrap">{clockLabel(planet.rise, copy, copy.none)}</td>
                  <td className="py-2 pr-3 whitespace-nowrap">{clockLabel(planet.set, copy, copy.none)}</td>
                  <td className="py-2 pr-3">{height}</td>
                  <td className="py-2 pr-3">{copy.constellations[planet.constellation.symbol] ?? planet.constellation.en}</td>
                  <td className="py-2 pr-3 whitespace-nowrap">{formatDistanceKm(planet.distanceKm, locale)}</td>
                  <td className="py-2 whitespace-nowrap">{copy.signs[planet.signIndex]} {planet.degree}°{String(planet.arcminute).padStart(2, '0')}′</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <section className="mt-8 rounded-3xl border border-celestial-gold/30 bg-celestial-purple/10 p-5 sm:p-6">
        <h2 className="font-[family-name:var(--font-cinzel)] text-2xl text-celestial-gold">{copy.ctaTitle}</h2>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <Link href={withUtm(ascendantHref, utm)} data-cta="sky-tonight-ascendant" className="btn-secondary text-center">
            {copy.ctaAsc}
          </Link>
          <Link href={withUtm(trialHref, utm)} data-cta="sky-tonight-trial" data-funnel="trial" className="btn-primary text-center">
            {copy.ctaTrial}
          </Link>
        </div>
        <p className="mt-3 text-xs text-white/60">{copy.ctaNote}</p>
      </section>
    </div>
  );
}
