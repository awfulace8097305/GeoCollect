import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import countriesData from '../data/countries.json';
import { EASY_COUNTRIES, NORMAL_COUNTRIES } from '../data/quiz-pools.js';
import { EXCHANGE_RECIPES, EXCHANGE_EXCLUSIVE_IDS } from '../data/exchange-recipes.js';
import { GEOPASS_REWARDS, getCurrentSeasonKey, getSeasonSpecialPick } from '../data/geopass-rewards.js';
import { saveUserData } from './supabaseSync';
import { getRegionalCountries, isCountryAvailableInMap } from '../utils/mapRegions.js';

const STARTING_COINS = 0;
const REWARDS_BY_DIFFICULTY = {
  easy:   { coins: 3,  lp: 30,  credits: 15 },
  normal: { coins: 5,  lp: 60,  credits: 30 },
  hard:   { coins: 10, lp: 100, credits: 50 },
};
const PACK_COST = 1000;
const PACK_GEOPOINT_COST = 200;
const WILDCARD_PACK_GEOPOINT_COST = 150;
const MEGA_BUNDLE_GEOPOINT_COST = 2000;
const COUNTRY_MASTERY_COSTS = {
    2: 200,
    3: 400,
    4: 800,
    5: 1600,
};
const TOKEN_REDEEM_COST = 100;
const SELL_TOKEN_REWARD = 5;
const WILDCARD_TYPES = ['fiftyFifty', 'regionReveal', 'timeFreeze', 'skip'];
const ADMIN_EMAILS = new Set(['aaroncheng1125@gmail.com', 'timilyapp2026@gmail.com']);
const INVENTORY_ID_ALIASES = {
    'sao_tomé_and_principe': 'sao_tome_and_principe',
};
const COMPLETION_BONUS_COUNTRY_ID = 'antarctica';
const SPECIAL_COUNTRY_IDS = new Set([COMPLETION_BONUS_COUNTRY_ID]);
const VALID_COUNTRY_IDS = new Set(countriesData.countries.map(country => country.id));
const STANDARD_COUNTRY_IDS = new Set(countriesData.countries
    .filter(country => !SPECIAL_COUNTRY_IDS.has(country.id))
    .map(country => country.id));

function getMonthlyLimitKey(date = new Date()) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

// --- Pack algorithm defaults ---
const DEFAULT_PACK_ALGO = {
  totalPaidPacks: 0,      // lifetime paid packs opened
  packsSinceCountry: 0,   // packs since last country drop
  lastPlayedAt: null,      // timestamp of last pack open
  firstPackUsed: false,    // has opened their first paid pack?
  dailyFreeUsedAt: null,   // date string of last free pack claim
};

function getInitialGameState() {
    return {
        coins: 0,
        inventory: {},
        collectedAt: {},
        colorMap: {},
        countryMastery: {},
        level: 0,
        levelPoints: 0,
        levelUpPoints: 0,
        geopassCredits: 0,
        geoPoints: 0,
        hasPurchasedGeoPoints: false,
        pendingFirstGeoPointPack: false,
        randomWildcardPacksOpened: 0,
        selectableWildcardPacksOpened: 0,
        selectableWildcardPackUnlocked: false,
        freeCountryPickAvailable: false,
        freeCountryPickClaimed: false,
        megaBundleLastOpenedMonth: null,
        geopassTier: 0,
        geopassPlusActive: false,
        geopassClaimed: { free: [], plus: [] },
        geopassSeasonKey: getCurrentSeasonKey(),
        exchangeTokens: 0,
        wildcards: { fiftyFifty: 0, regionReveal: 0, timeFreeze: 0, skip: 0 },
        quizCategory: 'general',
        quizDifficulty: 'normal',
        pendingLevelRewards: [],
        currentView: 'dashboard',
        selectedCountry: null,
        quizState: null,
        packAlgo: { ...DEFAULT_PACK_ALGO },
        mapRegion: null,
        mapRegionOverride: null,
        adminMapPreviewFull: false,
        allCountriesBonusClaimed: false,
    };
}

function lpRequiredForLevel(level) {
  return 300 + level * 100;
}

function canonicalizeInventoryId(countryId) {
    return INVENTORY_ID_ALIASES[countryId] || countryId;
}

function normalizeInventory(inventory = {}) {
    const normalized = {};
    for (const [rawId, rawQty] of Object.entries(inventory || {})) {
        const id = canonicalizeInventoryId(rawId);
        const qty = Number(rawQty) || 0;
        if (!VALID_COUNTRY_IDS.has(id) || qty <= 0) continue;
        normalized[id] = Math.max(normalized[id] || 0, qty);
    }
    return normalized;
}

function isStandardCountryId(countryId) {
    return STANDARD_COUNTRY_IDS.has(countryId);
}

function getPackCountryPool(region) {
    return getRegionalCountries(countriesData.countries, region)
        .filter(c => !EXCHANGE_EXCLUSIVE_IDS.includes(c.id) && !SPECIAL_COUNTRY_IDS.has(c.id));
}

function getUnownedCountryPool(inventory, region) {
    return getPackCountryPool(region).filter(country => (inventory[country.id] || 0) <= 0);
}

function pickRandomCountryFromPool(pool) {
    if (!pool.length) return null;
    return pool[Math.floor(Math.random() * pool.length)];
}

function buildCountryResult(country, inventory, extras = {}) {
    return {
        type: 'country',
        countryId: country.id,
        name: country.name,
        flag: country.flag,
        isDuplicate: (inventory[country.id] || 0) > 0,
        ...extras,
    };
}

function getCountryMasteryLevel(countryMastery, countryId, inventory = {}) {
    if ((inventory[countryId] || 0) <= 0) return 0;
    const rawLevel = Number(countryMastery?.[countryId]) || 1;
    return Math.min(5, Math.max(1, rawLevel));
}

function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Per-country colors drawn from national flag palettes
const FLAG_COLORS = {
    // Southern Africa
    lesotho: ['#00209F', '#009543', '#FFFFFF'],
    eswatini: ['#3E5EB9', '#FFD900', '#B10C0C'],
    namibia: ['#003580', '#009543', '#D21034'],
    botswana: ['#75AADB', '#000000', '#FFFFFF'],
    zimbabwe: ['#319208', '#FFD200', '#DE2010'],
    mozambique: ['#009A44', '#FCE100', '#D21034'],
    south_africa: ['#007A4D', '#FFB612', '#DE3831', '#002395', '#000000'],
    malawi: ['#CE1126', '#339E35', '#000000'],
    madagascar: ['#FC3D32', '#007E3A', '#FFFFFF'],
    mauritius: ['#EA2839', '#1A206D', '#FFD500', '#00A551'],
    // East Africa
    zambia: ['#198A00', '#DE2010', '#EF7D00', '#000000'],
    kenya: ['#006600', '#BB0000', '#000000'],
    tanzania: ['#1EB53A', '#00A3DD', '#FCD116', '#000000'],
    rwanda: ['#00A1DE', '#FAD201', '#20603D'],
    burundi: ['#CE1126', '#1EB53A', '#FFFFFF'],
    uganda: ['#FCDC04', '#D90000', '#000000'],
    ethiopia: ['#009A44', '#FCDD09', '#DA121A', '#0F47AF'],
    somalia: ['#4189DD', '#FFFFFF'],
    eritrea: ['#4189DD', '#12AD2B', '#FFC61E', '#EA0437'],
    djibouti: ['#6AB2E7', '#12AD2B', '#D7141A'],
    comoros: ['#3D8E33', '#FFC61E', '#CE1126', '#3A75C4'],
    seychelles: ['#003F87', '#FCD856', '#D62828', '#FFFFFF', '#007A3D'],
    // Central Africa
    angola: ['#CC092F', '#000000', '#FFCB00'],
    dr_congo: ['#007FFF', '#F7D618', '#CE1021'],
    south_sudan: ['#078930', '#0F47AF', '#DA121A', '#FFFFFF'],
    congo: ['#009543', '#FBDE4A', '#DC241F'],
    gabon: ['#009E60', '#FCD116', '#3A75C4'],
    sao_tome_and_principe: ['#12AD2B', '#FFD700', '#D21034'],
    equatorial_guinea: ['#0073CE', '#3E9A00', '#E32118', '#FFFFFF'],
    central_african_republic: ['#FFCE00', '#003082', '#289611', '#FFFFFF', '#D21034'],
    cameroon: ['#007A5E', '#CE1126', '#FCD116'],
    chad: ['#002664', '#FECB00', '#C60C30'],
    // West Africa
    nigeria: ['#008751', '#FFFFFF'],
    benin: ['#008751', '#FCD116', '#E8112D'],
    togo: ['#006A4E', '#FFCE00', '#D21034', '#FFFFFF'],
    ghana: ['#006B3F', '#FCD116', '#CE1126'],
    burkina_faso: ['#009E49', '#EF2B2D', '#FCD116'],
    ivory_coast: ['#F77F00', '#FFFFFF', '#009E60'],
    liberia: ['#002868', '#FFFFFF', '#BF0A30'],
    sierra_leone: ['#1EB53A', '#FFFFFF', '#0072C6'],
    guinea: ['#CE1126', '#FCD116', '#009460'],
    guinea_bissau: ['#CE1126', '#FCD116', '#009E49'],
    gambia: ['#CE1126', '#0C1C8C', '#3A7D44'],
    senegal: ['#00853F', '#FDEF42', '#E31B23'],
    cape_verde: ['#003893', '#CF2027', '#F7D116'],
    // Northern Africa
    morocco: ['#C1272D', '#006233'],
    mauritania: ['#006233', '#FFD700', '#CE1126'],
    mali: ['#14B53A', '#FCD116', '#CE1126'],
    algeria: ['#006233', '#FFFFFF', '#D21034'],
    niger: ['#0DB02B', '#F77F00', '#FFFFFF'],
    libya: ['#239E46', '#E70013', '#000000', '#FFFFFF'],
    tunisia: ['#E70013', '#FFFFFF'],
    egypt: ['#CE1126', '#FFFFFF', '#000000', '#C09300'],
    sudan: ['#007229', '#D21034', '#FFFFFF', '#000000'],
    // Western Europe
    portugal: ['#006600', '#FF0000', '#FFE600'],
    spain: ['#AA151B', '#F1BF00'],
    france: ['#002395', '#FFFFFF', '#ED2939'],
    andorra: ['#0032A0', '#FEDF00', '#D1001C'],
    monaco: ['#CE1126', '#FFFFFF'],
    ireland: ['#169B62', '#FF883E', '#FFFFFF'],
    united_kingdom: ['#012169', '#C8102E', '#FFFFFF'],
    netherlands: ['#AE1C28', '#FFFFFF', '#21468B'],
    belgium: ['#FFD100', '#FF0F21', '#000000'],
    luxembourg: ['#00A1DE', '#ED2939', '#FFFFFF'],
    // Northern Europe
    iceland: ['#003897', '#D72828', '#FFFFFF'],
    norway: ['#BA0C2F', '#00205B', '#FFFFFF'],
    sweden: ['#006AA7', '#FECC02'],
    finland: ['#003580', '#FFFFFF'],
    denmark: ['#C8102E', '#FFFFFF'],
    estonia: ['#0072CE', '#000000', '#FFFFFF'],
    latvia: ['#9E3039', '#FFFFFF'],
    lithuania: ['#FDB913', '#006A44', '#C1272D'],
    // Central Europe
    germany: ['#DD0000', '#FFCC00', '#000000'],
    switzerland: ['#FF0000', '#FFFFFF'],
    austria: ['#ED2939', '#FFFFFF'],
    liechtenstein: ['#002B7F', '#CE1126', '#FFD700'],
    czech_republic: ['#D7141A', '#11457E', '#FFFFFF'],
    slovakia: ['#0B4EA2', '#EE1C25', '#FFFFFF'],
    poland: ['#DC143C', '#FFFFFF'],
    hungary: ['#CE2939', '#FFFFFF', '#477050'],
    // Southern Europe
    italy: ['#008C45', '#FFFFFF', '#CD212A'],
    san_marino: ['#5EB6E4', '#FFFFFF'],
    vatican_city: ['#FFE000', '#FFFFFF'],
    slovenia: ['#003DA5', '#ED1C24', '#FFFFFF'],
    croatia: ['#FF0000', '#FFFFFF', '#171796'],
    bosnia_and_herzegovina: ['#002395', '#FECB00', '#FFFFFF'],
    montenegro: ['#D4AF37', '#C40308'],
    albania: ['#E41E20', '#000000'],
    north_macedonia: ['#D20000', '#FFE600'],
    greece: ['#004C98', '#FFFFFF'],
    malta: ['#CF142B', '#FFFFFF'],
    // Eastern Europe
    romania: ['#002B7F', '#FCD116', '#CE1126'],
    bulgaria: ['#00966E', '#D62612', '#FFFFFF'],
    serbia: ['#C6363C', '#0C4076', '#FFFFFF'],
    kosovo: ['#244AA5', '#D0A650', '#FFFFFF'],
    moldova: ['#003DA5', '#FFD200', '#CC092F'],
    ukraine: ['#005BBB', '#FFD500'],
    belarus: ['#D22730', '#009739', '#FFFFFF'],
    cyprus: ['#D47600', '#4E5B31', '#FFFFFF'],
    // Middle East
    turkey: ['#E30A17', '#FFFFFF'],
    lebanon: ['#ED1C24', '#00A651', '#FFFFFF'],
    syria: ['#CE1126', '#000000', '#007A3D', '#FFFFFF'],
    israel: ['#0038B8', '#FFFFFF'],
    jordan: ['#007A33', '#CE1126', '#000000', '#FFFFFF'],
    iraq: ['#CE1126', '#FFFFFF', '#007A33', '#000000'],
    kuwait: ['#007A33', '#FFFFFF', '#CE1126', '#000000'],
    saudi_arabia: ['#006C35', '#FFFFFF'],
    bahrain: ['#CE1126', '#FFFFFF'],
    qatar: ['#8A1538', '#FFFFFF'],
    united_arab_emirates: ['#00732F', '#FFFFFF', '#000000', '#FF0000'],
    oman: ['#DB161B', '#FFFFFF', '#008000'],
    yemen: ['#CE1126', '#FFFFFF', '#000000'],
    iran: ['#239F40', '#FFFFFF', '#DA0000'],
    // Central Asia / Caucasus
    georgia: ['#FF0000', '#FFFFFF'],
    armenia: ['#D90012', '#0033A0', '#F2A800'],
    azerbaijan: ['#0092BC', '#E4002B', '#00B140'],
    kazakhstan: ['#00AFCA', '#FFD700'],
    turkmenistan: ['#28AE66', '#FFFFFF', '#CC0033'],
    uzbekistan: ['#1EB53A', '#0099B5', '#CE1126', '#FFFFFF'],
    tajikistan: ['#CC0000', '#FFFFFF', '#006600'],
    kyrgyzstan: ['#E8112D', '#FFD700'],
    // South Asia
    afghanistan: ['#007A36', '#CE1126', '#000000'],
    pakistan: ['#01411C', '#FFFFFF'],
    india: ['#FF9933', '#FFFFFF', '#138808', '#000080'],
    nepal: ['#DC143C', '#003893'],
    bhutan: ['#FFD520', '#FF4E12'],
    bangladesh: ['#006A4E', '#F42A41'],
    sri_lanka: ['#8D153A', '#FFB700', '#005641'],
    maldives: ['#D21034', '#007E3A', '#FFFFFF'],
    // Southeast Asia
    myanmar: ['#FECB00', '#34B233', '#EA2839'],
    thailand: ['#A51931', '#F4F5F8', '#2D2A4A'],
    laos: ['#CE1126', '#002868', '#FFFFFF'],
    vietnam: ['#DA251D', '#FFCD00'],
    cambodia: ['#032EA1', '#E00025', '#FFFFFF'],
    malaysia: ['#003DA5', '#CC0001', '#FFD000', '#FFFFFF'],
    singapore: ['#ED2939', '#FFFFFF'],
    brunei: ['#F7E017', '#FFFFFF', '#000000', '#CF1124'],
    indonesia: ['#FF0000', '#FFFFFF'],
    philippines: ['#0038A8', '#CE1126', '#FCD116', '#FFFFFF'],
    timor_leste: ['#DC241F', '#FFC726', '#000000'],
    // East Asia
    china: ['#DE2910', '#FFDE00'],
    taiwan: ['#FE0000', '#000095', '#FFFFFF'],
    mongolia: ['#C4272F', '#015197', '#F9CF02'],
    north_korea: ['#ED1C27', '#024FA2', '#FFFFFF'],
    south_korea: ['#CD2E3A', '#0047A0', '#FFFFFF', '#000000'],
    japan: ['#BC002D', '#FFFFFF'],
    // Russia
    russia: ['#0039A6', '#D52B1E', '#FFFFFF'],
    // North & Central America
    canada: ['#FF0000', '#FFFFFF'],
    united_states: ['#3C3B6E', '#B22234', '#FFFFFF'],
    mexico: ['#006847', '#FFFFFF', '#CE1126'],
    guatemala: ['#4997D0', '#FFFFFF'],
    belize: ['#003F87', '#CE1126', '#FFFFFF'],
    honduras: ['#0073CF', '#FFFFFF'],
    el_salvador: ['#0F47AF', '#FFFFFF'],
    nicaragua: ['#000099', '#FFFFFF'],
    costa_rica: ['#002B7F', '#CE1126', '#FFFFFF'],
    panama: ['#DA121A', '#003DA5', '#FFFFFF'],
    // Caribbean
    cuba: ['#002A8F', '#CB1515', '#FFFFFF'],
    haiti: ['#00209F', '#D21034'],
    dominican_republic: ['#002D62', '#CE1126', '#FFFFFF'],
    jamaica: ['#009B3A', '#FED100', '#000000'],
    trinidad_and_tobago: ['#CE1126', '#FFFFFF', '#000000'],
    barbados: ['#00267F', '#FFC726'],
    saint_lucia: ['#65CFFF', '#FCD116', '#000000', '#FFFFFF'],
    saint_vincent_and_the_grenadines: ['#0072C6', '#FFD100', '#009E49'],
    grenada: ['#CE1126', '#007A5E', '#FCD116'],
    antigua_and_barbuda: ['#CE1126', '#0072C6', '#FCD116', '#FFFFFF', '#000000'],
    saint_kitts_and_nevis: ['#009E49', '#CE1126', '#FCD116', '#000000'],
    dominica: ['#006B3F', '#FCD116', '#000000', '#D41C30', '#FFFFFF'],
    bahamas: ['#00ABC9', '#FFD700', '#000000'],
    // South America
    colombia: ['#FCD116', '#003893', '#CE1126'],
    venezuela: ['#FCE300', '#003DA5', '#CF142B'],
    guyana: ['#009E49', '#FFD100', '#CE1126', '#FFFFFF', '#000000'],
    suriname: ['#377E3F', '#B40A2D', '#FFFFFF', '#FFD700'],
    brazil: ['#009C3B', '#FFDF00', '#002776'],
    ecuador: ['#FFD100', '#003DA5', '#CE1126'],
    peru: ['#D91023', '#FFFFFF'],
    bolivia: ['#D52B1E', '#F9E300', '#007934'],
    chile: ['#D52B1E', '#FFFFFF', '#0039A6'],
    paraguay: ['#D52B1E', '#FFFFFF', '#0038A8'],
    argentina: ['#74ACDF', '#FFFFFF', '#F6B40E'],
    uruguay: ['#001489', '#FFFFFF', '#F9A825'],
    // Oceania
    australia: ['#00008B', '#FFFFFF', '#FF0000'],
    papua_new_guinea: ['#CE1126', '#000000', '#FFD100'],
    solomon_islands: ['#0051A5', '#009E49', '#FCD116'],
    vanuatu: ['#009543', '#D21034', '#FDCE12', '#000000'],
    fiji: ['#002868', '#69B3E7', '#FFFFFF'],
    new_zealand: ['#00247D', '#CC142B', '#FFFFFF'],
    samoa: ['#CE1126', '#002B7F', '#FFFFFF'],
    tonga: ['#C10000', '#FFFFFF'],
    kiribati: ['#CE1126', '#003F87', '#FFD100', '#FFFFFF'],
    marshall_islands: ['#003893', '#FF7D00', '#FFFFFF'],
    palau: ['#4AADD6', '#FFDE00'],
    nauru: ['#002B7F', '#FFC61E'],
    tuvalu: ['#009FCA', '#FFD100', '#CE1126'],
    micronesia: ['#75B2DD', '#FFFFFF'],
};

// Fallback palette for countries without flag data
const FALLBACK_PALETTE = [
    '#E57373', '#BA68C8', '#4FC3F7', '#81C784', '#FFB74D',
    '#F06292', '#4DB6AC', '#FFD54F', '#9575CD', '#AED581',
    '#FF8A65', '#64B5F6', '#4DD0E1', '#DCE775', '#A1887F',
    '#7986CB', '#CE93D8', '#80CBC4', '#FFAB91', '#FFF176',
];

// Visual proximity pairs — not land borders, but close enough on the map to need distinct colors
const VISUAL_NEIGHBORS = {
    madagascar: ['mozambique', 'mauritius', 'comoros'],
    mauritius: ['madagascar'],
    comoros: ['madagascar', 'mozambique'],
    sri_lanka: ['india'],
    singapore: ['malaysia', 'indonesia'],
    bahrain: ['qatar', 'saudi_arabia'],
    malta: ['italy', 'tunisia'],
    cyprus: ['turkey'],
    jamaica: ['cuba', 'haiti'],
    trinidad_and_tobago: ['venezuela', 'grenada', 'barbados'],
    barbados: ['saint_lucia', 'saint_vincent_and_the_grenadines', 'trinidad_and_tobago'],
    saint_lucia: ['barbados', 'saint_vincent_and_the_grenadines', 'dominica'],
    saint_vincent_and_the_grenadines: ['saint_lucia', 'grenada', 'barbados'],
    grenada: ['saint_vincent_and_the_grenadines', 'trinidad_and_tobago'],
    antigua_and_barbuda: ['saint_kitts_and_nevis', 'dominica'],
    saint_kitts_and_nevis: ['antigua_and_barbuda'],
    dominica: ['saint_lucia', 'antigua_and_barbuda'],
    cuba: ['jamaica', 'bahamas', 'haiti'],
    haiti: ['cuba', 'jamaica', 'dominican_republic'],
    dominican_republic: ['haiti'],
    bahamas: ['cuba', 'united_states'],
    japan: ['south_korea', 'north_korea'],
    taiwan: ['china', 'philippines'],
    philippines: ['taiwan', 'indonesia'],
    new_zealand: ['australia'],
    fiji: ['tonga', 'vanuatu'],
    samoa: ['tonga'],
    tonga: ['fiji', 'samoa'],
    iceland: ['united_kingdom', 'norway'],
    cape_verde: ['senegal'],
    seychelles: ['madagascar'],
    maldives: ['sri_lanka', 'india'],
};

// Adjacency map for graph coloring (major land neighbors)
const ADJACENCY = {
    lesotho: ['south_africa'],
    eswatini: ['south_africa', 'mozambique'],
    namibia: ['south_africa', 'botswana', 'angola', 'zambia'],
    botswana: ['south_africa', 'namibia', 'zimbabwe', 'zambia'],
    zimbabwe: ['south_africa', 'botswana', 'mozambique', 'zambia'],
    mozambique: ['south_africa', 'eswatini', 'zimbabwe', 'zambia', 'malawi', 'tanzania'],
    south_africa: ['lesotho', 'eswatini', 'namibia', 'botswana', 'zimbabwe', 'mozambique'],
    malawi: ['mozambique', 'zambia', 'tanzania'],
    zambia: ['namibia', 'botswana', 'zimbabwe', 'mozambique', 'malawi', 'tanzania', 'dr_congo', 'angola'],
    kenya: ['tanzania', 'uganda', 'south_sudan', 'ethiopia', 'somalia'],
    tanzania: ['mozambique', 'malawi', 'zambia', 'dr_congo', 'burundi', 'rwanda', 'uganda', 'kenya'],
    rwanda: ['tanzania', 'burundi', 'dr_congo', 'uganda'],
    burundi: ['tanzania', 'rwanda', 'dr_congo'],
    uganda: ['tanzania', 'rwanda', 'dr_congo', 'south_sudan', 'kenya'],
    ethiopia: ['eritrea', 'djibouti', 'somalia', 'south_sudan', 'sudan', 'kenya'],
    somalia: ['ethiopia', 'djibouti', 'kenya'],
    eritrea: ['ethiopia', 'djibouti', 'sudan'],
    djibouti: ['ethiopia', 'eritrea', 'somalia'],
    angola: ['namibia', 'zambia', 'dr_congo', 'congo'],
    dr_congo: ['zambia', 'tanzania', 'burundi', 'rwanda', 'uganda', 'south_sudan', 'central_african_republic', 'congo', 'angola'],
    south_sudan: ['dr_congo', 'uganda', 'ethiopia', 'central_african_republic', 'sudan', 'kenya'],
    congo: ['dr_congo', 'angola', 'gabon', 'cameroon', 'central_african_republic'],
    gabon: ['congo', 'cameroon', 'equatorial_guinea'],
    equatorial_guinea: ['gabon', 'cameroon'],
    central_african_republic: ['dr_congo', 'south_sudan', 'congo', 'cameroon', 'chad', 'sudan'],
    cameroon: ['congo', 'gabon', 'equatorial_guinea', 'central_african_republic', 'nigeria', 'chad'],
    chad: ['cameroon', 'central_african_republic', 'sudan', 'libya', 'niger', 'nigeria'],
    nigeria: ['cameroon', 'benin', 'niger', 'chad'],
    benin: ['nigeria', 'togo', 'burkina_faso', 'niger'],
    togo: ['benin', 'ghana', 'burkina_faso'],
    ghana: ['togo', 'burkina_faso', 'ivory_coast'],
    burkina_faso: ['ghana', 'togo', 'benin', 'niger', 'mali', 'ivory_coast'],
    ivory_coast: ['ghana', 'burkina_faso', 'mali', 'guinea', 'liberia'],
    liberia: ['ivory_coast', 'guinea', 'sierra_leone'],
    sierra_leone: ['liberia', 'guinea'],
    guinea: ['ivory_coast', 'liberia', 'sierra_leone', 'guinea_bissau', 'senegal', 'mali'],
    guinea_bissau: ['guinea', 'senegal'],
    gambia: ['senegal'],
    senegal: ['guinea_bissau', 'guinea', 'gambia', 'mali', 'mauritania'],
    morocco: ['algeria', 'mauritania'],
    mauritania: ['morocco', 'algeria', 'mali', 'senegal'],
    mali: ['mauritania', 'algeria', 'niger', 'burkina_faso', 'ivory_coast', 'guinea', 'senegal'],
    algeria: ['morocco', 'mauritania', 'mali', 'niger', 'libya', 'tunisia'],
    niger: ['algeria', 'libya', 'nigeria', 'benin', 'burkina_faso', 'mali', 'chad'],
    libya: ['algeria', 'niger', 'tunisia', 'egypt', 'chad', 'sudan'],
    tunisia: ['algeria', 'libya'],
    egypt: ['libya', 'israel', 'sudan'],
    sudan: ['egypt', 'libya', 'chad', 'central_african_republic', 'south_sudan', 'ethiopia', 'eritrea'],
    portugal: ['spain'],
    spain: ['portugal', 'france', 'andorra'],
    france: ['spain', 'andorra', 'monaco', 'belgium', 'luxembourg', 'germany', 'switzerland', 'italy'],
    andorra: ['spain', 'france'],
    ireland: ['united_kingdom'],
    united_kingdom: ['ireland'],
    netherlands: ['belgium', 'germany'],
    belgium: ['netherlands', 'france', 'luxembourg', 'germany'],
    luxembourg: ['france', 'belgium', 'germany'],
    norway: ['sweden', 'finland', 'russia'],
    sweden: ['norway', 'finland'],
    finland: ['sweden', 'norway', 'russia'],
    denmark: ['germany'],
    estonia: ['latvia', 'russia'],
    latvia: ['estonia', 'lithuania', 'russia', 'belarus'],
    lithuania: ['latvia', 'poland', 'belarus', 'russia'],
    germany: ['france', 'netherlands', 'belgium', 'luxembourg', 'denmark', 'poland', 'czech_republic', 'austria', 'switzerland'],
    switzerland: ['france', 'germany', 'austria', 'italy', 'liechtenstein'],
    austria: ['germany', 'czech_republic', 'slovakia', 'hungary', 'switzerland', 'liechtenstein', 'italy', 'slovenia'],
    liechtenstein: ['switzerland', 'austria'],
    czech_republic: ['germany', 'poland', 'slovakia', 'austria'],
    slovakia: ['czech_republic', 'poland', 'ukraine', 'hungary', 'austria'],
    poland: ['germany', 'czech_republic', 'slovakia', 'ukraine', 'belarus', 'lithuania', 'russia'],
    hungary: ['austria', 'slovakia', 'ukraine', 'romania', 'serbia', 'croatia', 'slovenia'],
    italy: ['france', 'switzerland', 'austria', 'slovenia', 'san_marino', 'vatican_city'],
    san_marino: ['italy'],
    vatican_city: ['italy'],
    slovenia: ['italy', 'austria', 'hungary', 'croatia'],
    croatia: ['slovenia', 'hungary', 'serbia', 'bosnia_and_herzegovina', 'montenegro'],
    bosnia_and_herzegovina: ['croatia', 'serbia', 'montenegro'],
    montenegro: ['croatia', 'bosnia_and_herzegovina', 'serbia', 'albania'],
    albania: ['montenegro', 'serbia', 'north_macedonia', 'greece'],
    north_macedonia: ['albania', 'serbia', 'bulgaria', 'greece'],
    greece: ['albania', 'north_macedonia', 'bulgaria', 'turkey'],
    romania: ['hungary', 'ukraine', 'moldova', 'bulgaria', 'serbia'],
    bulgaria: ['romania', 'serbia', 'north_macedonia', 'greece', 'turkey'],
    serbia: ['hungary', 'romania', 'bulgaria', 'north_macedonia', 'kosovo', 'albania', 'montenegro', 'bosnia_and_herzegovina', 'croatia'],
    kosovo: ['serbia', 'north_macedonia', 'albania', 'montenegro'],
    moldova: ['romania', 'ukraine'],
    ukraine: ['poland', 'slovakia', 'hungary', 'romania', 'moldova', 'belarus', 'russia'],
    belarus: ['poland', 'lithuania', 'latvia', 'ukraine', 'russia'],
    turkey: ['bulgaria', 'greece', 'georgia', 'armenia', 'azerbaijan', 'syria', 'iraq', 'iran'],
    lebanon: ['syria', 'israel'],
    syria: ['turkey', 'iraq', 'jordan', 'israel', 'lebanon'],
    israel: ['egypt', 'jordan', 'syria', 'lebanon'],
    jordan: ['syria', 'iraq', 'saudi_arabia', 'israel'],
    iraq: ['turkey', 'syria', 'jordan', 'saudi_arabia', 'kuwait', 'iran'],
    iran: ['turkey', 'iraq', 'armenia', 'azerbaijan', 'turkmenistan', 'afghanistan', 'pakistan'],
    kuwait: ['iraq', 'saudi_arabia'],
    saudi_arabia: ['jordan', 'iraq', 'kuwait', 'qatar', 'united_arab_emirates', 'oman', 'yemen'],
    qatar: ['saudi_arabia'],
    united_arab_emirates: ['saudi_arabia', 'oman'],
    oman: ['saudi_arabia', 'united_arab_emirates', 'yemen'],
    yemen: ['saudi_arabia', 'oman'],
    georgia: ['turkey', 'armenia', 'azerbaijan', 'russia'],
    armenia: ['turkey', 'georgia', 'azerbaijan', 'iran'],
    azerbaijan: ['turkey', 'georgia', 'armenia', 'russia', 'iran'],
    kazakhstan: ['russia', 'turkmenistan', 'uzbekistan', 'kyrgyzstan', 'china'],
    turkmenistan: ['kazakhstan', 'uzbekistan', 'afghanistan', 'iran'],
    uzbekistan: ['kazakhstan', 'turkmenistan', 'tajikistan', 'kyrgyzstan', 'afghanistan'],
    tajikistan: ['uzbekistan', 'kyrgyzstan', 'china', 'afghanistan'],
    kyrgyzstan: ['kazakhstan', 'uzbekistan', 'tajikistan', 'china'],
    afghanistan: ['turkmenistan', 'uzbekistan', 'tajikistan', 'china', 'pakistan', 'iran'],
    pakistan: ['afghanistan', 'china', 'india', 'iran'],
    india: ['pakistan', 'china', 'nepal', 'bhutan', 'bangladesh', 'myanmar'],
    nepal: ['india', 'china'],
    bhutan: ['india', 'china'],
    bangladesh: ['india', 'myanmar'],
    myanmar: ['india', 'bangladesh', 'china', 'laos', 'thailand'],
    thailand: ['myanmar', 'laos', 'cambodia', 'malaysia'],
    laos: ['myanmar', 'china', 'vietnam', 'cambodia', 'thailand'],
    vietnam: ['china', 'laos', 'cambodia'],
    cambodia: ['laos', 'vietnam', 'thailand'],
    malaysia: ['thailand', 'indonesia', 'brunei'],
    brunei: ['malaysia'],
    indonesia: ['malaysia', 'papua_new_guinea', 'timor_leste'],
    timor_leste: ['indonesia'],
    china: ['russia', 'mongolia', 'north_korea', 'taiwan', 'kazakhstan', 'kyrgyzstan', 'tajikistan', 'afghanistan', 'pakistan', 'india', 'nepal', 'bhutan', 'myanmar', 'laos', 'vietnam'],
    taiwan: ['china', 'japan', 'philippines'],
    mongolia: ['russia', 'china'],
    north_korea: ['china', 'south_korea', 'russia'],
    south_korea: ['north_korea'],
    russia: ['norway', 'finland', 'estonia', 'latvia', 'lithuania', 'poland', 'belarus', 'ukraine', 'georgia', 'azerbaijan', 'kazakhstan', 'china', 'mongolia', 'north_korea'],
    canada: ['united_states'],
    united_states: ['canada', 'mexico'],
    mexico: ['united_states', 'guatemala', 'belize'],
    guatemala: ['mexico', 'belize', 'honduras', 'el_salvador'],
    belize: ['mexico', 'guatemala'],
    honduras: ['guatemala', 'el_salvador', 'nicaragua'],
    el_salvador: ['guatemala', 'honduras'],
    nicaragua: ['honduras', 'costa_rica'],
    costa_rica: ['nicaragua', 'panama'],
    panama: ['costa_rica', 'colombia'],
    colombia: ['panama', 'venezuela', 'brazil', 'ecuador', 'peru'],
    venezuela: ['colombia', 'brazil', 'guyana'],
    guyana: ['venezuela', 'brazil', 'suriname'],
    suriname: ['guyana', 'brazil'],
    brazil: ['colombia', 'venezuela', 'guyana', 'suriname', 'peru', 'bolivia', 'paraguay', 'argentina', 'uruguay'],
    ecuador: ['colombia', 'peru'],
    peru: ['colombia', 'ecuador', 'brazil', 'bolivia', 'chile'],
    bolivia: ['brazil', 'peru', 'chile', 'argentina', 'paraguay'],
    chile: ['peru', 'bolivia', 'argentina'],
    paraguay: ['brazil', 'bolivia', 'argentina'],
    argentina: ['chile', 'bolivia', 'paraguay', 'brazil', 'uruguay'],
    uruguay: ['brazil', 'argentina'],
    papua_new_guinea: ['indonesia'],
};

function isUsableOnDarkMap(hex) {
    const r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    const brightness = (r * 299 + g * 587 + b * 114) / 1000;
    if (brightness > 225) return false; // too bright (white)
    if (brightness > 35) return true;   // clearly visible
    // Very dark colors: allow if saturated (e.g. dark blue #010066, dark green #006600)
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    return max > 60; // has a strong enough color channel to be visible
}

/** Perceptual color distance (weighted Euclidean in RGB). */
function colorDistance(c1, c2) {
    const r1 = parseInt(c1.slice(1, 3), 16), g1 = parseInt(c1.slice(3, 5), 16), b1 = parseInt(c1.slice(5, 7), 16);
    const r2 = parseInt(c2.slice(1, 3), 16), g2 = parseInt(c2.slice(3, 5), 16), b2 = parseInt(c2.slice(5, 7), 16);
    const rmean = (r1 + r2) / 2;
    return Math.sqrt((2 + rmean / 256) * (r1 - r2) ** 2 + 4 * (g1 - g2) ** 2 + (2 + (255 - rmean) / 256) * (b1 - b2) ** 2);
}

// Minimum perceptual distance between adjacent countries
const MIN_COLOR_DIST = 100;

function rgbToHsl(hex) {
    let r = parseInt(hex.slice(1, 3), 16) / 255;
    let g = parseInt(hex.slice(3, 5), 16) / 255;
    let b = parseInt(hex.slice(5, 7), 16) / 255;

    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const l = (max + min) / 2;

    if (max === min) {
        return { h: 0, s: 0, l };
    }

    const d = max - min;
    const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    let h;

    switch (max) {
        case r:
            h = (g - b) / d + (g < b ? 6 : 0);
            break;
        case g:
            h = (b - r) / d + 2;
            break;
        default:
            h = (r - g) / d + 4;
            break;
    }

    return { h: h * 60, s, l };
}

function getColorFamily(hex) {
    const { h, s, l } = rgbToHsl(hex);
    if (s < 0.12) return 'gray';
    if (l < 0.18) return 'blackish';
    if (h < 18 || h >= 342) return 'red';
    if (h < 42) return 'orange';
    if (h < 70) return 'yellow';
    if (h < 170) return 'green';
    if (h < 200) return 'cyan';
    if (h < 265) return 'blue';
    if (h < 320) return 'purple';
    return 'pink';
}

function isExtremeShadeDifference(c1, c2) {
    const hsl1 = rgbToHsl(c1);
    const hsl2 = rgbToHsl(c2);
    return Math.abs(hsl1.l - hsl2.l) > 0.38 || colorDistance(c1, c2) > 220;
}

function colorsConflict(c1, c2) {
    if (colorDistance(c1, c2) < MIN_COLOR_DIST) return true;
    return getColorFamily(c1) === getColorFamily(c2) && !isExtremeShadeDifference(c1, c2);
}

// Diverse fallback palette for conflict resolution
const FALLBACK_COLORS = [
    '#E53935', '#FB8C00', '#F9A825', '#FDD835',
    '#66BB6A', '#2E7D32', '#00897B', '#42A5F5',
    '#1565C0', '#8E24AA', '#AD1457', '#5C6BC0',
    '#00ACC1', '#FF7043', '#8D6E63', '#78909C',
];

const PREFERRED_COLORS = {
    iceland: ['#003897'],
    united_kingdom: ['#C8102E'],
    marshall_islands: ['#FF7D00'],
    afghanistan: ['#8E24AA'],
    bhutan: ['#42A5F5'],
    myanmar: ['#AD1457'],
};

/**
 * Pre-compute colors for ALL countries using graph coloring with perceptual distance.
 * Prefers each country's first (dominant) flag color, falls back to later flag colors
 * or fallback palette when neighbors are too visually similar.
 */
function computeAllColors() {
    const allIds = countriesData.countries.map(c => c.id);
    const colorMap = {};

    function getNeighbors(id) {
        const land = ADJACENCY[id] || [];
        const vis = VISUAL_NEIGHBORS[id] || [];
        return [...new Set([...land, ...vis])];
    }

    /** Check if a candidate color is distinct enough from all assigned neighbors. */
    function isDistinctFromNeighbors(id, candidate) {
        for (const n of getNeighbors(id)) {
            if (colorMap[n] && colorsConflict(candidate, colorMap[n])) {
                return false;
            }
        }
        return true;
    }

    function scoreCandidate(id, candidate) {
        let score = 0;

        for (const n of getNeighbors(id)) {
            if (!colorMap[n]) continue;
            if (colorsConflict(candidate, colorMap[n])) return -10000;

            score += colorDistance(candidate, colorMap[n]);
            if (getColorFamily(candidate) !== getColorFamily(colorMap[n])) {
                score += 30;
            }
        }

        return score;
    }

    /** Find the best color for a country: flag colors first, then fallbacks. */
    function pickBestColor(id) {
        const flagColors = (FLAG_COLORS[id] || []).filter(isUsableOnDarkMap);
        const preferredColors = (PREFERRED_COLORS[id] || []).filter(isUsableOnDarkMap);
        const candidates = [...new Set([...preferredColors, ...flagColors, ...FALLBACK_COLORS])];
        let bestFallback = candidates[0] || '#4FC3F7';
        let bestScore = -Infinity;

        for (const c of candidates) {
            const score = scoreCandidate(id, c);
            if (isDistinctFromNeighbors(id, c)) return c;
            if (score > bestScore) {
                bestScore = score;
                bestFallback = c;
            }
        }

        return bestFallback;
    }

    // Sort: most-connected countries first (greedy graph coloring)
    const sorted = [...allIds].sort((a, b) => getNeighbors(b).length - getNeighbors(a).length);

    // Pass 1: assign colors greedily
    for (const id of sorted) {
        colorMap[id] = pickBestColor(id);
    }

    // Re-run conflict repair a few times because later recolors can unlock better fits.
    for (let pass = 0; pass < 8; pass++) {
        for (const id of allIds) {
            if (!isDistinctFromNeighbors(id, colorMap[id])) {
                colorMap[id] = pickBestColor(id);
            }
        }
    }

    return colorMap;
}

// Pre-computed canonical color map — deterministic, independent of collection order
const CANONICAL_COLORS = computeAllColors();

function assignColor(countryId) {
    return CANONICAL_COLORS[countryId] || '#4FC3F7';
}

export function getCanonicalCountryColor(countryId) {
    return assignColor(countryId);
}

export function getCountryFlagColors(countryId) {
    return [...(FLAG_COLORS[countryId] || [])];
}

// Question generation
const CATEGORIES = ['capital', 'largest_city', 'country_code', 'flag'];

function generateQuestion(category = 'general', difficulty = 'normal', mapRegion = 'INTL') {
    const chosenCategory = category === 'general'
        ? CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)]
        : category;

    // Filter pool by difficulty
    const regionalCountries = getRegionalCountries(countriesData.countries, mapRegion);
    let pool = regionalCountries;
    if (difficulty === 'easy') {
        pool = pool.filter(c => EASY_COUNTRIES.includes(c.id));
    } else if (difficulty === 'normal') {
        pool = pool.filter(c => NORMAL_COUNTRIES.includes(c.id));
    }
    // 'hard' uses all countries

    if (pool.length < 4) pool = regionalCountries;

    const targetCountry = pool[Math.floor(Math.random() * pool.length)];

    // Build wrong options based on difficulty
    const wrongPool = pool.filter(c => c.id !== targetCountry.id);
    let decoys;

    if (difficulty === 'easy') {
        // Easy: prefer decoys from different regions
        const otherRegion = wrongPool.filter(c => c.region !== targetCountry.region);
        const source = otherRegion.length >= 3 ? otherRegion : wrongPool;
        decoys = source.sort(() => Math.random() - 0.5).slice(0, 3);
    } else if (difficulty === 'hard') {
        // Hard: preferentially same region
        const sameRegion = wrongPool.filter(c => c.region === targetCountry.region);
        if (chosenCategory === 'country_code' && sameRegion.length >= 3) {
            // For country_code, prefer codes sharing letters
            const targetCode = targetCountry.alpha2 || '';
            const scored = sameRegion.map(c => {
                const code = c.alpha2 || '';
                let shared = 0;
                for (const ch of code) {
                    if (targetCode.includes(ch)) shared++;
                }
                return { country: c, shared };
            }).sort((a, b) => b.shared - a.shared || Math.random() - 0.5);
            decoys = scored.slice(0, 3).map(s => s.country);
        } else if (sameRegion.length >= 3) {
            decoys = sameRegion.sort(() => Math.random() - 0.5).slice(0, 3);
        } else {
            decoys = wrongPool.sort(() => Math.random() - 0.5).slice(0, 3);
        }
    } else {
        // Normal: random from pool
        decoys = wrongPool.sort(() => Math.random() - 0.5).slice(0, 3);
    }

    const correctAnswer = targetCountry.name;
    const wrongAnswers = decoys.map(c => c.name);

    const options = [correctAnswer, ...wrongAnswers];
    for (let i = options.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [options[i], options[j]] = [options[j], options[i]];
    }

    const correctIndex = options.indexOf(correctAnswer);
    const clue = getClue(targetCountry, chosenCategory);

    return {
        countryName: targetCountry.name,
        countryId: targetCountry.id,
        countryRegion: targetCountry.region,
        countryFlag: targetCountry.flag,
        category: chosenCategory,
        categoryLabel: getCategoryLabel(chosenCategory),
        question: getQuestionText(clue, chosenCategory),
        options,
        correctIndex,
    };
}

function getClue(country, category) {
    switch (category) {
        case 'capital': return country.capital;
        case 'largest_city': return country.largest_city;
        case 'population': return country.population.toLocaleString();
        case 'area': return `${country.area.toLocaleString()} km²`;
        case 'country_code': return country.alpha2;
        case 'flag': return country.flag;
        default: return '';
    }
}

function getCategoryLabel(category) {
    switch (category) {
        case 'capital': return 'Capital City';
        case 'largest_city': return 'Largest City';
        case 'population': return 'Population';
        case 'area': return 'Land Area';
        case 'country_code': return 'Country Code';
        case 'flag': return 'National Flag';
        default: return '';
    }
}

function getQuestionText(clue, category) {
    switch (category) {
        case 'capital': return `Which country has the capital ${clue}?`;
        case 'largest_city': return `Which country's largest city is ${clue}?`;
        case 'population': return `Which country has a population of ${clue}?`;
        case 'area': return `Which country has an area of ${clue}?`;
        case 'country_code': return `Which country has the code "${clue}"?`;
        case 'flag': return `Which country's flag is this?`;
        default: return '';
    }
}

const useGameStore = create(
    persist(
        (set, get) => ({
            ...getInitialGameState(),
            _uid: null, // current authenticated user id
            _firestoreReady: false, // true after remote data is loaded — prevents overwriting remote with empty local state
            _email: null, // current authenticated user email

            // Navigation
            setView: (view) => set((state) => {
                const newState = { currentView: view };
                if (state.currentView === 'quiz' && view !== 'quiz') {
                    newState.quizState = null;
                }
                return newState;
            }),
            setSelectedCountry: (countryId) => set({ selectedCountry: countryId }),
            clearSelectedCountry: () => set({ selectedCountry: null }),

            // Economy
            earnCoins: (amount) => set((state) => ({ coins: state.coins + amount })),
            addLevelUpPoints: (amount) => set((state) => ({
                levelUpPoints: state.levelUpPoints + Math.max(0, Math.floor(amount)),
            })),
            purchaseGeoPoints: (amount) => {
                const state = get();
                const firstPurchase = !state.hasPurchasedGeoPoints;
                const credited = firstPurchase ? amount * 2 : amount;
                set({
                    geoPoints: state.geoPoints + credited,
                    hasPurchasedGeoPoints: true,
                    pendingFirstGeoPointPack: state.pendingFirstGeoPointPack || firstPurchase,
                });
                return { amount: credited, bonus: firstPurchase };
            },
            exchangeGeoPointsForCoins: (amount = 1) => {
                const points = Math.max(1, Math.floor(amount));
                const state = get();
                if (state.geoPoints < points) return false;
                set({
                    geoPoints: state.geoPoints - points,
                    coins: state.coins + points * 5,
                });
                return true;
            },
            exchangeGeoPointsForTokens: (amount = 5) => {
                const points = Math.max(5, Math.floor(amount));
                const tokens = Math.floor(points / 5);
                const cost = tokens * 5;
                const state = get();
                if (state.geoPoints < cost) return false;
                set({
                    geoPoints: state.geoPoints - cost,
                    exchangeTokens: state.exchangeTokens + tokens,
                });
                return true;
            },

            // Inventory
            getCollectedCountries: () => Object.keys(get().inventory).filter(id => get().inventory[id] > 0),
            getStandardCollectionProgress: () => {
                const inventory = get().inventory || {};
                let collected = 0;
                STANDARD_COUNTRY_IDS.forEach(id => {
                    if ((inventory[id] || 0) > 0) collected += 1;
                });
                return { collected, total: STANDARD_COUNTRY_IDS.size, complete: collected >= STANDARD_COUNTRY_IDS.size };
            },

            addToInventory: (countryId, quantity = 1) => set((state) => {
                const canonicalId = canonicalizeInventoryId(countryId);
                if (!VALID_COUNTRY_IDS.has(canonicalId)) return {};
                const newInventory = { ...state.inventory };
                const newCollectedAt = { ...(state.collectedAt || {}) };
                const newColorMap = { ...state.colorMap };
                const newCountryMastery = { ...(state.countryMastery || {}) };
                const isNew = !newInventory[canonicalId] || newInventory[canonicalId] <= 0;
                newInventory[canonicalId] = (newInventory[canonicalId] || 0) + quantity;
                if (isNew) {
                    newColorMap[canonicalId] = assignColor(canonicalId);
                    newCollectedAt[canonicalId] = Date.now();
                    newCountryMastery[canonicalId] = 1;
                }
                return { inventory: newInventory, collectedAt: newCollectedAt, colorMap: newColorMap, countryMastery: newCountryMastery };
            }),

            removeFromInventory: (countryId, quantity = 1) => set((state) => {
                const newInventory = { ...state.inventory };
                const newCollectedAt = { ...(state.collectedAt || {}) };
                const newColorMap = { ...state.colorMap };
                const newCountryMastery = { ...(state.countryMastery || {}) };
                newInventory[countryId] = (newInventory[countryId] || 0) - quantity;
                if (newInventory[countryId] <= 0) {
                    delete newInventory[countryId];
                    delete newCollectedAt[countryId];
                    delete newColorMap[countryId];
                    delete newCountryMastery[countryId];
                }
                return { inventory: newInventory, collectedAt: newCollectedAt, colorMap: newColorMap, countryMastery: newCountryMastery };
            }),

            sellCountry: (countryId) => {
                if (SPECIAL_COUNTRY_IDS.has(countryId)) return false;
                const state = get();
                if (!state.inventory[countryId] || state.inventory[countryId] <= 0) return false;
                const newInventory = { ...state.inventory };
                const newCollectedAt = { ...(state.collectedAt || {}) };
                const newColorMap = { ...state.colorMap };
                const newCountryMastery = { ...(state.countryMastery || {}) };
                newInventory[countryId] = newInventory[countryId] - 1;
                if (newInventory[countryId] <= 0) {
                    delete newInventory[countryId];
                    delete newCollectedAt[countryId];
                    delete newColorMap[countryId];
                    delete newCountryMastery[countryId];
                }
                set({
                    inventory: newInventory,
                    collectedAt: newCollectedAt,
                    colorMap: newColorMap,
                    countryMastery: newCountryMastery,
                    exchangeTokens: state.exchangeTokens + SELL_TOKEN_REWARD,
                });
                return true;
            },

            upgradeCountryMastery: (countryId) => {
                const state = get();
                if ((state.inventory[countryId] || 0) <= 0) return false;
                const currentLevel = getCountryMasteryLevel(state.countryMastery, countryId, state.inventory);
                const nextLevel = currentLevel + 1;
                const cost = COUNTRY_MASTERY_COSTS[nextLevel];
                if (!cost || state.levelUpPoints < cost) return false;
                set({
                    levelUpPoints: state.levelUpPoints - cost,
                    countryMastery: {
                        ...(state.countryMastery || {}),
                        [countryId]: nextLevel,
                    },
                });
                return true;
            },

            // Leveling
            addLevelPoints: (amount) => {
                const state = get();
                let lp = state.levelPoints + amount;
                let level = state.level;
                let coins = state.coins;
                const rewards = [];

                while (lp >= lpRequiredForLevel(level)) {
                    lp -= lpRequiredForLevel(level);
                    level++;
                    coins += 50;
                    rewards.push({ type: 'levelUp', level });
                    if (level % 10 === 0) {
                        rewards.push({ type: 'countryPack', level });
                    }
                    if (level % 100 === 0) {
                        rewards.push({ type: 'countryPick', level });
                    }
                }

                set({ levelPoints: lp, level, coins, pendingLevelRewards: rewards.length > 0 ? rewards : state.pendingLevelRewards });
                return rewards;
            },

            clearLevelRewards: () => set({ pendingLevelRewards: [] }),

            gainLevels: (count) => set((state) => ({
                level: state.level + count,
                levelPoints: 0,
                coins: state.coins + count * 50,
            })),

            // --- Daily free pack ---
            canClaimFreePack: () => {
                if (get().isAdmin()) return true;
                const algo = get().packAlgo;
                const today = new Date().toISOString().slice(0, 10);
                return algo.dailyFreeUsedAt !== today;
            },

            openFreePack: () => {
                const state = get();
                const admin = get().isAdmin();
                const today = new Date().toISOString().slice(0, 10);
                if (!admin && state.packAlgo.dailyFreeUsedAt === today) return null;

                const roll = Math.random() * 100;
                let result;

                // Admin: 25% chance of country from free packs
                if (admin && roll < 25) {
                    const pool = getPackCountryPool(get().getEffectiveMapRegion());
                    const country = pool[Math.floor(Math.random() * pool.length)];
                    const isDuplicate = (state.inventory[country.id] || 0) > 0;
                    result = { type: 'country', countryId: country.id, name: country.name, flag: country.flag, isDuplicate };
                    get().addToInventory(country.id);
                } else if (roll < (admin ? 62.5 : 50)) {
                    const amount = Math.floor(Math.random() * 11) + 5; // 5-15 coins
                    result = { type: 'coins', amount };
                    set({ coins: state.coins + amount });
                } else if (roll < (admin ? 81.25 : 75)) {
                    const amount = Math.floor(Math.random() * 3) + 1; // 1-3 tokens
                    result = { type: 'exchangeTokens', amount };
                    set({ exchangeTokens: state.exchangeTokens + amount });
                } else if (roll < (admin ? 93.75 : 90)) {
                    const amount = Math.floor(Math.random() * 21) + 10; // 10-30 credits
                    result = { type: 'geopassCredits', amount };
                    set({ geopassCredits: state.geopassCredits + amount });
                    get().autoUnlockGeopassTiers();
                } else if (roll < (admin ? 97 : 95)) {
                    const amount = randomInt(20, 30);
                    result = { type: 'levelUpPoints', amount };
                    set({ levelUpPoints: state.levelUpPoints + amount });
                } else {
                    const amount = Math.floor(Math.random() * 51) + 20; // 20-70 LP
                    result = { type: 'levelPoints', amount };
                    get().addLevelPoints(amount);
                }

                if (!admin) {
                    set({ packAlgo: { ...state.packAlgo, dailyFreeUsedAt: today } });
                }
                return result;
            },

            // --- Paid packs with algorithm ---
            openPack: (region, options = {}) => {
                const state = get();
                const free = options.free === true;
                const useGeoPoints = options.useGeoPoints === true;
                if (!free && useGeoPoints && state.geoPoints < PACK_GEOPOINT_COST) return null;
                if (!free && !useGeoPoints && state.coins < PACK_COST) return null;
                const admin = get().isAdmin();
                const coinCost = free || useGeoPoints ? 0 : PACK_COST;
                const geoPointCost = free ? 0 : useGeoPoints ? PACK_GEOPOINT_COST : 0;
                const spendPackCost = (patch = {}) => {
                    const { coinsBonus = 0, ...rest } = patch;
                    return ({
                        ...rest,
                        coins: state.coins - coinCost + coinsBonus,
                        geoPoints: state.geoPoints - geoPointCost,
                    });
                };

                const algo = { ...state.packAlgo };
                const now = Date.now();

                // Determine if this pack should give a country
                let forceCountry = false;

                if (admin) {
                    // Admin: flat 50% country chance, no algorithm
                    forceCountry = Math.random() < 0.5;
                }
                // 1. Brand new account, first ever paid pack → guaranteed country
                else if (!algo.firstPackUsed) {
                    forceCountry = true;
                }
                // 2. Returning player (1+ week since last play) → guaranteed country
                else if (algo.lastPlayedAt && (now - algo.lastPlayedAt) >= 7 * 24 * 60 * 60 * 1000) {
                    forceCountry = true;
                }
                // 3. Pity system: around 100 packs since last country
                else if (algo.packsSinceCountry >= 100) {
                    forceCountry = true;
                }
                // 4. Small escalating chance before 100 (starts at pack 60, ramps up)
                else if (algo.packsSinceCountry >= 60) {
                    const chance = (algo.packsSinceCountry - 60) * 0.5; // 0% at 60, 20% at 100
                    if (Math.random() * 100 < chance) forceCountry = true;
                }
                // 5. Tiny random chance to ignore algorithm entirely (~1%)
                else if (Math.random() < 0.01) {
                    forceCountry = true;
                }

                // Update algo state (skip for admin)
                if (!admin) {
                    algo.totalPaidPacks += 1;
                    algo.packsSinceCountry += 1;
                    algo.lastPlayedAt = now;
                    algo.firstPackUsed = true;
                }

                let result;

                if (forceCountry) {
                    // Country drop
                    let pool = getPackCountryPool(get().getEffectiveMapRegion());
                    if (region && region !== 'general') {
                        const regionPool = pool.filter(c => c.region === region);
                        if (regionPool.length > 0) pool = regionPool;
                    }
                    const country = pool[Math.floor(Math.random() * pool.length)];
                    result = buildCountryResult(country, state.inventory);
                    set(spendPackCost());
                    get().addToInventory(country.id);
                    algo.packsSinceCountry = 0; // reset pity counter
                } else {
                    // Determine reward quality: every ~10th pack gets a decent reward
                    const isDecentPack = algo.totalPaidPacks % 10 === 0;

                    if (isDecentPack) {
                        // Decent rewards: more tokens, wildcards, bigger LP/credits
                        const roll = Math.random() * 100;
                        if (roll < 35) {
                            const amount = Math.floor(Math.random() * 6) + 8; // 8-13 tokens
                            result = { type: 'exchangeTokens', amount };
                            set(spendPackCost({ exchangeTokens: state.exchangeTokens + amount }));
                        } else if (roll < 60) {
                            const wcType = WILDCARD_TYPES[Math.floor(Math.random() * WILDCARD_TYPES.length)];
                            result = { type: 'wildcard', wildcard: wcType };
                            const newWildcards = { ...state.wildcards };
                            newWildcards[wcType] = (newWildcards[wcType] || 0) + 1;
                            set(spendPackCost({ wildcards: newWildcards }));
                        } else if (roll < 80) {
                            const amount = Math.floor(Math.random() * 101) + 100; // 100-200 credits
                            result = { type: 'geopassCredits', amount };
                            set(spendPackCost({ geopassCredits: state.geopassCredits + amount }));
                            get().autoUnlockGeopassTiers();
                        } else if (roll < 90) {
                            const amount = randomInt(50, 80);
                            result = { type: 'levelUpPoints', amount };
                            set(spendPackCost({ levelUpPoints: state.levelUpPoints + amount }));
                        } else {
                            const amount = Math.floor(Math.random() * 151) + 150; // 150-300 LP
                            result = { type: 'levelPoints', amount };
                            set(spendPackCost());
                            get().addLevelPoints(amount);
                        }
                    } else {
                        // Bad/normal rewards
                        const roll = Math.random() * 100;
                        if (roll < 45) {
                            const amount = Math.floor(Math.random() * 21) + 10; // 10-30 coins
                            result = { type: 'coins', amount };
                            set(spendPackCost({ coinsBonus: amount }));
                        } else if (roll < 70) {
                            const amount = Math.floor(Math.random() * 4) + 2; // 2-5 tokens
                            result = { type: 'exchangeTokens', amount };
                            set(spendPackCost({ exchangeTokens: state.exchangeTokens + amount }));
                        } else if (roll < 88) {
                            const amount = Math.floor(Math.random() * 31) + 30; // 30-60 credits
                            result = { type: 'geopassCredits', amount };
                            set(spendPackCost({ geopassCredits: state.geopassCredits + amount }));
                            get().autoUnlockGeopassTiers();
                        } else if (roll < 95) {
                            const amount = randomInt(50, 80);
                            result = { type: 'levelUpPoints', amount };
                            set(spendPackCost({ levelUpPoints: state.levelUpPoints + amount }));
                        } else {
                            const amount = Math.floor(Math.random() * 61) + 50; // 50-110 LP
                            result = { type: 'levelPoints', amount };
                            set(spendPackCost());
                            get().addLevelPoints(amount);
                        }
                    }
                }

                set({ packAlgo: algo });
                return result;
            },

            claimFirstGeoPointPack: () => {
                const state = get();
                if (!state.pendingFirstGeoPointPack) return null;
                const pool = getUnownedCountryPool(state.inventory, get().getEffectiveMapRegion());
                const country = pickRandomCountryFromPool(pool.length ? pool : getPackCountryPool(get().getEffectiveMapRegion()));
                if (!country) return null;
                const result = buildCountryResult(country, state.inventory, { firstGeoPointBonus: true });
                set({ pendingFirstGeoPointPack: false });
                get().addToInventory(country.id);
                return result;
            },

            openRandomWildcardPack: () => {
                const state = get();
                if (state.geoPoints < WILDCARD_PACK_GEOPOINT_COST) return null;
                const wildcard = WILDCARD_TYPES[Math.floor(Math.random() * WILDCARD_TYPES.length)];
                const newWildcards = { ...state.wildcards };
                newWildcards[wildcard] = (newWildcards[wildcard] || 0) + 1;
                const opened = state.randomWildcardPacksOpened + 1;
                set({
                    geoPoints: state.geoPoints - WILDCARD_PACK_GEOPOINT_COST,
                    wildcards: newWildcards,
                    randomWildcardPacksOpened: opened,
                    selectableWildcardPackUnlocked: state.selectableWildcardPackUnlocked || opened >= 10,
                });
                return { type: 'wildcard', wildcard };
            },

            openSelectableWildcardPack: (wildcard) => {
                const state = get();
                if (!state.selectableWildcardPackUnlocked) return null;
                if (!WILDCARD_TYPES.includes(wildcard)) return null;
                if (state.geoPoints < WILDCARD_PACK_GEOPOINT_COST) return null;
                const newWildcards = { ...state.wildcards };
                newWildcards[wildcard] = (newWildcards[wildcard] || 0) + 1;
                const opened = state.selectableWildcardPacksOpened + 1;
                set({
                    geoPoints: state.geoPoints - WILDCARD_PACK_GEOPOINT_COST,
                    wildcards: newWildcards,
                    selectableWildcardPacksOpened: opened,
                    freeCountryPickAvailable: state.freeCountryPickAvailable || (!state.freeCountryPickClaimed && opened >= 10),
                });
                return { type: 'wildcard', wildcard };
            },

            claimShopCountryPick: () => {
                const state = get();
                if (!state.freeCountryPickAvailable || state.freeCountryPickClaimed) return null;
                const pool = getUnownedCountryPool(state.inventory, get().getEffectiveMapRegion());
                const fallback = getPackCountryPool(get().getEffectiveMapRegion());
                const options = [...(pool.length ? pool : fallback)]
                    .sort(() => Math.random() - 0.5)
                    .slice(0, 3)
                    .map(country => country.id);
                if (!options.length) return null;
                set({ freeCountryPickAvailable: false, freeCountryPickClaimed: true });
                return { type: 'countryPick', options };
            },

            openMegaBundle: () => {
                const state = get();
                const monthKey = getMonthlyLimitKey();
                if (state.megaBundleLastOpenedMonth === monthKey) return null;
                if (state.geoPoints < MEGA_BUNDLE_GEOPOINT_COST) return null;
                const pool = getUnownedCountryPool(state.inventory, get().getEffectiveMapRegion());
                const fallback = getPackCountryPool(get().getEffectiveMapRegion());
                const shuffled = [...(pool.length >= 3 ? pool : fallback)].sort(() => Math.random() - 0.5);
                const countries = shuffled.slice(0, 3);
                const hasPick = Math.random() < 0.25;
                set({
                    geoPoints: state.geoPoints - MEGA_BUNDLE_GEOPOINT_COST,
                    coins: state.coins + 5000,
                    exchangeTokens: state.exchangeTokens + 30,
                    geopassCredits: state.geopassCredits + 600,
                    levelUpPoints: state.levelUpPoints + 500,
                    megaBundleLastOpenedMonth: monthKey,
                });
                get().addLevelPoints(1000);
                countries.forEach(country => get().addToInventory(country.id));
                get().autoUnlockGeopassTiers();
                if (hasPick) {
                    const pickPool = getUnownedCountryPool(get().inventory, get().getEffectiveMapRegion());
                    const pickOptions = [...(pickPool.length ? pickPool : fallback)]
                        .sort(() => Math.random() - 0.5)
                        .slice(0, 3)
                        .map(country => country.id);
                    return { type: 'countryPick', options: pickOptions, bundleCountries: countries.map(country => country.id) };
                }
                const featured = countries[0];
                return buildCountryResult(featured, state.inventory, {
                    bundle: true,
                    bonusCountries: countries.slice(1).map(country => ({
                        countryId: country.id,
                        name: country.name,
                        flag: country.flag,
                    })),
                });
            },

            // Exchanges
            executeExchange: (recipeId, sacrificeIds) => {
                const state = get();
                const recipe = EXCHANGE_RECIPES.find(r => r.id === recipeId);
                if (!recipe) return false;
                if (state.coins < recipe.coinsNeeded) return false;
                if (state.exchangeTokens < recipe.tokensNeeded) return false;
                if (sacrificeIds.length !== recipe.countriesNeeded) return false;

                const newInventory = { ...state.inventory };
                const newColorMap = { ...state.colorMap };

                for (const sid of sacrificeIds) {
                    if (!newInventory[sid] || newInventory[sid] <= 0) return false;
                    if (SPECIAL_COUNTRY_IDS.has(sid)) return false;
                    if (!isCountryAvailableInMap(sid, get().getEffectiveMapRegion())) return false;
                    newInventory[sid] -= 1;
                    if (newInventory[sid] <= 0) {
                        delete newInventory[sid];
                        delete newColorMap[sid];
                    }
                }

                // Add exchange country
                const isNew = !newInventory[recipe.countryId] || newInventory[recipe.countryId] <= 0;
                newInventory[recipe.countryId] = (newInventory[recipe.countryId] || 0) + 1;
                if (isNew) {
                    newColorMap[recipe.countryId] = assignColor(recipe.countryId);
                }

                set({
                    inventory: newInventory,
                    colorMap: newColorMap,
                    coins: state.coins - recipe.coinsNeeded,
                    exchangeTokens: state.exchangeTokens - recipe.tokensNeeded,
                });
                return true;
            },

            // Token redemption
            redeemTokens: (countryId) => {
                const state = get();
                if (state.exchangeTokens < TOKEN_REDEEM_COST) return false;
                if (SPECIAL_COUNTRY_IDS.has(countryId)) return false;
                if (EXCHANGE_EXCLUSIVE_IDS.includes(countryId)) return false;
                if (!isCountryAvailableInMap(countryId, get().getEffectiveMapRegion())) return false;
                set({ exchangeTokens: state.exchangeTokens - TOKEN_REDEEM_COST });
                get().addToInventory(countryId);
                return true;
            },

            claimAllCountriesBonus: () => {
                const state = get();
                const progress = get().getStandardCollectionProgress();
                if (!progress.complete) return null;
                if (state.allCountriesBonusClaimed || (state.inventory[COMPLETION_BONUS_COUNTRY_ID] || 0) > 0) return null;
                const country = countriesData.countries.find(c => c.id === COMPLETION_BONUS_COUNTRY_ID);
                if (!country) return null;
                get().addToInventory(COMPLETION_BONUS_COUNTRY_ID, 1);
                set({ allCountriesBonusClaimed: true });
                return {
                    type: 'country',
                    countryId: country.id,
                    name: country.name,
                    flag: country.flag,
                    isDuplicate: false,
                    special: true,
                };
            },

            // GeoPass
            // Auto-unlock as many tiers as credits allow
            autoUnlockGeopassTiers: () => {
                const state = get();
                let credits = state.geopassCredits;
                let tier = state.geopassTier;
                let unlocked = 0;
                while (credits >= 300 && tier < 100) {
                    credits -= 300;
                    tier++;
                    unlocked++;
                }
                if (unlocked > 0) {
                    set({ geopassCredits: credits, geopassTier: tier });
                }
                return unlocked;
            },

            claimGeopassReward: (tier, track) => {
                const state = get();
                if (tier > state.geopassTier) return null;
                if (state.geopassClaimed[track]?.includes(tier)) return null;
                if (track === 'plus' && !state.geopassPlusActive) return null;

                const rewardData = GEOPASS_REWARDS[tier - 1];
                if (!rewardData) return null;
                const reward = rewardData[track];
                if (!reward) return null;

                // Mark as claimed
                const newClaimed = { ...state.geopassClaimed };
                newClaimed[track] = [...(newClaimed[track] || []), tier];
                set({ geopassClaimed: newClaimed });

                // Apply reward
                switch (reward.type) {
                    case 'coins':
                        set({ coins: get().coins + reward.amount });
                        break;
                    case 'exchangeTokens':
                        set({ exchangeTokens: get().exchangeTokens + reward.amount });
                        break;
                    case 'geopassCredits':
                        set({ geopassCredits: get().geopassCredits + reward.amount });
                        get().autoUnlockGeopassTiers();
                        break;
                    case 'geoPoints':
                        set({ geoPoints: get().geoPoints + reward.amount });
                        break;
                    case 'levelUpPoints':
                        set({ levelUpPoints: get().levelUpPoints + reward.amount });
                        break;
                    case 'wildcard': {
                        const newWc = { ...get().wildcards };
                        newWc[reward.wildcard] = (newWc[reward.wildcard] || 0) + 1;
                        set({ wildcards: newWc });
                        break;
                    }
                    case 'levelPoints':
                        get().addLevelPoints(reward.amount);
                        break;
                    case 'levelUp':
                        get().gainLevels(reward.levels || 1);
                        break;
                    case 'countryPack':
                    case 'countryPick':
                        // UI handles these — just return the reward
                        break;
                    case 'specialPick':
                        // Override with this season's dynamic picks (inventory-aware)
                        return { ...reward, options: get().getSeasonSpecialPick() };
                }

                return reward;
            },

            setGeopassPlusActive: (active) => set({ geopassPlusActive: Boolean(active) }),

            // GeoPass season reset — call on every login / app load
            checkGeopassSeason: () => {
                const state = get();
                const currentSeason = getCurrentSeasonKey();
                if (state.geopassSeasonKey && state.geopassSeasonKey === currentSeason) return false;
                // New season — reset GeoPass progress and expire Plus
                set({
                    geopassCredits: 0,
                    geopassTier: 0,
                    geopassPlusActive: false,
                    geopassClaimed: { free: [], plus: [] },
                    geopassSeasonKey: currentSeason,
                });
                return true; // indicates a reset happened
            },

            // Get the current season's special pick countries (filters out owned, prioritizes best)
            getSeasonSpecialPick: () => {
                const state = get();
                const seasonKey = state.geopassSeasonKey || getCurrentSeasonKey();
                return getSeasonSpecialPick(seasonKey, state.inventory);
            },

            // DEV: Force GeoPass season reset (for testing)
            forceGeopassReset: () => {
                set({
                    geopassCredits: 0,
                    geopassTier: 0,
                    geopassPlusActive: false,
                    geopassClaimed: { free: [], plus: [] },
                    geopassSeasonKey: getCurrentSeasonKey(),
                });
                const state = get();
                if (state._uid) saveUserData(state._uid, state);
            },

            // Quiz settings
            setQuizCategory: (cat) => set({ quizCategory: cat }),
            setQuizDifficulty: (diff) => set({ quizDifficulty: diff }),

            // Wildcards
            useWildcard: (type) => {
                const state = get();
                if (!state.wildcards[type] || state.wildcards[type] <= 0) return false;
                if (!state.quizState || state.quizState.isGameOver) return false;

                const newWildcards = { ...state.wildcards };
                newWildcards[type] -= 1;

                const qs = { ...state.quizState };

                switch (type) {
                    case 'fiftyFifty': {
                        // Eliminate 2 random wrong options
                        const wrongIndices = [];
                        for (let i = 0; i < qs.currentQuestion.options.length; i++) {
                            if (i !== qs.currentQuestion.correctIndex) wrongIndices.push(i);
                        }
                        const shuffled = wrongIndices.sort(() => Math.random() - 0.5);
                        qs.eliminatedOptions = shuffled.slice(0, 2);
                        break;
                    }
                    case 'regionReveal': {
                        qs.revealedRegion = qs.currentQuestion.countryRegion;
                        break;
                    }
                    case 'timeFreeze': {
                        qs.timerFrozen = true;
                        break;
                    }
                    case 'skip': {
                        // Auto-advance: new question, score+1, clear wildcard state
                        const newQuestion = generateQuestion(state.quizCategory, state.quizDifficulty, get().getEffectiveMapRegion());
                        qs.score = qs.score + 1;
                        qs.questionIndex = qs.questionIndex + 1;
                        qs.currentQuestion = newQuestion;
                        qs.eliminatedOptions = [];
                        qs.revealedRegion = null;
                        qs.timerFrozen = false;
                        qs.lastAnswer = null;
                        break;
                    }
                }

                set({ wildcards: newWildcards, quizState: qs });
                return true;
            },

            // Quiz
            startQuiz: () => {
                const state = get();
                const question = generateQuestion(state.quizCategory, state.quizDifficulty, get().getEffectiveMapRegion());
                set({
                    currentView: 'quiz',
                    quizState: {
                        score: 0,
                        questionIndex: 0,
                        currentQuestion: question,
                        isGameOver: false,
                        lastAnswer: null,
                        eliminatedOptions: [],
                        revealedRegion: null,
                        timerFrozen: false,
                    }
                });
                return true;
            },

            answerQuestion: (answerIndex) => {
                const state = get();
                if (!state.quizState || state.quizState.isGameOver) return;

                const { currentQuestion, score } = state.quizState;
                const isCorrect = answerIndex === currentQuestion.correctIndex;

                if (isCorrect) {
                    const newScore = score + 1;
                    const newQuestion = generateQuestion(state.quizCategory, state.quizDifficulty, get().getEffectiveMapRegion());
                    set({
                        quizState: {
                            ...state.quizState,
                            score: newScore,
                            questionIndex: state.quizState.questionIndex + 1,
                            currentQuestion: newQuestion,
                            lastAnswer: { isCorrect: true, selectedIndex: answerIndex },
                            eliminatedOptions: [],
                            revealedRegion: null,
                            timerFrozen: false,
                        }
                    });
                } else {
                    // Game over: award coins, LP, credits (scaled by difficulty)
                    const diff = REWARDS_BY_DIFFICULTY[state.quizDifficulty] || REWARDS_BY_DIFFICULTY.normal;
                    const earnedCoins = score * diff.coins;
                    const earnedLP = score * diff.lp;
                    const earnedCredits = score * diff.credits;

                    set({
                        coins: state.coins + earnedCoins,
                        geopassCredits: state.geopassCredits + earnedCredits,
                        quizState: {
                            ...state.quizState,
                            isGameOver: true,
                            lastAnswer: { isCorrect: false, selectedIndex: answerIndex, correctIndex: currentQuestion.correctIndex },
                            earnedCoins,
                            earnedLP,
                            earnedCredits,
                        }
                    });
                    // Add LP (may trigger level-ups)
                    get().addLevelPoints(earnedLP);
                    // Auto-unlock GeoPass tiers
                    get().autoUnlockGeopassTiers();
                }
            },

            endQuiz: () => set({
                currentView: 'dashboard',
                quizState: null,
            }),

            // Set UID for remote sync
            setUid: (uid, email) => set((state) => ({
                _uid: uid,
                _email: email,
                _firestoreReady: state._uid === uid ? state._firestoreReady : false,
            })),
            isAdmin: () => ADMIN_EMAILS.has(get()._email),
            getEffectiveMapRegion: () => get().mapRegionOverride || get().mapRegion || 'INTL',
            setMapRegionOverride: (region) => set((state) => ({
                mapRegionOverride: ADMIN_EMAILS.has(state._email) ? region : null,
            })),
            setAdminMapPreviewFull: (enabled) => set((state) => ({
                adminMapPreviewFull: ADMIN_EMAILS.has(state._email) ? Boolean(enabled) : false,
            })),
            resetRegularMap: () => set((state) => (
                ADMIN_EMAILS.has(state._email)
                    ? { inventory: {}, collectedAt: {}, colorMap: {}, countryMastery: {}, selectedCountry: null }
                    : {}
            )),
            grantFullCollection: () => set(() => {
                const inventory = {};
                const collectedAt = {};
                const colorMap = {};
                const countryMastery = {};
                const now = Date.now();
                for (const country of countriesData.countries) {
                    if (SPECIAL_COUNTRY_IDS.has(country.id)) continue;
                    inventory[country.id] = 1;
                    collectedAt[country.id] = now;
                    colorMap[country.id] = assignColor(country.id);
                    countryMastery[country.id] = 1;
                }
                return { inventory, collectedAt, colorMap, countryMastery };
            }),

            // Load saved data from remote sync
            loadFromFirestore: (data) => {
                if (!data) return;
                const fields = [
                    'coins', 'inventory', 'collectedAt', 'colorMap', 'countryMastery', 'level', 'levelPoints', 'levelUpPoints',
                    'geopassCredits', 'geoPoints', 'hasPurchasedGeoPoints', 'pendingFirstGeoPointPack',
                    'randomWildcardPacksOpened', 'selectableWildcardPacksOpened', 'selectableWildcardPackUnlocked',
                    'freeCountryPickAvailable', 'freeCountryPickClaimed', 'megaBundleLastOpenedMonth',
                    'geopassTier', 'geopassClaimed', 'geopassSeasonKey',
                    'exchangeTokens', 'wildcards', 'quizCategory', 'quizDifficulty', 'packAlgo',
                    'mapRegion', 'allCountriesBonusClaimed',
                ];
                const patch = {};
                for (const key of fields) {
                    if (data[key] !== undefined) patch[key] = data[key];
                }
                // Ensure packAlgo has all fields
                if (patch.packAlgo) {
                    patch.packAlgo = { ...DEFAULT_PACK_ALGO, ...patch.packAlgo };
                }
                if (patch.inventory) {
                    patch.inventory = normalizeInventory(patch.inventory);
                }
                if (patch.inventory) {
                    const rawCountryMastery = patch.countryMastery || {};
                    const nextCountryMastery = {};
                    const nextCollectedAt = {};
                    const rawCollectedAt = patch.collectedAt || {};
                    for (const [id, qty] of Object.entries(patch.inventory)) {
                        if (qty > 0 && rawCollectedAt[id] !== undefined) {
                            nextCollectedAt[id] = rawCollectedAt[id];
                        }
                        if (qty > 0) {
                            nextCountryMastery[id] = getCountryMasteryLevel(rawCountryMastery, id, patch.inventory) || 1;
                        }
                    }
                    patch.collectedAt = nextCollectedAt;
                    patch.countryMastery = nextCountryMastery;
                }
                // Rebuild colorMap from canonical colors for all collected countries
                if (patch.inventory) {
                    const newColorMap = {};
                    for (const id of Object.keys(patch.inventory)) {
                        if (patch.inventory[id] > 0) {
                            newColorMap[id] = assignColor(id);
                        }
                    }
                    patch.colorMap = newColorMap;
                }
                set({
                    ...getInitialGameState(),
                    ...patch,
                    _uid: get()._uid,
                    _email: get()._email,
                    _firestoreReady: true,
                });
            },

            // Reset
            clearData: ({ preserveAuth = false } = {}) => {
                const authState = preserveAuth
                    ? { _uid: get()._uid, _email: get()._email, _firestoreReady: get()._firestoreReady }
                    : { _uid: null, _email: null, _firestoreReady: false };
                localStorage.removeItem('geocollect-game');
                set({
                    ...getInitialGameState(),
                    ...authState,
                });
            },
        }),
        {
            name: 'geocollect-game',
            version: 4,
            migrate: (persisted, version) => {
                if (persisted) {
                    if (version < 2 && persisted.collectedCountries && !persisted.inventory) {
                        const inventory = {};
                        for (const id of persisted.collectedCountries) inventory[id] = 1;
                        persisted.inventory = inventory;
                        delete persisted.collectedCountries;
                        delete persisted.currentRegionIndex;
                    }

                    persisted.level = persisted.level ?? 0;
                    persisted.levelPoints = persisted.levelPoints ?? 0;
                    persisted.levelUpPoints = persisted.levelUpPoints ?? 0;
                    persisted.geopassCredits = persisted.geopassCredits ?? 0;
                    persisted.geoPoints = persisted.geoPoints ?? 0;
                    persisted.hasPurchasedGeoPoints = persisted.hasPurchasedGeoPoints ?? false;
                    persisted.pendingFirstGeoPointPack = persisted.pendingFirstGeoPointPack ?? false;
                    persisted.randomWildcardPacksOpened = persisted.randomWildcardPacksOpened ?? 0;
                    persisted.selectableWildcardPacksOpened = persisted.selectableWildcardPacksOpened ?? 0;
                    persisted.selectableWildcardPackUnlocked = persisted.selectableWildcardPackUnlocked ?? false;
                    persisted.freeCountryPickAvailable = persisted.freeCountryPickAvailable ?? false;
                    persisted.freeCountryPickClaimed = persisted.freeCountryPickClaimed ?? false;
                    persisted.megaBundleLastOpenedMonth = persisted.megaBundleLastOpenedMonth ?? null;
                    persisted.geopassTier = persisted.geopassTier ?? 0;
                    persisted.geopassPlusActive = false;
                    persisted.geopassClaimed = persisted.geopassClaimed ?? { free: [], plus: [] };
                    persisted.exchangeTokens = persisted.exchangeTokens ?? 0;
                    persisted.wildcards = persisted.wildcards ?? { fiftyFifty: 0, regionReveal: 0, timeFreeze: 0, skip: 0 };
                    persisted.quizCategory = persisted.quizCategory ?? 'general';
                    persisted.quizDifficulty = persisted.quizDifficulty ?? 'normal';
                    persisted.allCountriesBonusClaimed = persisted.allCountriesBonusClaimed ?? false;

                    if (persisted.inventory) {
                        persisted.inventory = normalizeInventory(persisted.inventory);
                    }

                    if (persisted.inventory) {
                        const rawCountryMastery = persisted.countryMastery || {};
                        const nextCountryMastery = {};
                        const nextCollectedAt = {};
                        const rawCollectedAt = persisted.collectedAt || {};
                        for (const [id, qty] of Object.entries(persisted.inventory)) {
                            if (qty > 0 && rawCollectedAt[id] !== undefined) {
                                nextCollectedAt[id] = rawCollectedAt[id];
                            }
                            if (qty > 0) {
                                nextCountryMastery[id] = getCountryMasteryLevel(rawCountryMastery, id, persisted.inventory) || 1;
                            }
                        }
                        persisted.collectedAt = nextCollectedAt;
                        persisted.countryMastery = nextCountryMastery;
                    }

                    if (persisted.inventory) {
                        const rebuiltColorMap = {};
                        for (const [id, qty] of Object.entries(persisted.inventory)) {
                            if (qty > 0) {
                                rebuiltColorMap[id] = assignColor(id);
                            }
                        }
                        persisted.colorMap = rebuiltColorMap;
                    }
                }
                return persisted;
            },
            partialize: (state) => ({
                coins: state.coins,
                inventory: state.inventory,
                collectedAt: state.collectedAt,
                colorMap: state.colorMap,
                countryMastery: state.countryMastery,
                level: state.level,
                levelPoints: state.levelPoints,
                levelUpPoints: state.levelUpPoints,
                geopassCredits: state.geopassCredits,
                geoPoints: state.geoPoints,
                hasPurchasedGeoPoints: state.hasPurchasedGeoPoints,
                pendingFirstGeoPointPack: state.pendingFirstGeoPointPack,
                randomWildcardPacksOpened: state.randomWildcardPacksOpened,
                selectableWildcardPacksOpened: state.selectableWildcardPacksOpened,
                selectableWildcardPackUnlocked: state.selectableWildcardPackUnlocked,
                freeCountryPickAvailable: state.freeCountryPickAvailable,
                freeCountryPickClaimed: state.freeCountryPickClaimed,
                megaBundleLastOpenedMonth: state.megaBundleLastOpenedMonth,
                geopassTier: state.geopassTier,
                geopassClaimed: state.geopassClaimed,
                exchangeTokens: state.exchangeTokens,
                wildcards: state.wildcards,
                quizCategory: state.quizCategory,
                quizDifficulty: state.quizDifficulty,
                packAlgo: state.packAlgo,
                mapRegion: state.mapRegion,
                allCountriesBonusClaimed: state.allCountriesBonusClaimed,
            }),
        }
    )
);

// Auto-save whenever state changes (if logged in and remote data loaded)
useGameStore.subscribe((state) => {
    if (state._uid && state._firestoreReady) {
        saveUserData(state._uid, state);
    }
});

// Expose store on window for dev/testing (e.g. window.store.getState().forceGeopassReset())
if (typeof window !== 'undefined') window.store = useGameStore;

export {
    countriesData,
    EXCHANGE_EXCLUSIVE_IDS,
    EXCHANGE_RECIPES,
    GEOPASS_REWARDS,
    SPECIAL_COUNTRY_IDS,
    COMPLETION_BONUS_COUNTRY_ID,
    isStandardCountryId,
    COUNTRY_MASTERY_COSTS,
    getCountryMasteryLevel,
    lpRequiredForLevel
};
export default useGameStore;
