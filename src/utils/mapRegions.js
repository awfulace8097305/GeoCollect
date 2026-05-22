import {
  AKSAI_CHIN_GEOMETRY,
  ARUNACHAL_PRADESH_GEOMETRY,
  CRIMEA_GEOMETRY,
  PAKISTANI_KASHMIR_GEOMETRY,
} from '../data/disputedAreas.js';

export const MAP_REGION_OPTIONS = [
  { code: 'INTL', label: 'International' },
  { code: 'CN', label: 'China' },
  { code: 'IN', label: 'India' },
  { code: 'RU', label: 'Russia' },
  { code: 'JP_KR', label: 'Japan/Korea' },
  { code: 'AR', label: 'Arab/MENA' },
];

export const MAP_REGION_NOTES = {
  INTL: 'Hong Kong and Macau render as China. Taiwan and Kosovo render independently; Siachen, Spratly, Scarborough, and Western Sahara render as disputed when available.',
  CN: 'Hong Kong, Macau, Taiwan, Kosovo, Siachen, Spratly, Scarborough, Aksai Chin, and South Tibet render under parent claims; Western Sahara renders as disputed.',
  IN: 'Hong Kong and Macau render as China. Siachen, Aksai Chin, and Arunachal Pradesh render as India; Western Sahara renders as disputed when available.',
  RU: 'Hong Kong and Macau render as China. Kosovo renders as Serbia; Crimea renders as Russia; Western Sahara renders as disputed when available.',
  JP_KR: 'Hong Kong and Macau render as China. Taiwan, East Asia sea features, and Western Sahara render as disputed; Kosovo renders independently.',
  AR: 'Hong Kong and Macau render as China. Israel is listed as Palestine; Western Sahara renders as Morocco when available.',
};

export const GEOJSON_ID_MAP_BASE = {
  'guinea-bissau': 'guinea_bissau',
  'timor-leste': 'timor_leste',
  'marshall_is': 'marshall_islands',
  'hong_kong': 'china',
  'macao': 'china',
  'st_martin': 'france',
  'sint_maarten': 'netherlands',
  'usnb_guantanamo_bay': 'united_states',
  'gibraltar': 'united_kingdom',
  'baikonur': 'kazakhstan',
  'curaçao': 'netherlands',
  'aruba': 'netherlands',
  'turks_and_caicos_is': 'united_kingdom',
  'st_pierre_and_miquelon': 'france',
  'pitcairn_is': 'united_kingdom',
  'fr_polynesia': 'france',
  'us_minor_outlying_is': 'united_states',
  'montserrat': 'united_kingdom',
  'us_virgin_is': 'united_states',
  'st_barthélemy': 'france',
  'anguilla': 'united_kingdom',
  'british_virgin_is': 'united_kingdom',
  'cayman_is': 'united_kingdom',
  'bermuda': 'united_kingdom',
  'heard_i_and_mcdonald_is': 'australia',
  'saint_helena': 'united_kingdom',
  'jersey': 'united_kingdom',
  'guernsey': 'united_kingdom',
  'isle_of_man': 'united_kingdom',
  'åland': 'finland',
  'faeroe_is': 'denmark',
  'indian_ocean_ter': 'australia',
  'br_indian_ocean_ter': 'united_kingdom',
  'norfolk_island': 'australia',
  'cook_is': 'new_zealand',
  'wallis_and_futuna_is': 'france',
  's_geo_and_the_is': 'united_kingdom',
  'niue': 'new_zealand',
  'american_samoa': 'united_states',
  'guam': 'united_states',
  'n_mariana_is': 'united_states',
  'coral_sea_is': 'australia',
  'clipperton_i': 'france',
  'ashmore_and_cartier_is': 'australia',
  'bajo_nuevo_bank': 'colombia',
  'serranilla_bank': 'colombia',
  'n._cyprus': 'cyprus',
  'cyprus_un_buffer_zone': 'cyprus',
  'akrotiri': 'cyprus',
  'dhekelia': 'cyprus',
  'crimea': 'ukraine',
};

export const GEOJSON_ID_MAP_BY_REGION = {
  INTL: {},
  CN: {
    taiwan: 'china',
    kosovo: 'serbia',
    siachen_glacier: 'china',
    spratly_is: 'china',
    scarborough_reef: 'china',
  },
  IN: { siachen_glacier: 'india' },
  RU: { kosovo: 'serbia', crimea: 'russia' },
  JP_KR: {},
  AR: { western_sahara: 'morocco' },
};

export const DISPUTED_BY_REGION = {
  INTL: new Set(['siachen_glacier', 'spratly_is', 'scarborough_reef', 'western_sahara']),
  CN: new Set(['western_sahara']),
  IN: new Set(['spratly_is', 'scarborough_reef', 'western_sahara']),
  RU: new Set(['siachen_glacier', 'spratly_is', 'scarborough_reef', 'western_sahara']),
  JP_KR: new Set(['siachen_glacier', 'spratly_is', 'scarborough_reef', 'taiwan', 'western_sahara']),
  AR: new Set(['siachen_glacier', 'spratly_is', 'scarborough_reef']),
};

const HIMALAYA_DISPUTE_AREAS = [
  {
    id: 'aksai_chin',
    label: 'Aksai Chin',
    geometry: AKSAI_CHIN_GEOMETRY,
    scale: 1.055,
    offset: [-0.16, -0.07],
    coverScale: 1.18,
    coverOffset: [-0.02, -0.02],
  },
  {
    id: 'south_tibet',
    label: 'South Tibet / Arunachal',
    geometry: ARUNACHAL_PRADESH_GEOMETRY,
    scale: 1.08,
    offset: [0.32, 0.14],
  },
];

const CRIMEA_DISPUTE_AREA = {
  id: 'crimea',
  label: 'Crimea',
  geometry: CRIMEA_GEOMETRY,
  scale: 1.04,
  coverScale: 1.28,
  coverOffset: [0, -0.08],
};

const PAKISTANI_KASHMIR_DISPUTE_AREA = {
  id: 'pakistani_kashmir',
  label: 'Pakistan-administered Kashmir',
  geometry: PAKISTANI_KASHMIR_GEOMETRY,
  scale: 1.12,
  offset: [0.8, -0.7],
  coverScale: 1.38,
  coverOffset: [0.08, -0.08],
};

const PAKISTANI_KASHMIR_INDIA_FILL_AREA = {
  id: 'pakistani_kashmir_india_fill',
  label: 'Pakistan-administered Kashmir fill',
  shape: 'rect',
  rectBounds: [[74.72, 31.68], [75.92, 33.2]],
};

const disputedAreas = areas => areas.map(area => ({ ...area, fill: 'disputed' }));
const claimedAreas = (areas, countryId, cutFromByArea = {}) => areas.map(area => ({
  ...area,
  fill: 'country',
  countryId,
  cutFrom: cutFromByArea[area.id] || [],
}));

export const DISPUTED_AREA_OVERLAYS_BY_REGION = {
  INTL: disputedAreas(HIMALAYA_DISPUTE_AREAS),
  CN: claimedAreas(HIMALAYA_DISPUTE_AREAS, 'china', {
  }),
  IN: claimedAreas([...HIMALAYA_DISPUTE_AREAS, PAKISTANI_KASHMIR_DISPUTE_AREA, PAKISTANI_KASHMIR_INDIA_FILL_AREA], 'india'),
  RU: claimedAreas([CRIMEA_DISPUTE_AREA], 'russia', {
    crimea: ['ukraine'],
  }),
  JP_KR: disputedAreas(HIMALAYA_DISPUTE_AREAS),
  AR: disputedAreas(HIMALAYA_DISPUTE_AREAS),
};

const COUNTRY_EXCLUDES_BY_REGION = {
  CN: new Set(['kosovo', 'taiwan']),
  RU: new Set(['kosovo']),
  JP_KR: new Set(['taiwan']),
};

const COUNTRY_OVERRIDES_BY_REGION = {
  AR: {
    israel: {
      name: 'Palestine',
      flag: '🇵🇸',
      alpha2: 'PS',
      capital: 'Jerusalem',
      largest_city: 'Gaza City',
    },
  },
};

const COUNTRY_COLOR_OVERRIDES_BY_REGION = {
  AR: {
    israel: '#009736',
  },
};

export function normalizeMapRegion(region) {
  return MAP_REGION_OPTIONS.some(option => option.code === region) ? region : 'INTL';
}

export function getGeoJsonIdMap(region) {
  const normalized = normalizeMapRegion(region);
  return {
    ...GEOJSON_ID_MAP_BASE,
    ...(GEOJSON_ID_MAP_BY_REGION[normalized] || {}),
  };
}

export function isCountryAvailableInMap(countryId, region) {
  const normalized = normalizeMapRegion(region);
  return !(COUNTRY_EXCLUDES_BY_REGION[normalized]?.has(countryId));
}

export function getRegionalCountry(country, region) {
  if (!country) return country;
  const normalized = normalizeMapRegion(region);
  const override = COUNTRY_OVERRIDES_BY_REGION[normalized]?.[country.id];
  return override ? { ...country, ...override } : country;
}

export function getRegionalCountries(countries, region, options = {}) {
  const includeSpecial = options.includeSpecial === true;
  return countries
    .filter(country => includeSpecial || country.id !== 'antarctica')
    .filter(country => isCountryAvailableInMap(country.id, region))
    .map(country => getRegionalCountry(country, region));
}

export function getRegionalCountryColor(countryId, region, fallbackColor) {
  const normalized = normalizeMapRegion(region);
  return COUNTRY_COLOR_OVERRIDES_BY_REGION[normalized]?.[countryId] || fallbackColor;
}
