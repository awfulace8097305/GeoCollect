/**
 * IP-based region detection for map version selection.
 * Refreshes the map version from IP-based region signals.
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
 * Uses multiple free IP geolocation services because local/dev browsers
 * sometimes block or throttle one provider.
 * Falls back to 'INTL' on any failure.
 */
export async function detectMapRegion() {
  const detectors = [
    {
      url: 'https://ipapi.co/json/',
      getCountryCode: data => data.country_code,
    },
    {
      url: 'https://ipwho.is/',
      getCountryCode: data => data.country_code,
    },
    {
      url: 'https://get.geojs.io/v1/ip/country.json',
      getCountryCode: data => data.country,
    },
  ];

  for (const detector of detectors) {
    try {
      const res = await fetch(detector.url, { signal: AbortSignal.timeout(5000) });
      if (!res.ok) continue;
      const data = await res.json();
      const countryCode = detector.getCountryCode(data);
      if (COUNTRY_TO_REGION[countryCode]) return COUNTRY_TO_REGION[countryCode];
    } catch {
      // Try the next provider.
    }
  }

  return 'INTL';
}
