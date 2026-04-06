/**
 * IP-based region detection for map version selection.
 * Called once at signup — the result is stored permanently in Firestore.
 *
 * Region codes:
 *   INTL   — International (default: Americas, Europe, Africa, Oceania, SEA, etc.)
 *   CN     — China (mainland + HK + Macau)
 *   IN     — India
 *   RU     — Russia, Belarus
 *   JP_KR  — Japan, South Korea
 *   AR     — Arab/MENA league countries
 */

// Country code → map region
const COUNTRY_TO_REGION = {
  // China (mainland + SARs)
  CN: 'CN', HK: 'CN', MO: 'CN',

  // India
  IN: 'IN',

  // Russia + Belarus
  RU: 'RU', BY: 'RU',

  // Japan / South Korea
  JP: 'JP_KR', KR: 'JP_KR',

  // Arab / MENA
  SA: 'AR', AE: 'AR', QA: 'AR', KW: 'AR', BH: 'AR', OM: 'AR',
  YE: 'AR', IQ: 'AR', SY: 'AR', JO: 'AR', LB: 'AR', EG: 'AR',
  LY: 'AR', TN: 'AR', DZ: 'AR', MA: 'AR', SD: 'AR', PS: 'AR',
  MR: 'AR',
};

/**
 * Detect the user's map region from their IP address.
 * Uses ipapi.co (free, no API key needed, 1000 req/day).
 * Falls back to 'INTL' on any failure.
 */
export async function detectMapRegion() {
  try {
    const res = await fetch('https://ipapi.co/json/', { signal: AbortSignal.timeout(5000) });
    if (!res.ok) return 'INTL';
    const data = await res.json();
    const countryCode = data.country_code; // e.g. 'US', 'CN', 'IN'
    return COUNTRY_TO_REGION[countryCode] || 'INTL';
  } catch {
    return 'INTL';
  }
}
