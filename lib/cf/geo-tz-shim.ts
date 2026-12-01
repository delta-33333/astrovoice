// Remplace `geo-tz` (71 Mo de données) pour Cloudflare Workers : tz-lookup embarqué (~70 Ko).
import tzlookup from '@photostructure/tz-lookup';

export function find(lat: number, lon: number): string[] {
  try {
    return [tzlookup(lat, lon)];
  } catch {
    return [];
  }
}

export default { find };
