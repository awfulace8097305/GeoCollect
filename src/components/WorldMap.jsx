import { useRef, useEffect, useCallback, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { featureCollection } from '@turf/turf';
import { Home, Minus, Plus, X } from 'lucide-react';
import useGameStore, {
    COUNTRY_MASTERY_COSTS,
    COMPLETION_BONUS_COUNTRY_ID,
    countriesData,
    getCanonicalCountryColor,
    getCountryMasteryLevel,
    lpRequiredForLevel
} from '../store/gameStore';
import PackOpening from './PackOpening';
import {
    DISPUTED_BY_REGION,
    DISPUTED_AREA_OVERLAYS_BY_REGION,
    MAP_REGION_NOTES,
    MAP_REGION_OPTIONS,
    getGeoJsonIdMap,
    getRegionalCountries,
    getRegionalCountryColor,
} from '../utils/mapRegions';
import { saveUserDataNow } from '../store/supabaseSync';
import worldGeoJson from '../data/world.geojson?raw';
import coastlinesGeoJsonRaw from '../data/coastlines.geojson?raw';
import toast from 'react-hot-toast';

const parsedGeoJson = JSON.parse(worldGeoJson);
const parsedCoastlinesGeoJson = JSON.parse(coastlinesGeoJsonRaw);

const LIVE_COLOR_OVERRIDES = {
    afghanistan: '#8E24AA',
    bhutan: '#42A5F5',
    myanmar: '#AD1457',
};

function formatCollectedDate(value) {
    if (!value) return 'Before date tracking';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Before date tracking';
    return date.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });
}

function formatLockedValue(value, unlocked) {
    return unlocked ? value : '???';
}

function getGeometryCenter(geometry) {
    const points = [];
    const collect = value => {
        if (!Array.isArray(value)) return;
        if (typeof value[0] === 'number' && typeof value[1] === 'number') {
            points.push(value);
            return;
        }
        value.forEach(collect);
    };
    collect(geometry.coordinates);
    if (!points.length) return [0, 0];
    const total = points.reduce((acc, point) => [acc[0] + point[0], acc[1] + point[1]], [0, 0]);
    return [total[0] / points.length, total[1] / points.length];
}

function scaleGeometry(geometry, scale = 1) {
    if (!geometry || scale === 1) return geometry;
    const center = getGeometryCenter(geometry);
    const scaleCoords = coords => {
        if (typeof coords[0] === 'number') {
            return [
                center[0] + (coords[0] - center[0]) * scale,
                center[1] + (coords[1] - center[1]) * scale,
            ];
        }
        return coords.map(scaleCoords);
    };

    return {
        ...geometry,
        coordinates: scaleCoords(geometry.coordinates),
    };
}

function offsetGeometry(geometry, offset = [0, 0]) {
    if (!geometry || (!offset[0] && !offset[1])) return geometry;
    const offsetCoords = coords => {
        if (typeof coords[0] === 'number') {
            return [coords[0] + offset[0], coords[1] + offset[1]];
        }
        return coords.map(offsetCoords);
    };

    return {
        ...geometry,
        coordinates: offsetCoords(geometry.coordinates),
    };
}

function getAreaFeature(area) {
    return {
        type: 'Feature',
        id: area.id,
        properties: { name: area.label },
        geometry: offsetGeometry(scaleGeometry(area.geometry || {
            type: 'Polygon',
            coordinates: [area.coordinates],
        }, area.scale), area.offset),
    };
}

function getAreaCoverFeature(area) {
    return getAreaFeature({
        ...area,
        scale: (area.scale || 1) * (area.coverScale || 1.08),
        offset: [
            (area.offset?.[0] || 0) + (area.coverOffset?.[0] || 0),
            (area.offset?.[1] || 0) + (area.coverOffset?.[1] || 0),
        ],
    });
}

// Small countries missing from GeoJSON — point markers [id, lng, lat]
const POINT_COUNTRIES = [
    ['barbados', -59.54, 13.17], ['saint_lucia', -60.97, 13.91],
    ['saint_vincent_and_the_grenadines', -61.20, 13.16], ['grenada', -61.68, 12.12],
    ['antigua_and_barbuda', -61.80, 17.08], ['saint_kitts_and_nevis', -62.73, 17.30],
    ['dominica', -61.37, 15.42],
    ['samoa', -172.10, -13.83], ['tonga', -175.20, -21.18], ['kiribati', 172.98, 1.43],
    ['micronesia', 158.22, 6.89], ['marshall_islands', 171.38, 7.13],
    ['palau', 134.58, 7.50], ['nauru', 166.93, -0.52], ['tuvalu', 179.20, -8.52],
    ['mauritius', 57.55, -20.35], ['comoros', 44.25, -12.17],
    ['seychelles', 55.47, -4.68], ['maldives', 73.50, 3.20],
    ['andorra', 1.52, 42.51], ['monaco', 7.42, 43.73], ['san_marino', 12.45, 43.94],
    ['vatican_city', 12.45, 41.90], ['liechtenstein', 9.56, 47.17], ['malta', 14.38, 35.94],
    ['bahrain', 50.55, 26.07], ['singapore', 103.82, 1.35],
    ['cape_verde', -23.60, 14.93], ['sao_tome_and_principe', 6.61, 0.19],
];

const ZOOM_REGIONS = [
    { name: 'Caribbean', bounds: [[-90, 8], [-58, 28]] },
    { name: 'Pacific Islands', bounds: [[130, -25], [179.9, 15]] },
    { name: 'Italy & Microstates', bounds: [[6, 36], [19, 47.5]] },
    { name: 'Alps & Liechtenstein', bounds: [[5, 45.5], [17, 48.5]] },
    { name: 'West Africa Coast', bounds: [[-26, 10], [-12, 18]] },
    { name: 'Indian Ocean Islands', bounds: [[43, -22], [75, 5]] },
    { name: 'SE Asia Islands', bounds: [[95, -11], [142, 8]] },
];

const COUNTRY_FOCUS_BOUNDS = {
    denmark: [[7.5, 54.3], [15.8, 58.2]],
    indonesia: [[94.0, -11.8], [141.5, 7.8]],
    cape_verde: [[-25.9, 14.5], [-22.3, 17.6]],
    seychelles: [[45.0, -10.8], [57.8, 0.8]],
    new_zealand: [[166.0, -47.9], [179.3, -33.3]],
    micronesia: [[137.0, 0.5], [164.5, 10.8]],
    tuvalu: [[176.0, -10.9], [180.0, -4.8]],
    tonga: [[-179.8, -23.9], [-173.0, -14.7]],
    maldives: [[72.0, -1.2], [74.8, 8.7]],
    marshall_islands: [[160.0, 4.0], [173.8, 14.8]],
};

const CAPITAL_COORDS = {
    lesotho: [28.23, -29.31], eswatini: [31.13, -26.32], namibia: [17.08, -22.57],
    botswana: [25.91, -24.63], zimbabwe: [31.05, -17.83], mozambique: [32.57, -25.97],
    south_africa: [28.19, -25.75], malawi: [33.78, -13.96], madagascar: [47.52, -18.91],
    mauritius: [57.50, -20.16], zambia: [28.28, -15.39], tanzania: [35.74, -6.16],
    rwanda: [29.87, -1.94], burundi: [29.36, -3.38], uganda: [32.58, 0.31],
    ethiopia: [38.70, 9.03], somalia: [45.34, 2.05], eritrea: [38.93, 15.34],
    djibouti: [43.15, 11.59], comoros: [43.26, -11.70], seychelles: [55.45, -4.62],
    angola: [13.23, -8.84], dr_congo: [15.31, -4.32], south_sudan: [31.60, 4.85],
    congo: [15.28, -4.27], gabon: [9.45, 0.39], sao_tome_and_principe: [6.73, 0.34],
    equatorial_guinea: [8.78, 3.75], central_african_republic: [18.56, 4.36], cameroon: [11.52, 3.87],
    nigeria: [7.49, 9.06], benin: [2.63, 6.50], togo: [1.23, 6.13],
    ghana: [-1.61, 5.60], burkina_faso: [-1.52, 12.37], ivory_coast: [-5.28, 6.83],
    liberia: [-10.80, 6.30], sierra_leone: [-13.23, 8.48], guinea: [-13.68, 9.55],
    guinea_bissau: [-15.60, 11.86], gambia: [-16.58, 13.45], senegal: [-17.44, 14.69],
    cape_verde: [-23.51, 14.92], morocco: [-6.84, 34.02], mauritania: [-15.98, 18.09],
    mali: [-8.00, 12.64], algeria: [3.04, 36.75], niger: [2.11, 13.51],
    libya: [13.18, 32.90], tunisia: [10.18, 36.81], egypt: [31.24, 30.04],
    portugal: [-9.14, 38.74], spain: [-3.70, 40.42], france: [2.35, 48.86],
    andorra: [1.52, 42.51], monaco: [7.42, 43.73], ireland: [-6.27, 53.35],
    united_kingdom: [-0.12, 51.51], netherlands: [4.90, 52.37], belgium: [4.35, 50.85],
    luxembourg: [6.13, 49.61], iceland: [-21.90, 64.15], norway: [10.75, 59.91],
    sweden: [18.07, 59.33], finland: [24.94, 60.17], denmark: [12.57, 55.68],
    estonia: [24.75, 59.44], latvia: [24.11, 56.95], lithuania: [25.28, 54.69],
    germany: [13.40, 52.52], switzerland: [7.45, 46.95], austria: [16.37, 48.21],
    liechtenstein: [9.52, 47.14], czech_republic: [14.42, 50.07], slovakia: [17.11, 48.14],
    poland: [21.01, 52.23], hungary: [19.04, 47.50], italy: [12.50, 41.90],
    san_marino: [12.44, 43.94], vatican_city: [12.45, 41.90], slovenia: [14.51, 46.06],
    croatia: [15.98, 45.81], bosnia_and_herzegovina: [18.41, 43.86], montenegro: [19.26, 42.44],
    albania: [19.82, 41.33], north_macedonia: [21.43, 42.00], greece: [23.73, 37.98],
    malta: [14.51, 35.90], romania: [26.10, 44.43], bulgaria: [23.32, 42.70],
    serbia: [20.47, 44.81], kosovo: [21.17, 42.67], moldova: [28.84, 47.01], ukraine: [30.52, 50.45],
    belarus: [27.55, 53.90], turkey: [32.86, 39.93], cyprus: [33.38, 35.19],
    lebanon: [35.50, 33.89], syria: [36.29, 33.51], israel: [35.22, 31.77],
    jordan: [35.93, 31.95], iraq: [44.37, 33.34], kuwait: [47.98, 29.37],
    saudi_arabia: [46.72, 24.69], bahrain: [50.58, 26.23], qatar: [51.53, 25.29],
    united_arab_emirates: [54.37, 24.45], oman: [58.39, 23.59], yemen: [44.21, 15.37],
    georgia: [44.80, 41.69], armenia: [44.51, 40.18], azerbaijan: [49.87, 40.41],
    kazakhstan: [71.43, 51.13], turkmenistan: [58.38, 37.95], uzbekistan: [69.28, 41.31],
    tajikistan: [68.77, 38.56], kyrgyzstan: [74.59, 42.87], afghanistan: [69.17, 34.53],
    pakistan: [73.04, 33.69], india: [77.21, 28.61], nepal: [85.32, 27.72],
    bhutan: [89.64, 27.47], bangladesh: [90.40, 23.73], sri_lanka: [79.86, 6.93],
    maldives: [73.51, 4.17], myanmar: [96.13, 19.76], thailand: [100.50, 13.76],
    laos: [102.63, 17.97], vietnam: [105.85, 21.03], cambodia: [104.92, 11.56],
    malaysia: [101.69, 3.14], singapore: [103.82, 1.35], brunei: [114.94, 4.94],
    indonesia: [106.85, -6.21], philippines: [120.98, 14.60], timor_leste: [125.57, -8.56],
    china: [116.41, 39.90], taiwan: [121.56, 25.03], mongolia: [106.91, 47.92], north_korea: [125.75, 39.02],
    south_korea: [126.98, 37.57], japan: [139.69, 35.68], russia: [37.62, 55.76],
    canada: [-75.70, 45.42], united_states: [-77.04, 38.90], mexico: [-99.13, 19.43],
    guatemala: [-90.53, 14.64], belize: [-88.77, 17.25], honduras: [-87.22, 14.07],
    el_salvador: [-89.19, 13.70], nicaragua: [-86.25, 12.14], costa_rica: [-84.09, 9.93],
    panama: [-79.52, 8.97], cuba: [-82.38, 23.13], haiti: [-72.34, 18.54],
    dominican_republic: [-69.90, 18.47], jamaica: [-76.79, 18.00],
    trinidad_and_tobago: [-61.52, 10.65], barbados: [-59.62, 13.10],
    saint_lucia: [-61.00, 13.91], saint_vincent_and_the_grenadines: [-61.21, 13.16],
    grenada: [-61.74, 12.05], antigua_and_barbuda: [-61.80, 17.12],
    saint_kitts_and_nevis: [-62.72, 17.30], dominica: [-61.37, 15.42],
    bahamas: [-77.34, 25.05], colombia: [-74.07, 4.71], venezuela: [-66.92, 10.49],
    guyana: [-58.15, 6.80], suriname: [-55.17, 5.87], brazil: [-47.93, -15.78],
    ecuador: [-78.50, -0.18], peru: [-77.04, -12.05], bolivia: [-68.15, -16.49],
    chile: [-70.67, -33.45], paraguay: [-57.50, -25.28], argentina: [-58.38, -34.60],
    uruguay: [-56.17, -34.90],
    australia: [149.13, -35.28], papua_new_guinea: [147.15, -6.47],
    solomon_islands: [159.95, -9.43], vanuatu: [168.32, -17.73], fiji: [178.44, -18.14],
    new_zealand: [174.78, -41.29], samoa: [-171.77, -13.83], tonga: [-175.20, -21.21],
    kiribati: [172.98, 1.43], micronesia: [158.16, 6.92], marshall_islands: [171.38, 7.13],
    palau: [134.62, 7.50], nauru: [166.93, -0.52], tuvalu: [179.20, -8.52],
    antarctica: [166.67, -77.85],
};

const LARGEST_CITY_COORDS = {
    eswatini: [31.38, -26.48], south_africa: [28.05, -26.20], tanzania: [39.27, -6.80],
    burundi: [29.35, -3.38], equatorial_guinea: [9.77, 1.86], cameroon: [9.70, 4.05],
    nigeria: [3.38, 6.52], benin: [2.43, 6.37], ivory_coast: [-4.03, 5.36],
    morocco: [-7.58, 33.57], turkey: [28.98, 41.01], syria: [37.16, 36.20],
    united_arab_emirates: [55.27, 25.20], kazakhstan: [76.95, 43.24],
    pakistan: [67.01, 24.86], india: [72.88, 19.08], myanmar: [96.17, 16.87],
    vietnam: [106.63, 10.82], malaysia: [101.69, 3.14], philippines: [121.03, 14.65],
    china: [121.47, 31.23], taiwan: [121.47, 25.01], united_states: [-74.01, 40.71], canada: [-79.38, 43.65],
    brazil: [-46.63, -23.55], ecuador: [-79.90, -2.17], bolivia: [-63.18, -17.79],
    australia: [151.21, -33.87], new_zealand: [174.76, -36.85],
    switzerland: [8.54, 47.38], liechtenstein: [9.51, 47.17], gambia: [-16.68, 13.44],
    trinidad_and_tobago: [-61.42, 10.47], san_marino: [12.50, 43.94],
    malta: [14.44, 35.88], sri_lanka: [79.86, 6.93], micronesia: [151.85, 7.44],
    palau: [134.48, 7.34],
};

const MAP_PREVIEW_COUNTRY_IDS = [
    'canada',
    'united_states',
    'mexico',
    'brazil',
    'france',
    'germany',
    'italy',
    'india',
    'japan',
    'australia',
];

function createPreviewInventory(countryIds = MAP_PREVIEW_COUNTRY_IDS) {
    const inventory = {};
    countryIds.forEach(id => { inventory[id] = 1; });
    return inventory;
}

function createPreviewCollectedAt(countryIds = MAP_PREVIEW_COUNTRY_IDS) {
    const now = Date.now();
    const collectedAt = {};
    countryIds.forEach((id, index) => {
        collectedAt[id] = now - (index + 1) * 86400000;
    });
    return collectedAt;
}

export default function WorldMap({ previewState = null } = {}) {
    const svgRef = useRef(null);
    const zoomRef = useRef(null);
    const projectionRef = useRef(null);
    const pathRef = useRef(null);
    const gRef = useRef(null);
    const infoGroupRef = useRef(null);
    const currentTransformRef = useRef(d3.zoomIdentity);
    const showingInfoForRef = useRef(null);
    const countryBoundsCacheRef = useRef(new Map());
    const zoomFrameRef = useRef(null);
    const zoomIdleTimerRef = useRef(null);

    const storeInventory = useGameStore(s => s.inventory);
    const storeCollectedAt = useGameStore(s => s.collectedAt || {});
    const storeColorMap = useGameStore(s => s.colorMap);
    const storeCountryMastery = useGameStore(s => s.countryMastery || {});
    const storeLevel = useGameStore(s => s.level);
    const storeLevelPoints = useGameStore(s => s.levelPoints);
    const storeLevelUpPoints = useGameStore(s => s.levelUpPoints);
    const upgradeCountryMastery = useGameStore(s => s.upgradeCountryMastery);
    const storeAssignedMapRegion = useGameStore(s => s.mapRegion) || 'INTL';
    const storeMapRegionOverride = useGameStore(s => s.mapRegionOverride);
    const setMapRegionOverride = useGameStore(s => s.setMapRegionOverride);
    const storeAdminMapPreviewFull = useGameStore(s => s.adminMapPreviewFull);
    const setAdminMapPreviewFull = useGameStore(s => s.setAdminMapPreviewFull);
    const resetRegularMap = useGameStore(s => s.resetRegularMap);
    const grantFullCollection = useGameStore(s => s.grantFullCollection);
    const allCountriesBonusClaimed = useGameStore(s => s.allCountriesBonusClaimed);
    const getStandardCollectionProgress = useGameStore(s => s.getStandardCollectionProgress);
    const claimAllCountriesBonus = useGameStore(s => s.claimAllCountriesBonus);
    const currentUid = useGameStore(s => s._uid);
    const storeIsAdmin = useGameStore(s => s.isAdmin());
    const [previewMapRegionOverride, setPreviewMapRegionOverride] = useState(previewState?.mapRegionOverride || null);
    const [previewAdminMapPreviewFull, setPreviewAdminMapPreviewFull] = useState(Boolean(previewState?.adminMapPreviewFull));
    const [previewInventory, setPreviewInventory] = useState(() => createPreviewInventory());
    const [previewCollectedAt, setPreviewCollectedAt] = useState(() => createPreviewCollectedAt());
    const previewCountryMastery = useMemo(() => {
        const mastery = {};
        Object.keys(previewInventory).forEach(id => { mastery[id] = 5; });
        return mastery;
    }, [previewInventory]);
    const [adminPanelCollapsed, setAdminPanelCollapsed] = useState(false);
    const [adminPanelPosition, setAdminPanelPosition] = useState(null);
    const adminPanelDragRef = useRef(null);
    const previewColorMap = useMemo(() => {
        const sample = {};
        Object.keys(previewInventory).forEach(id => {
            sample[id] = getCanonicalCountryColor(id);
        });
        return sample;
    }, [previewInventory]);

    const isPreview = Boolean(previewState?.enabled);
    const inventory = isPreview ? previewInventory : storeInventory;
    const collectedAt = isPreview ? previewCollectedAt : storeCollectedAt;
    const colorMap = isPreview ? previewColorMap : storeColorMap;
    const countryMastery = isPreview ? previewCountryMastery : storeCountryMastery;
    const level = isPreview ? 28 : storeLevel;
    const levelPoints = isPreview ? 1578 : storeLevelPoints;
    const levelUpPoints = isPreview ? 740 : storeLevelUpPoints;
    const assignedMapRegion = isPreview ? (previewState?.assignedMapRegion || 'INTL') : storeAssignedMapRegion;
    const mapRegionOverride = isPreview ? previewMapRegionOverride : storeMapRegionOverride;
    const adminMapPreviewFull = isPreview ? previewAdminMapPreviewFull : storeAdminMapPreviewFull;
    const isAdmin = isPreview || storeIsAdmin;
    const hasCompletionBonusCountry = (inventory[COMPLETION_BONUS_COUNTRY_ID] || 0) > 0;
    const standardCollectionProgress = getStandardCollectionProgress();
    const [completionPackOpen, setCompletionPackOpen] = useState(false);
    const collectedCountries = useMemo(
        () => Object.keys(inventory).filter(id => inventory[id] > 0),
        [inventory]
    );
    const mapRegion = isAdmin ? (mapRegionOverride || assignedMapRegion) : assignedMapRegion;
    const showFullMapPreview = isAdmin && adminMapPreviewFull;
    const regionalCountries = useMemo(
        () => getRegionalCountries(countriesData.countries, mapRegion, {
            includeSpecial: hasCompletionBonusCountry || showFullMapPreview,
        }),
        [hasCompletionBonusCountry, mapRegion, showFullMapPreview]
    );
    const regionalCountryById = useMemo(
        () => new Map(regionalCountries.map(country => [country.id, country])),
        [regionalCountries]
    );
    const visibleCollectedCountries = useMemo(
        () => showFullMapPreview ? regionalCountries.map(country => country.id) : collectedCountries,
        [collectedCountries, regionalCountries, showFullMapPreview]
    );
    const disputedTerritories = DISPUTED_BY_REGION[mapRegion] || DISPUTED_BY_REGION.INTL;
    const disputedAreaOverlays = DISPUTED_AREA_OVERLAYS_BY_REGION[mapRegion] || [];
    const geoJsonIdMap = useMemo(() => getGeoJsonIdMap(mapRegion), [mapRegion]);
    const disputedAreaFeatures = useMemo(
        () => disputedAreaOverlays.map(area => ({
            area,
            feature: area.shape === 'rect' ? null : getAreaFeature(area),
        })),
        [disputedAreaOverlays]
    );
    const renderedGeoFeatures = useMemo(() => {
        const groups = new Map();
        parsedGeoJson.features.forEach(feature => {
            const renderId = geoJsonIdMap[feature.id] || feature.id;
            if (!groups.has(renderId)) groups.set(renderId, []);
            groups.get(renderId).push(feature);
        });

        const merged = Array.from(groups.entries()).map(([renderId, features]) => {
            if (features.length === 1 && features[0].id === renderId) {
                return features[0];
            }
            const coordinates = [];
            features.forEach(feature => {
                if (feature.geometry.type === 'MultiPolygon') {
                    coordinates.push(...feature.geometry.coordinates);
                } else if (feature.geometry.type === 'Polygon') {
                    coordinates.push(feature.geometry.coordinates);
                }
            });
            return {
                type: 'Feature',
                id: renderId,
                properties: { name: features[0].properties?.name || renderId },
                geometry: {
                    type: 'MultiPolygon',
                    coordinates,
                },
            };
        }).filter(Boolean);

        return featureCollection(merged).features;
    }, [geoJsonIdMap]);
    const renderedFeatureById = useMemo(
        () => new Map(renderedGeoFeatures.map(feature => [feature.id, feature])),
        [renderedGeoFeatures]
    );
    const suppressedGlowFeatureIds = useMemo(() => {
        const suppressedRenderIds = new Set();
        disputedAreaFeatures.forEach(({ area }) => {
            (area.cutFrom || []).forEach(countryId => suppressedRenderIds.add(countryId));
        });
        if (!suppressedRenderIds.size) return new Set();
        const suppressed = new Set();
        parsedCoastlinesGeoJson.features.forEach(feature => {
            const featureId = geoJsonIdMap[feature.id] || feature.id;
            if (suppressedRenderIds.has(featureId)) suppressed.add(feature.id);
        });
        return suppressed;
    }, [disputedAreaFeatures, geoJsonIdMap]);

    const [activeInfoCountry, setActiveInfoCountry] = useState(null);

    const handleMapRegionPreview = (regionCode) => {
        if (isPreview) {
            setPreviewMapRegionOverride(regionCode);
            clearOverlayAndSidebar();
            if (svgRef.current && zoomRef.current) {
                d3.select(svgRef.current).transition().duration(250).call(zoomRef.current.transform, d3.zoomIdentity);
            }
            return;
        }
        setMapRegionOverride(regionCode);
        clearOverlayAndSidebar();
        if (svgRef.current && zoomRef.current) {
            d3.select(svgRef.current).transition().duration(250).call(zoomRef.current.transform, d3.zoomIdentity);
        }
    };

    const handleAdminMapModePreview = (fullMap) => {
        if (isPreview) {
            setPreviewAdminMapPreviewFull(fullMap);
            clearOverlayAndSidebar();
            return;
        }
        setAdminMapPreviewFull(fullMap);
        clearOverlayAndSidebar();
    };

    const handleResetRegularMap = async () => {
        if (isPreview) {
            setPreviewInventory(createPreviewInventory());
            setPreviewCollectedAt(createPreviewCollectedAt());
            setPreviewAdminMapPreviewFull(false);
            clearOverlayAndSidebar();
            toast.success('Preview regular map restored');
            return;
        }
        resetRegularMap();
        setAdminMapPreviewFull(false);
        clearOverlayAndSidebar();
        if (currentUid) {
            await saveUserDataNow(currentUid, useGameStore.getState());
        }
        toast.success('Regular map reset');
    };

    const handleCompleteRegularMap = async () => {
        const standardCountries = getRegionalCountries(countriesData.countries, mapRegion);
        if (isPreview) {
            const ids = standardCountries.map(country => country.id);
            setPreviewInventory(createPreviewInventory(ids));
            setPreviewCollectedAt(createPreviewCollectedAt(ids));
            setCompletionPackOpen(true);
            clearOverlayAndSidebar();
            return;
        }
        grantFullCollection();
        if (!hasCompletionBonusCountry && !allCountriesBonusClaimed) {
            setCompletionPackOpen(true);
        }
        clearOverlayAndSidebar();
        if (currentUid) {
            await saveUserDataNow(currentUid, useGameStore.getState());
        }
    };

    const handleAdminPanelPointerDown = (event) => {
        if (event.target.closest('button')) return;
        const panel = event.currentTarget.closest('.admin-map-panel');
        const parent = panel?.parentElement;
        if (!panel || !parent) return;
        const panelRect = panel.getBoundingClientRect();
        const parentRect = parent.getBoundingClientRect();
        adminPanelDragRef.current = {
            pointerId: event.pointerId,
            offsetX: event.clientX - panelRect.left,
            offsetY: event.clientY - panelRect.top,
            parentRect,
            panelWidth: panelRect.width,
            panelHeight: panelRect.height,
        };
        event.currentTarget.setPointerCapture(event.pointerId);
        setAdminPanelPosition({
            x: panelRect.left - parentRect.left,
            y: panelRect.top - parentRect.top,
        });
    };

    const handleAdminPanelPointerMove = (event) => {
        const drag = adminPanelDragRef.current;
        if (!drag || drag.pointerId !== event.pointerId) return;
        const maxX = Math.max(8, drag.parentRect.width - drag.panelWidth - 8);
        const maxY = Math.max(8, drag.parentRect.height - drag.panelHeight - 8);
        const x = Math.min(maxX, Math.max(8, event.clientX - drag.parentRect.left - drag.offsetX));
        const y = Math.min(maxY, Math.max(8, event.clientY - drag.parentRect.top - drag.offsetY));
        setAdminPanelPosition({ x, y });
    };

    const handleAdminPanelPointerUp = (event) => {
        const drag = adminPanelDragRef.current;
        if (drag?.pointerId === event.pointerId) {
            adminPanelDragRef.current = null;
            event.currentTarget.releasePointerCapture(event.pointerId);
        }
    };

    const getProjectedBounds = useCallback((bounds) => {
        const projection = projectionRef.current;
        if (!projection || !bounds) return null;
        const tl = projection(bounds[0]);
        const br = projection(bounds[1]);
        if (!tl || !br) return null;
        return [
            [Math.min(tl[0], br[0]), Math.min(tl[1], br[1])],
            [Math.max(tl[0], br[0]), Math.max(tl[1], br[1])]
        ];
    }, []);

    const getCountryColor = useCallback((countryId) => (
        getRegionalCountryColor(countryId, mapRegion, LIVE_COLOR_OVERRIDES[countryId] || colorMap[countryId] || getCanonicalCountryColor(countryId))
    ), [colorMap, mapRegion]);

    const getSelectedCountryFill = useCallback((countryId) => (
        d3.interpolateRgb(getCountryColor(countryId), '#0b1220')(0.64)
    ), [getCountryColor]);

    const isCountryCollectedNow = useCallback((countryId) => {
        if (!regionalCountryById.has(countryId)) return false;
        if (showFullMapPreview) return true;
        return (inventory[countryId] || 0) > 0;
    }, [inventory, regionalCountryById, showFullMapPreview]);

    const getClaimedAreaBaseFill = useCallback((countryId) => (
        isCountryCollectedNow(countryId) ? getCountryColor(countryId) : '#63736c'
    ), [getCountryColor, isCountryCollectedNow]);

    const getClaimedAreaBaseColor = useCallback((countryId) => (
        isCountryCollectedNow(countryId) ? getCountryColor(countryId) : 'transparent'
    ), [getCountryColor, isCountryCollectedNow]);

    const resetClaimedDisputedStyles = useCallback((svg) => {
        svg.selectAll('.disputed-area-overlay.claimed')
            .style('fill', ({ area }) => getClaimedAreaBaseFill(area.countryId))
            .style('stroke', 'none', 'important')
            .style('stroke-opacity', 0, 'important')
            .style('color', ({ area }) => getClaimedAreaBaseColor(area.countryId))
            .style('filter', null);

        svg.selectAll('.disputed-area-cover')
            .style('fill', ({ area }) => getClaimedAreaBaseFill(area.countryId))
            .style('stroke', ({ area }) => getClaimedAreaBaseFill(area.countryId))
            .style('color', ({ area }) => getClaimedAreaBaseColor(area.countryId))
            .style('filter', null);

        svg.selectAll('.disputed-area-rect-fill')
            .style('stroke', 'none');
    }, [getClaimedAreaBaseColor, getClaimedAreaBaseFill]);

    const applyClaimedDisputedSelectionStyles = useCallback((svg, countryId) => {
        const fill = getSelectedCountryFill(countryId);
        const color = getCountryColor(countryId);

        svg.selectAll(`.disputed-area-claimed-country-${countryId}`)
            .style('fill', fill, 'important')
            .style('stroke', fill, 'important')
            .style('stroke-opacity', 1, 'important')
            .style('color', color);

        svg.selectAll(`.disputed-area-cover-claimed-country-${countryId}`)
            .style('fill', fill, 'important')
            .style('stroke', fill, 'important')
            .style('color', color);

        svg.selectAll(`.disputed-area-glow-claimed-country-${countryId}`)
            .style('opacity', 1, 'important')
            .style('color', color)
            .style('stroke', 'currentColor');
    }, [getCountryColor, getSelectedCountryFill]);

    const applyClaimedDisputedHoverStyles = useCallback((svg, countryId) => {
        const isStillSelected = !svg.select(`.country-path-${countryId}.selected`).empty()
            || !svg.select(`.country-path-${countryId}.active`).empty();

        if (isStillSelected) {
            applyClaimedDisputedSelectionStyles(svg, countryId);
            return;
        }

        if (!isCountryCollectedNow(countryId)) {
            const fill = '#74877e';
            svg.selectAll(`.disputed-area-claimed-country-${countryId}`)
                .style('fill', fill, 'important')
                .style('stroke', 'none', 'important')
                .style('stroke-opacity', 0, 'important')
                .style('color', 'transparent')
                .style('filter', null);

            svg.selectAll(`.disputed-area-cover-claimed-country-${countryId}`)
                .style('fill', fill, 'important')
                .style('stroke', fill, 'important')
                .style('color', 'transparent')
                .style('filter', null);

            svg.selectAll(`.disputed-area-glow-claimed-country-${countryId}`)
                .style('opacity', 0, 'important')
                .style('filter', null);
            return;
        }

        const color = getCountryColor(countryId);

        svg.selectAll(`.disputed-area-claimed-country-${countryId}`)
            .style('fill', color, 'important')
            .style('stroke', 'none', 'important')
            .style('stroke-opacity', 0, 'important')
            .style('color', color)
            .style('filter', 'brightness(1.3)', 'important');

        svg.selectAll(`.disputed-area-cover-claimed-country-${countryId}`)
            .style('fill', color, 'important')
            .style('stroke', color, 'important')
            .style('color', color)
            .style('filter', 'brightness(1.3)', 'important');

        svg.selectAll(`.disputed-area-glow-claimed-country-${countryId}`)
            .style('opacity', 1, 'important')
            .style('filter', `drop-shadow(0 0 10px ${color})`, 'important')
            .style('stroke-width', '2.5px')
            .style('color', color)
            .style('stroke', 'currentColor');
    }, [applyClaimedDisputedSelectionStyles, getCountryColor, isCountryCollectedNow]);

    const clearClaimedDisputedHoverStyles = useCallback((svg, countryId) => {
        const isStillSelected = !svg.select(`.country-path-${countryId}.selected`).empty()
            || !svg.select(`.country-path-${countryId}.active`).empty();

        svg.selectAll(`.disputed-area-claimed-country-${countryId}`)
            .style('fill', getClaimedAreaBaseFill(countryId))
            .style('stroke', 'none', 'important')
            .style('stroke-opacity', 0, 'important')
            .style('color', getClaimedAreaBaseColor(countryId))
            .style('filter', null);

        svg.selectAll(`.disputed-area-cover-claimed-country-${countryId}`)
            .style('fill', getClaimedAreaBaseFill(countryId))
            .style('stroke', getClaimedAreaBaseFill(countryId))
            .style('color', getClaimedAreaBaseColor(countryId))
            .style('filter', null);

        svg.selectAll(`.disputed-area-glow-claimed-country-${countryId}`)
            .style('opacity', 0, 'important')
            .style('filter', 'none', 'important')
            .style('stroke-width', null)
            .style('color', getClaimedAreaBaseColor(countryId))
            .style('stroke', 'currentColor');

        svg.selectAll(`.disputed-area-rect-fill.disputed-area-claimed-country-${countryId}`)
            .style('stroke', 'none');

        if (isStillSelected) applyClaimedDisputedSelectionStyles(svg, countryId);
    }, [applyClaimedDisputedSelectionStyles, getClaimedAreaBaseColor, getClaimedAreaBaseFill]);

    const syncClaimedDisputedInteractionStyles = useCallback((svg) => {
        const countryIds = new Set();
        svg.selectAll('.country-path.hovered, .country-path.selected, .country-path.active')
            .each(d => {
                const id = geoJsonIdMap[d.id] || d.id;
                if (id) countryIds.add(id);
            });

        countryIds.forEach(countryId => {
            const isSelected = !svg.select(`.country-path-${countryId}.selected`).empty()
                || !svg.select(`.country-path-${countryId}.active`).empty();
            if (isSelected) {
                applyClaimedDisputedSelectionStyles(svg, countryId);
            } else {
                applyClaimedDisputedHoverStyles(svg, countryId);
            }
        });
    }, [applyClaimedDisputedHoverStyles, applyClaimedDisputedSelectionStyles, geoJsonIdMap]);

    const getCountryZoomBounds = useCallback((id, feature) => {
        const cacheKey = feature?.id && feature.id !== id ? `${id}:${feature.id}` : id;
        const cached = countryBoundsCacheRef.current.get(cacheKey);
        if (cached) return cached;

        const overrideBounds = COUNTRY_FOCUS_BOUNDS[id];
        if (overrideBounds) {
            const projected = getProjectedBounds(overrideBounds);
            if (projected) {
                countryBoundsCacheRef.current.set(cacheKey, projected);
                return projected;
            }
        }

        let bounds;
        if (feature.geometry.type === 'MultiPolygon' && feature.geometry.coordinates.length > 1) {
            let largestArea = -1;
            let mainlandPoly = null;
            feature.geometry.coordinates.forEach(poly => {
                const subFeature = { type: 'Feature', geometry: { type: 'Polygon', coordinates: poly } };
                const area = d3.geoArea(subFeature);
                if (area > largestArea) {
                    largestArea = area;
                    mainlandPoly = subFeature;
                }
            });
            bounds = pathRef.current.bounds(mainlandPoly);
        } else {
            bounds = pathRef.current.bounds(feature);
        }

        countryBoundsCacheRef.current.set(cacheKey, bounds);
        return bounds;
    }, [getProjectedBounds]);

    const zoomToBounds = useCallback((bounds, maxScale = 80) => {
        if (!bounds || !svgRef.current || !zoomRef.current) return null;
        const svg = d3.select(svgRef.current);
        const width = svgRef.current.clientWidth;
        const height = svgRef.current.clientHeight;
        const shiftX = width > 768 ? 160 : 0;
        const dx = bounds[1][0] - bounds[0][0];
        const dy = bounds[1][1] - bounds[0][1];
        const cx = (bounds[0][0] + bounds[1][0]) / 2;
        const cy = (bounds[0][1] + bounds[1][1]) / 2;
        const scale = 0.85 / Math.max(dx / width, dy / height);
        const clampedScale = Math.max(1, Math.min(maxScale, scale));
        const tx = (width / 2) - shiftX - clampedScale * cx;
        const ty = height / 2 - clampedScale * cy;
        const transform = d3.zoomIdentity.translate(tx, ty).scale(clampedScale);
        const current = currentTransformRef.current;
        const alreadyFocused = Math.abs(current.k - transform.k) / transform.k < 0.04
            && Math.abs(current.x - transform.x) < 18
            && Math.abs(current.y - transform.y) < 18;

        if (alreadyFocused) {
            return { scale: current.k, immediate: true };
        }

        const transition = svg.transition().duration(800).ease(d3.easeCubicInOut)
            .call(zoomRef.current.transform, transform);

        return { scale: clampedScale, transition, immediate: false };
    }, []);

    const clearOverlayAndSidebar = useCallback(() => {
        if (infoGroupRef.current) infoGroupRef.current.selectAll('*').remove();
        showingInfoForRef.current = null;
        setActiveInfoCountry(null);
        if (svgRef.current) {
            const svg = d3.select(svgRef.current);
            svg.selectAll('.country-path.selected').classed('selected', false);
            svg.selectAll('.country-glow-path.selected').classed('selected', false);
            svg.selectAll('.disputed-area-glow-path.selected').classed('selected', false);
            svg.selectAll('.disputed-area-overlay.selected').classed('selected', false);
            svg.selectAll('.disputed-area-cover.selected').classed('selected', false);
            svg.selectAll('.country-path.active').classed('active', false);
            svg.selectAll('.country-glow-path.active').classed('active', false);
            svg.selectAll('.disputed-area-glow-path.active').classed('active', false);
            svg.selectAll('.disputed-area-overlay.active').classed('active', false);
            svg.selectAll('.disputed-area-cover.active').classed('active', false);
            resetClaimedDisputedStyles(svg);
        }
    }, [resetClaimedDisputedStyles]);

    const showInfoOverlay = useCallback((countryId, zoomScale) => {
        if (!infoGroupRef.current || !projectionRef.current) return;
        const infoG = infoGroupRef.current;
        infoG.selectAll('*').remove();
        showingInfoForRef.current = countryId;

        const country = regionalCountryById.get(countryId);
        if (!country) return;

        const projection = projectionRef.current;

        // Target on-screen pixel sizes, then divide by zoomScale to get SVG units.
        // Larger countries (lower zoom) → slightly smaller screen labels to not overwhelm.
        // Smaller countries (higher zoom) → full-size readable labels.
        const area = country.area || 1000;
        let screenBig, screenSmall;
        if (area > 2000000)      { screenBig = 13; screenSmall = 10; }   // Russia, Canada, USA, China, Brazil
        else if (area > 500000)  { screenBig = 14; screenSmall = 11; }   // India, Argentina, Algeria
        else if (area > 100000)  { screenBig = 15; screenSmall = 12; }   // France, Germany, Japan
        else                     { screenBig = 16; screenSmall = 13; }   // Small countries

        const bigFont = screenBig / zoomScale;
        const smallFont = screenSmall / zoomScale;
        const dotR = 5 / zoomScale;
        const smallDotR = 4 / zoomScale;
        const strokeW = 2 / zoomScale;

        // Capital dot
        const capCoords = CAPITAL_COORDS[countryId];
        if (capCoords) {
            const [cx, cy] = projection(capCoords);
            if (cx != null) {
                infoG.append('circle')
                    .attr('cx', cx).attr('cy', cy).attr('r', dotR)
                    .attr('fill', '#ef4444').attr('stroke', 'white').attr('stroke-width', strokeW);
                infoG.append('text')
                    .attr('x', cx + dotR * 1.5).attr('y', cy + bigFont * 0.35)
                    .attr('fill', 'white').attr('font-size', `${bigFont}px`)
                    .attr('font-family', 'Inter, sans-serif').attr('font-weight', '700')
                    .attr('paint-order', 'stroke')
                    .attr('stroke', 'rgba(0,0,0,0.85)').attr('stroke-width', `${strokeW * 1.5}px`)
                    .text(`★ ${country.capital}`);
            }
        }

        // Largest city dot
        if (country.largest_city !== country.capital) {
            const lcCoords = LARGEST_CITY_COORDS[countryId];
            if (lcCoords) {
                const [lx, ly] = projection(lcCoords);
                if (lx != null) {
                    // If capital and largest city are very close, offset the label below
                    let labelDy = smallFont * 0.35;
                    if (capCoords) {
                        const [capX, capY] = projection(capCoords);
                        const dist = Math.sqrt((lx - capX) ** 2 + (ly - capY) ** 2);
                        if (dist < bigFont * 2) {
                            labelDy = smallFont * 0.35 + bigFont * 1.8;
                        }
                    }
                    infoG.append('circle')
                        .attr('cx', lx).attr('cy', ly).attr('r', smallDotR)
                        .attr('fill', '#3b82f6').attr('stroke', 'white').attr('stroke-width', strokeW * 0.8);
                    infoG.append('text')
                        .attr('x', lx + smallDotR * 1.5).attr('y', ly + labelDy)
                        .attr('fill', 'white').attr('font-size', `${smallFont}px`)
                        .attr('font-family', 'Inter, sans-serif').attr('font-weight', '600')
                        .attr('paint-order', 'stroke')
                        .attr('stroke', 'rgba(0,0,0,0.85)').attr('stroke-width', `${strokeW * 1.2}px`)
                        .text(country.largest_city);
                }
            }
        }
    }, []);

    const onCountryClick = useCallback((id, feature) => {
        const country = regionalCountryById.get(id);
        if (!country) return;

        const collectedSet = showFullMapPreview
            ? new Set(regionalCountries.map(country => country.id))
            : new Set(Object.keys(inventory).filter(id => inventory[id] > 0 && regionalCountryById.has(id)));

        if (collectedSet.has(id)) {
            const svg = d3.select(svgRef.current);
            // Clear previous selection, highlight new one
            svg.selectAll('.country-path.selected').classed('selected', false);
            svg.selectAll('.country-glow-path.selected').classed('selected', false);
            svg.selectAll('.disputed-area-glow-path.selected').classed('selected', false);
            svg.selectAll('.disputed-area-overlay.selected').classed('selected', false);
            svg.selectAll('.disputed-area-cover.selected').classed('selected', false);
            svg.selectAll('.country-path.active').classed('active', false);
            svg.selectAll('.country-glow-path.active').classed('active', false);
            svg.selectAll('.disputed-area-glow-path.active').classed('active', false);
            svg.selectAll('.disputed-area-overlay.active').classed('active', false);
            svg.selectAll('.disputed-area-cover.active').classed('active', false);
            resetClaimedDisputedStyles(svg);
            svg.selectAll(`.country-path-${id}`).classed('selected', true);
            svg.selectAll(`.country-glow-path-${id}`).classed('selected', true);
            svg.selectAll(`.disputed-area-glow-claimed-country-${id}`).classed('selected', true);
            svg.selectAll(`.disputed-area-claimed-country-${id}`).classed('selected', true);
            svg.selectAll(`.disputed-area-cover-claimed-country-${id}`).classed('selected', true);
            svg.selectAll(`.country-path-${id}`).classed('active', true);
            svg.selectAll(`.country-glow-path-${id}`).classed('active', true);
            svg.selectAll(`.disputed-area-glow-claimed-country-${id}`).classed('active', true);
            svg.selectAll(`.disputed-area-claimed-country-${id}`).classed('active', true);
            svg.selectAll(`.disputed-area-cover-claimed-country-${id}`).classed('active', true);
            applyClaimedDisputedSelectionStyles(svg, id);

            const bounds = getCountryZoomBounds(id, feature);
            const zoomResult = zoomToBounds(bounds, 80);
            if (!zoomResult) return;
            if (zoomResult.immediate) {
                showInfoOverlay(id, zoomResult.scale);
                setActiveInfoCountry(country);
                return;
            }
            zoomResult.transition.on('end', () => {
                showInfoOverlay(id, zoomResult.scale);
                setActiveInfoCountry(country);
            });
        } else {
            toast.error(`${country.name} is not collected. Find it in the Shop!`, {
                id: 'country-not-collected',
                icon: '🔒',
                duration: 1400,
            });
            setActiveInfoCountry(null);
            if (infoGroupRef.current) infoGroupRef.current.selectAll('*').remove();
        }
    }, [applyClaimedDisputedSelectionStyles, getCountryZoomBounds, inventory, regionalCountries, regionalCountryById, resetClaimedDisputedStyles, showFullMapPreview, showInfoOverlay, zoomToBounds]);

    const onPointClick = useCallback((id) => {
        const country = regionalCountryById.get(id);
        if (!country) return;

        const collectedSet = showFullMapPreview
            ? new Set(regionalCountries.map(country => country.id))
            : new Set(Object.keys(inventory).filter(id => inventory[id] > 0 && regionalCountryById.has(id)));

        if (collectedSet.has(id)) {
            const svg = d3.select(svgRef.current);
            // Clear previous selection, highlight new one
            svg.selectAll('.country-path.selected').classed('selected', false);
            svg.selectAll('.country-glow-path.selected').classed('selected', false);
            svg.selectAll('.disputed-area-glow-path.selected').classed('selected', false);
            svg.selectAll('.disputed-area-overlay.selected').classed('selected', false);
            svg.selectAll('.disputed-area-cover.selected').classed('selected', false);
            svg.selectAll('.country-path.active').classed('active', false);
            svg.selectAll('.country-glow-path.active').classed('active', false);
            svg.selectAll('.disputed-area-glow-path.active').classed('active', false);
            svg.selectAll('.disputed-area-overlay.active').classed('active', false);
            svg.selectAll('.disputed-area-cover.active').classed('active', false);
            resetClaimedDisputedStyles(svg);
            svg.selectAll(`.country-path-${id}`).classed('selected', true);
            svg.selectAll(`.country-glow-path-${id}`).classed('selected', true);
            svg.selectAll(`.disputed-area-glow-claimed-country-${id}`).classed('selected', true);
            svg.selectAll(`.disputed-area-claimed-country-${id}`).classed('selected', true);
            svg.selectAll(`.disputed-area-cover-claimed-country-${id}`).classed('selected', true);
            svg.selectAll(`.country-path-${id}`).classed('active', true);
            svg.selectAll(`.country-glow-path-${id}`).classed('active', true);
            svg.selectAll(`.disputed-area-glow-claimed-country-${id}`).classed('active', true);
            svg.selectAll(`.disputed-area-claimed-country-${id}`).classed('active', true);
            svg.selectAll(`.disputed-area-cover-claimed-country-${id}`).classed('active', true);
            applyClaimedDisputedSelectionStyles(svg, id);

            const bounds = getProjectedBounds(COUNTRY_FOCUS_BOUNDS[id]);
            let zoomResult = null;
            if (bounds) {
                zoomResult = zoomToBounds(bounds, 50);
            } else {
                const coords = CAPITAL_COORDS[id];
                if (!coords) return;
                const width = svgRef.current.clientWidth;
                const height = svgRef.current.clientHeight;
                const [px, py] = projectionRef.current(coords);
                const shiftX = width > 768 ? 160 : 0;
                const scale = 60;
                const tx = (width / 2) - shiftX - scale * px;
                const ty = height / 2 - scale * py;
                const transform = d3.zoomIdentity.translate(tx, ty).scale(scale);
                zoomResult = {
                    scale,
                    transition: svg.transition().duration(800).ease(d3.easeCubicInOut)
                };
                zoomResult.transition
                    .call(zoomRef.current.transform, transform);
            }

            if (!zoomResult) return;
            if (zoomResult.immediate) {
                showInfoOverlay(id, zoomResult.scale);
                setActiveInfoCountry(country);
                return;
            }
            zoomResult.transition.on('end', () => {
                showInfoOverlay(id, zoomResult.scale);
                setActiveInfoCountry(country);
            });
        } else {
            toast.error(`${country.name} is not collected. Find it in the Shop!`, {
                id: 'country-not-collected',
                icon: '🔒',
                duration: 1400,
            });
            setActiveInfoCountry(null);
            if (infoGroupRef.current) infoGroupRef.current.selectAll('*').remove();
        }
    }, [applyClaimedDisputedSelectionStyles, getProjectedBounds, inventory, regionalCountries, regionalCountryById, resetClaimedDisputedStyles, showFullMapPreview, showInfoOverlay, zoomToBounds]);

    const renderMap = useCallback(() => {
        const svg = d3.select(svgRef.current);
        const width = svgRef.current.clientWidth || 800; // Fallback
        const height = svgRef.current.clientHeight || 600;

        svg.selectAll('*').remove();

        const projection = d3.geoNaturalEarth1()
            .rotate([-11, 0])  // Center at 11°E — antimeridian cut at 169°W (empty Pacific)
            .precision(0.1)
            .fitSize([width, height], parsedGeoJson);
        projectionRef.current = projection;

        const path = d3.geoPath().projection(projection).digits(3);
        pathRef.current = path;
        countryBoundsCacheRef.current.clear();

        // Initialize default CSS variables for un-scaled view
        svgRef.current.style.setProperty('--glow-radius', `5px`);
        svgRef.current.style.setProperty('--glow-radius-hover', `10px`);

        // SVG defs for disputed territory stripe pattern
        let defs = svg.select('defs');
        if (defs.empty()) defs = svg.append('defs');
        defs.selectAll('*').remove();
        const pattern = defs.append('pattern')
            .attr('id', 'disputed-stripes')
            .attr('patternUnits', 'userSpaceOnUse')
            .attr('width', 6).attr('height', 6)
            .attr('patternTransform', 'rotate(45)');
        pattern.append('rect').attr('width', 6).attr('height', 6).attr('fill', '#63736c');
        pattern.append('line')
            .attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 6)
            .attr('stroke', 'rgba(250,249,246,0.2)').attr('stroke-width', 2);

        const g = svg.append('g');
        gRef.current = g;

        g.attr('transform', currentTransformRef.current);

        const currentCollected = showFullMapPreview
            ? regionalCountries.map(country => country.id)
            : Object.keys(inventory).filter(id => inventory[id] > 0 && regionalCountryById.has(id));
        const collectedSet = new Set(currentCollected);

        // Ocean & Graticule
        g.append('path').datum({ type: 'Sphere' }).attr('d', path).attr('fill', '#e8dfcc');
        g.append('path').datum(d3.geoGraticule10()).attr('d', path).attr('fill', 'none')
            .attr('stroke', 'rgba(26,26,46,0.12)').attr('stroke-width', 0.5);

        // --- LAYER 1: Background Glows ---
        // Renders specifically computed exterior boundaries (coastlines) to cast outward shadows over the ocean.
        const bgGlowGroup = g.append('g').attr('class', 'bg-glow-group');
        bgGlowGroup.selectAll('.country-glow-path')
            .data(parsedCoastlinesGeoJson.features.filter(feature => !suppressedGlowFeatureIds.has(feature.id)))
            .enter().append('path')
            .attr('class', d => {
                const id = geoJsonIdMap[d.id] || d.id;
                return `country-glow-path country-glow-path-${id} ${collectedSet.has(id) ? 'collected' : 'uncollected'}`;
            })
            .attr('d', path)
            .attr('fill', 'none')
            .style('color', d => {
                const id = geoJsonIdMap[d.id] || d.id;
                return collectedSet.has(id) ? getCountryColor(id) : 'transparent';
            })
            .style('stroke', 'currentColor'); // D3 will use the CSS variables for true styling

        // --- LAYER 2: Foreground Opaque Fills ---
        // Renders all countries. Opaque fills will physically eclipse overlapping inland shadows from Layer 1.
        const fgCountriesGroup = g.append('g').attr('class', 'fg-countries-group');
        fgCountriesGroup.selectAll('.country-path')
            .data(renderedGeoFeatures)
            .enter().append('path')
            .attr('class', d => {
                const countryId = geoJsonIdMap[d.id] || d.id;
                if (disputedTerritories.has(d.id)) return `country-path country-path-${countryId} disputed`;
                if (!regionalCountryById.has(countryId)) return `country-path country-path-${countryId} non-country`;
                const isCollected = collectedSet.has(countryId);
                return `country-path country-path-${countryId} ${isCollected ? 'collected' : 'uncollected'}`;
            })
            .attr('d', path)
            .style('fill', d => {
                if (disputedTerritories.has(d.id)) return 'url(#disputed-stripes)';
                const countryId = geoJsonIdMap[d.id] || d.id;
                if (!regionalCountryById.has(countryId)) return '#63736c';
                return collectedSet.has(countryId) ? getCountryColor(countryId) : '';
            })
            .style('color', d => {
                if (disputedTerritories.has(d.id)) return 'transparent';
                const countryId = geoJsonIdMap[d.id] || d.id;
                if (!regionalCountryById.has(countryId)) return 'transparent';
                return collectedSet.has(countryId) ? getCountryColor(countryId) : 'transparent';
            })
            .style('stroke', d => {
                if (disputedTerritories.has(d.id)) return 'rgba(255,255,255,0.5)';
                const countryId = geoJsonIdMap[d.id] || d.id;
                if (!regionalCountryById.has(countryId)) return 'rgba(26,26,46,0.12)';
                if (countryId === 'cyprus') return 'transparent';
                return collectedSet.has(countryId) ? getCountryColor(countryId) : 'rgba(26,26,46,0.18)';
            })
            .attr('aria-label', d => d.properties?.name || '')
            .on('mouseenter', (event, d) => {
                const id = geoJsonIdMap[d.id] || d.id;
                if (disputedTerritories.has(d.id) || !regionalCountryById.has(id)) return;
                svg.selectAll(`.country-path-${id}`).classed('hovered', true);
                svg.selectAll(`.country-glow-path-${id}`).classed('hovered', true);
                svg.selectAll(`.disputed-area-glow-claimed-country-${id}`).classed('hovered', true);
                svg.selectAll(`.disputed-area-claimed-country-${id}`).classed('hovered', true);
                svg.selectAll(`.disputed-area-cover-claimed-country-${id}`).classed('hovered', true);
                applyClaimedDisputedHoverStyles(svg, id);
                svg.selectAll(`.point-marker-${id} circle:first-child`).attr('r', 6);
            })
            .on('mouseleave', (event, d) => {
                const id = geoJsonIdMap[d.id] || d.id;
                if (disputedTerritories.has(d.id) || !regionalCountryById.has(id)) return;
                svg.selectAll(`.country-path-${id}`).classed('hovered', false);
                svg.selectAll(`.country-glow-path-${id}`).classed('hovered', false);
                svg.selectAll(`.disputed-area-glow-claimed-country-${id}`).classed('hovered', false);
                svg.selectAll(`.disputed-area-claimed-country-${id}`).classed('hovered', false);
                svg.selectAll(`.disputed-area-cover-claimed-country-${id}`).classed('hovered', false);
                clearClaimedDisputedHoverStyles(svg, id);
                const k = currentTransformRef.current.k;
                svg.selectAll(`.point-marker-${id} circle:first-child`).attr('r', Math.max(1, 4 / k));
            })
            .on('click', function (event, d) {
                event.stopPropagation();
                const id = geoJsonIdMap[d.id] || d.id;
                if (disputedTerritories.has(d.id) || !regionalCountryById.has(id)) return;
                onCountryClick(id, d);
            });

        const disputedAreaGroup = g.append('g').attr('class', 'disputed-area-group');

        disputedAreaGroup.selectAll('.disputed-area-glow-path')
            .data(disputedAreaFeatures.filter(({ area }) => area.fill === 'country' && area.shape !== 'rect'))
            .enter().append('path')
            .attr('class', ({ area }) => (
                `disputed-area-glow-path disputed-area-glow-${area.id} disputed-area-glow-claimed-country-${area.countryId}`
            ))
            .attr('d', ({ feature }) => path(feature))
            .attr('fill', 'none')
            .style('color', ({ area }) => (
                collectedSet.has(area.countryId) ? getCountryColor(area.countryId) : 'transparent'
            ))
            .style('stroke', 'currentColor');

        disputedAreaGroup.selectAll('.disputed-area-cover')
            .data(disputedAreaFeatures.filter(({ area }) => area.fill === 'country' && area.shape !== 'rect'))
            .enter().append('path')
            .attr('class', ({ area }) => `disputed-area-cover disputed-area-cover-${area.id} disputed-area-cover-claimed-country-${area.countryId}`)
            .attr('d', ({ area }) => path(getAreaCoverFeature(area)))
            .style('fill', ({ area }) => (
                collectedSet.has(area.countryId) ? getCountryColor(area.countryId) : '#63736c'
            ))
            .style('stroke', ({ area }) => (
                collectedSet.has(area.countryId) ? getCountryColor(area.countryId) : '#63736c'
            ))
            .style('color', ({ area }) => (
                collectedSet.has(area.countryId) ? getCountryColor(area.countryId) : '#63736c'
            ))
            .style('opacity', 1);

        disputedAreaGroup.selectAll('.disputed-area-overlay')
            .data(disputedAreaFeatures.filter(({ area }) => area.shape !== 'rect'))
            .enter().append('path')
            .attr('class', ({ area }) => `disputed-area-overlay disputed-area-overlay-${area.id} ${area.fill === 'country' ? `claimed disputed-area-claimed-country-${area.countryId}` : 'disputed'}`)
            .attr('d', ({ feature }) => path(feature))
            .style('fill', ({ area }) => {
                if (area.fill !== 'country') return 'url(#disputed-stripes)';
                return collectedSet.has(area.countryId) ? getCountryColor(area.countryId) : '#63736c';
            })
            .style('stroke', ({ area }) => {
                if (area.fill !== 'country') return 'rgba(255,255,255,0.7)';
                return 'none';
            })
            .style('stroke-opacity', ({ area }) => area.fill === 'country' ? 0 : 1)
            .style('color', ({ area }) => (
                area.fill === 'country' && collectedSet.has(area.countryId) ? getCountryColor(area.countryId) : 'transparent'
            ))
            .style('opacity', 1)
            .on('mouseenter', (event, { area }) => {
                if (area.fill !== 'country') return;
                svg.selectAll(`.country-path-${area.countryId}`).classed('hovered', true);
                svg.selectAll(`.country-glow-path-${area.countryId}`).classed('hovered', true);
                svg.selectAll(`.disputed-area-glow-claimed-country-${area.countryId}`).classed('hovered', true);
                svg.selectAll(`.disputed-area-claimed-country-${area.countryId}`).classed('hovered', true);
                svg.selectAll(`.disputed-area-cover-claimed-country-${area.countryId}`).classed('hovered', true);
                applyClaimedDisputedHoverStyles(svg, area.countryId);
            })
            .on('mouseleave', (event, { area }) => {
                if (area.fill !== 'country') return;
                svg.selectAll(`.country-path-${area.countryId}`).classed('hovered', false);
                svg.selectAll(`.country-glow-path-${area.countryId}`).classed('hovered', false);
                svg.selectAll(`.disputed-area-glow-claimed-country-${area.countryId}`).classed('hovered', false);
                svg.selectAll(`.disputed-area-claimed-country-${area.countryId}`).classed('hovered', false);
                svg.selectAll(`.disputed-area-cover-claimed-country-${area.countryId}`).classed('hovered', false);
                clearClaimedDisputedHoverStyles(svg, area.countryId);
            })
            .on('click', (event, { area, feature }) => {
                if (area.fill !== 'country') return;
                event.stopPropagation();
                onCountryClick(area.countryId, renderedFeatureById.get(area.countryId) || feature);
            })
            .append('title')
            .text(({ area }) => area.label);

        disputedAreaGroup.selectAll('.disputed-area-rect-fill')
            .data(disputedAreaFeatures.filter(({ area }) => area.fill === 'country' && area.shape === 'rect'))
            .enter().append('rect')
            .attr('class', ({ area }) => `disputed-area-rect-fill disputed-area-overlay claimed disputed-area-claimed-country-${area.countryId}`)
            .attr('x', ({ area }) => {
                const [a, b] = area.rectBounds.map(point => projection(point));
                return Math.min(a[0], b[0]);
            })
            .attr('y', ({ area }) => {
                const [a, b] = area.rectBounds.map(point => projection(point));
                return Math.min(a[1], b[1]);
            })
            .attr('width', ({ area }) => {
                const [a, b] = area.rectBounds.map(point => projection(point));
                return Math.abs(b[0] - a[0]);
            })
            .attr('height', ({ area }) => {
                const [a, b] = area.rectBounds.map(point => projection(point));
                return Math.abs(b[1] - a[1]);
            })
            .style('fill', ({ area }) => (
                collectedSet.has(area.countryId) ? getCountryColor(area.countryId) : '#63736c'
            ))
            .style('stroke', 'none')
            .style('color', ({ area }) => (
                collectedSet.has(area.countryId) ? getCountryColor(area.countryId) : 'transparent'
            ))
            .style('opacity', 1)
            .on('mouseenter', (event, { area }) => {
                svg.selectAll(`.country-path-${area.countryId}`).classed('hovered', true);
                svg.selectAll(`.country-glow-path-${area.countryId}`).classed('hovered', true);
                svg.selectAll(`.disputed-area-glow-claimed-country-${area.countryId}`).classed('hovered', true);
                svg.selectAll(`.disputed-area-claimed-country-${area.countryId}`).classed('hovered', true);
                svg.selectAll(`.disputed-area-cover-claimed-country-${area.countryId}`).classed('hovered', true);
                applyClaimedDisputedHoverStyles(svg, area.countryId);
            })
            .on('mouseleave', (event, { area }) => {
                svg.selectAll(`.country-path-${area.countryId}`).classed('hovered', false);
                svg.selectAll(`.country-glow-path-${area.countryId}`).classed('hovered', false);
                svg.selectAll(`.disputed-area-glow-claimed-country-${area.countryId}`).classed('hovered', false);
                svg.selectAll(`.disputed-area-claimed-country-${area.countryId}`).classed('hovered', false);
                svg.selectAll(`.disputed-area-cover-claimed-country-${area.countryId}`).classed('hovered', false);
                clearClaimedDisputedHoverStyles(svg, area.countryId);
            })
            .on('click', (event, { area }) => {
                event.stopPropagation();
                onCountryClick(area.countryId, renderedFeatureById.get(area.countryId));
            })
            .append('title')
            .text(({ area }) => area.label);

        // Point markers
        const pointGroup = g.append('g').attr('class', 'point-countries');
        POINT_COUNTRIES.forEach(([id, lng, lat]) => {
            const [x, y] = projection([lng, lat]);
            if (x == null) return;
            const isCollected = collectedSet.has(id);
            const country = regionalCountryById.get(id);
            if (!country) return;

            const mg = pointGroup.append('g')
                .attr('class', `point-marker point-marker-${id}`)
                .style('cursor', 'pointer')
                .on('mouseenter', () => {
                    svg.selectAll(`.country-path-${id}`).classed('hovered', true);
                    mg.select('circle:first-child').attr('r', 6);
                })
                .on('mouseleave', () => {
                    svg.selectAll(`.country-path-${id}`).classed('hovered', false);
                    const k = currentTransformRef.current.k;
                    mg.select('circle:first-child').attr('r', Math.max(1, 4 / k));
                })
                .on('click', (event) => {
                    event.stopPropagation();
                    onPointClick(id);
                });

            mg.append('circle').attr('cx', x).attr('cy', y).attr('r', 4)
                .attr('fill', isCollected ? getCountryColor(id) : '#63736c')
                .attr('stroke', isCollected ? 'rgba(250,249,246,0.95)' : 'rgba(26,26,46,0.42)')
                .attr('stroke-width', isCollected ? 1.4 : 0.8);
            mg.append('circle').attr('cx', x).attr('cy', y).attr('r', isCollected ? 2.1 : 1.5)
                .attr('fill', isCollected ? '#faf9f6' : 'rgba(26,26,46,0.52)');
        });

        const infoG = g.append('g').attr('class', 'info-overlay');
        infoGroupRef.current = infoG;

        // Force initial zoomed state
        svg.classed('zoomed-in', currentTransformRef.current.k > 4);

        // Zoom behavior
        const zoom = d3.zoom()
            .scaleExtent([1, 200])
            .translateExtent([[0, 0], [width, height]])
            .on('zoom', (event) => {
                g.attr('transform', event.transform);
                currentTransformRef.current = event.transform;
                const k = event.transform.k;
                svg.classed('is-zooming', true);
                if (zoomIdleTimerRef.current) window.clearTimeout(zoomIdleTimerRef.current);
                zoomIdleTimerRef.current = window.setTimeout(() => {
                    svg.classed('is-zooming', false);
                    syncClaimedDisputedInteractionStyles(svg);
                }, 120);

                // Dynamic compensation for SVG zooming
                if (svgRef.current) {
                    svgRef.current.style.setProperty('--glow-radius', `${5 / k}px`);
                    svgRef.current.style.setProperty('--glow-radius-hover', `${10 / k}px`);
                }

                // Toggle zoomed-in class for fill logic
                svg.classed('zoomed-in', k > 4);
                if (!zoomFrameRef.current) {
                    zoomFrameRef.current = window.requestAnimationFrame(() => {
                        zoomFrameRef.current = null;
                        const scale = currentTransformRef.current.k;
                        // Keep markers size constant on screen
                        pointGroup.selectAll('.point-marker circle:first-child')
                            .attr('r', Math.max(1, 4 / scale));
                        pointGroup.selectAll('.point-marker circle:last-child')
                            .attr('r', Math.max(0.3, 1.5 / scale));

                        // Fade out small-country dots later, and fade the whole marker together.
                        pointGroup.style('opacity', scale > 12 ? Math.max(0, 1 - (scale - 12) / 6) : 1);
                    });
                }

                // If user manually pans or zooms (mouse/touch/wheel), clear labels
                // But NOT during programmatic transitions (which have no direct user event)
                const src = event.sourceEvent;
                if (src && (src.type === 'mousedown' || src.type === 'wheel' || src.type === 'touchstart' || src.type === 'dblclick')) {
                    clearOverlayAndSidebar();
                    syncClaimedDisputedInteractionStyles(svg);
                }
            });

        svg.call(zoom);
        zoomRef.current = zoom;

        svg.on('click', () => {
            clearOverlayAndSidebar();
        });

    }, [applyClaimedDisputedHoverStyles, clearClaimedDisputedHoverStyles, colorMap, disputedAreaFeatures, disputedTerritories, geoJsonIdMap, getCountryColor, inventory, regionalCountries, regionalCountryById, renderedFeatureById, renderedGeoFeatures, showFullMapPreview, suppressedGlowFeatureIds, clearOverlayAndSidebar, onCountryClick, onPointClick, syncClaimedDisputedInteractionStyles]);

    useEffect(() => {
        renderMap();
        const handleResize = () => renderMap();
        window.addEventListener('resize', handleResize);
        return () => {
            window.removeEventListener('resize', handleResize);
            if (zoomFrameRef.current) window.cancelAnimationFrame(zoomFrameRef.current);
            if (zoomIdleTimerRef.current) window.clearTimeout(zoomIdleTimerRef.current);
        };
    }, [renderMap]);

    useEffect(() => {
        if (isPreview) return;
        if (!standardCollectionProgress.complete) return;
        if (hasCompletionBonusCountry || allCountriesBonusClaimed) return;
        setCompletionPackOpen(true);
    }, [allCountriesBonusClaimed, hasCompletionBonusCountry, isPreview, standardCollectionProgress.complete]);

    // Independent effect to toggle active country class without rebuilding the SVG
    useEffect(() => {
        if (!svgRef.current) return;
        const svg = d3.select(svgRef.current);
        svg.selectAll('.country-path').classed('active', false);
        svg.selectAll('.country-glow-path').classed('active', false);
        svg.selectAll('.disputed-area-glow-path').classed('active', false);
        svg.selectAll('.disputed-area-overlay').classed('active', false);
        svg.selectAll('.disputed-area-cover').classed('active', false);
        resetClaimedDisputedStyles(svg);
        if (activeInfoCountry?.id) {
            svg.selectAll(`.country-path-${activeInfoCountry.id}`).classed('active', true);
            svg.selectAll(`.country-glow-path-${activeInfoCountry.id}`).classed('active', true);
            svg.selectAll(`.disputed-area-glow-claimed-country-${activeInfoCountry.id}`).classed('active', true);
            svg.selectAll(`.disputed-area-claimed-country-${activeInfoCountry.id}`).classed('active', true);
            svg.selectAll(`.disputed-area-cover-claimed-country-${activeInfoCountry.id}`).classed('active', true);
            applyClaimedDisputedSelectionStyles(svg, activeInfoCountry.id);
        }
        syncClaimedDisputedInteractionStyles(svg);
    }, [activeInfoCountry, applyClaimedDisputedSelectionStyles, resetClaimedDisputedStyles, syncClaimedDisputedInteractionStyles]);

    const handleZoomIn = () => { d3.select(svgRef.current).transition().duration(300).call(zoomRef.current.scaleBy, 1.5); };
    const handleZoomOut = () => { d3.select(svgRef.current).transition().duration(300).call(zoomRef.current.scaleBy, 0.67); };
    const handleReset = () => {
        clearOverlayAndSidebar();
        d3.select(svgRef.current).transition().duration(500).call(zoomRef.current.transform, d3.zoomIdentity);
    };

    const handleRegionZoom = (idx) => {
        const region = ZOOM_REGIONS[idx];
        if (!region || !projectionRef.current) return;
        clearOverlayAndSidebar();
        const svg = d3.select(svgRef.current);
        const width = svgRef.current.clientWidth;
        const height = svgRef.current.clientHeight;
        const p = projectionRef.current;
        const tl = p(region.bounds[0]);
        const br = p(region.bounds[1]);
        if (!tl || !br) return;
        const bounds = [[Math.min(tl[0], br[0]), Math.min(tl[1], br[1])], [Math.max(tl[0], br[0]), Math.max(tl[1], br[1])]];
        const dx = bounds[1][0] - bounds[0][0];
        const dy = bounds[1][1] - bounds[0][1];
        const cx = (bounds[0][0] + bounds[1][0]) / 2;
        const cy = (bounds[0][1] + bounds[1][1]) / 2;
        const shiftX = width > 768 ? 160 : 0;
        const scale = Math.max(1, Math.min(25, 0.8 / Math.max(dx / width, dy / height)));
        const tx = (width / 2) - shiftX - scale * cx;
        const ty = height / 2 - scale * cy;
        svg.transition().duration(800).ease(d3.easeCubicInOut).call(zoomRef.current.transform, d3.zoomIdentity.translate(tx, ty).scale(scale));
    };

    const handleCompletionPackClose = async () => {
        if (isPreview) {
            const ids = [...new Set([...Object.keys(previewInventory), COMPLETION_BONUS_COUNTRY_ID])];
            setPreviewInventory(createPreviewInventory(ids));
            setPreviewCollectedAt(createPreviewCollectedAt(ids));
            setCompletionPackOpen(false);
            return;
        }
        const result = claimAllCountriesBonus();
        setCompletionPackOpen(false);
        if (result) {
            toast.success('Antarctica added to your collection', {
                id: 'antarctica-bonus',
                icon: '🏔️',
                duration: 1800,
            });
            if (currentUid) {
                await saveUserDataNow(currentUid, useGameStore.getState());
            }
        }
    };

    const completionPackResult = {
        type: 'country',
        countryId: COMPLETION_BONUS_COUNTRY_ID,
        name: 'Antarctica',
        flag: '🏔️',
        isDuplicate: false,
        special: true,
    };

    const activeInfoCollected = activeInfoCountry ? (inventory[activeInfoCountry.id] || 0) > 0 : false;
    const activeInfoMasteryLevel = activeInfoCountry
        ? getCountryMasteryLevel(countryMastery, activeInfoCountry.id, inventory)
        : 0;
    const activeInfoNextMasteryLevel = activeInfoMasteryLevel + 1;
    const activeInfoMasteryCost = COUNTRY_MASTERY_COSTS[activeInfoNextMasteryLevel];
    const canUpgradeActiveCountry = activeInfoCollected && activeInfoMasteryCost && levelUpPoints >= activeInfoMasteryCost;
    const handleActiveCountryMasteryUpgrade = () => {
        if (!activeInfoCountry || isPreview) return;
        const upgraded = upgradeCountryMastery(activeInfoCountry.id);
        if (upgraded) {
            toast.success(`${activeInfoCountry.name} reached Level ${activeInfoNextMasteryLevel}`, {
                icon: '⬆️',
                duration: 1400,
            });
        } else {
            toast.error('Not enough Level Up Points.');
        }
    };

    return (
        <div className="map-container" style={{ display: 'flex' }}>
            <div style={{ position: 'relative', flex: 1, height: '100%', overflow: 'hidden' }}>
                <svg ref={svgRef} />

                <div className="dashboard-stats">
                    <div className="dash-stat">
                        🌍 <strong>{visibleCollectedCountries.filter(id => regionalCountryById.has(id)).length}</strong> / {regionalCountries.length}
                    </div>
                    <div className="dash-stat level-stat">
                        <span>⭐ Lv.{level}</span>
                        <div className="level-progress-bar">
                            <div className="level-progress-fill" style={{ width: `${(levelPoints / lpRequiredForLevel(level)) * 100}%` }} />
                        </div>
                        <span className="level-progress-text">{levelPoints}/{lpRequiredForLevel(level)}</span>
                    </div>
                </div>

                {isAdmin && (
                    <div
                        className={`admin-map-panel ${adminPanelCollapsed ? 'collapsed' : ''}`}
                        style={adminPanelPosition ? {
                            left: `${adminPanelPosition.x}px`,
                            top: `${adminPanelPosition.y}px`,
                            right: 'auto',
                            bottom: 'auto',
                        } : undefined}
                    >
                        <div
                            className="admin-map-panel-header"
                            onPointerDown={handleAdminPanelPointerDown}
                            onPointerMove={handleAdminPanelPointerMove}
                            onPointerUp={handleAdminPanelPointerUp}
                            onPointerCancel={handleAdminPanelPointerUp}
                        >
                            <span>Admin map view</span>
                            <div className="admin-map-panel-actions">
                                <strong>{mapRegion}</strong>
                                <button
                                    type="button"
                                    className="admin-map-panel-toggle"
                                    onClick={() => setAdminPanelCollapsed(value => !value)}
                                    aria-label={adminPanelCollapsed ? 'Expand admin panel' : 'Minimize admin panel'}
                                    title={adminPanelCollapsed ? 'Expand' : 'Minimize'}
                                >
                                    {adminPanelCollapsed ? <Plus size={14} strokeWidth={2.6} /> : <Minus size={14} strokeWidth={2.6} />}
                                </button>
                            </div>
                        </div>
                        {!adminPanelCollapsed && (
                            <div className="admin-map-panel-body">
                                <div className="admin-map-options" role="group" aria-label="Map version preview">
                                    {MAP_REGION_OPTIONS.map(region => (
                                        <button
                                            key={region.code}
                                            className={`admin-map-option ${mapRegion === region.code ? 'active' : ''}`}
                                            onClick={() => handleMapRegionPreview(region.code)}
                                            title={MAP_REGION_NOTES[region.code]}
                                        >
                                            {region.label}
                                        </button>
                                    ))}
                                </div>
                                <div className="admin-map-mode" role="group" aria-label="Collection preview">
                                    <button
                                        className={`admin-map-mode-option ${!showFullMapPreview ? 'active' : ''}`}
                                        onClick={() => handleAdminMapModePreview(false)}
                                    >
                                        Regular map
                                    </button>
                                    <button
                                        className={`admin-map-mode-option ${showFullMapPreview ? 'active' : ''}`}
                                        onClick={() => handleAdminMapModePreview(true)}
                                    >
                                        Full map
                                    </button>
                                </div>
                                <button className="admin-map-reset" onClick={handleCompleteRegularMap}>
                                    Complete regular map
                                </button>
                                <button className="admin-map-reset" onClick={handleResetRegularMap}>
                                    Reset regular map
                                </button>
                                <div className="admin-map-note">{MAP_REGION_NOTES[mapRegion]}</div>
                                <div className="admin-map-assigned">Detected IP map: {assignedMapRegion}</div>
                            </div>
                        )}
                    </div>
                )}

                <div className="region-zoom-bar">
                    {ZOOM_REGIONS.map((r, i) => (
                        <button key={r.name} className="region-zoom-btn" onClick={() => handleRegionZoom(i)}>
                            {r.name}
                        </button>
                    ))}
                </div>

                <div className="map-controls">
                    <button className="map-control-btn" onClick={handleZoomIn} title="Zoom In" aria-label="Zoom in"><Plus size={18} strokeWidth={2.6} /></button>
                    <button className="map-control-btn" onClick={handleZoomOut} title="Zoom Out" aria-label="Zoom out"><Minus size={18} strokeWidth={2.6} /></button>
                    <button className="map-control-btn" onClick={handleReset} title="Reset View" aria-label="Reset view"><Home size={17} strokeWidth={2.5} /></button>
                </div>
            </div>

            {activeInfoCountry && (
                <div className="info-sidebar">
                    <button className="info-close-btn" onClick={clearOverlayAndSidebar} aria-label="Close country details">
                        <X size={17} strokeWidth={2.5} />
                    </button>
                    <div className="info-sidebar-flag">{activeInfoCountry.flag}</div>
                    <h2 className="info-sidebar-name">{activeInfoCountry.name}</h2>
                    <div className="info-sidebar-region">{activeInfoCountry.region}</div>
                    {activeInfoCollected && (
                        <div className="mastery-card">
                            <div>
                                <span className="info-label">Country Mastery</span>
                                <strong>Level {activeInfoMasteryLevel} / 5</strong>
                            </div>
                            {activeInfoMasteryCost ? (
                                <button
                                    className="mastery-upgrade-btn"
                                    disabled={!canUpgradeActiveCountry || isPreview}
                                    onClick={handleActiveCountryMasteryUpgrade}
                                >
                                    ⬆️ Level {activeInfoNextMasteryLevel} · {activeInfoMasteryCost.toLocaleString()}
                                </button>
                            ) : (
                                <span className="mastery-max-badge">Max</span>
                            )}
                        </div>
                    )}

                    <div className="info-grid">
                        <div className="info-box">
                            <span className="info-label">Date Collected</span>
                            <span className="info-value">
                                {activeInfoCollected
                                    ? formatCollectedDate(collectedAt[activeInfoCountry.id])
                                    : 'Preview only'}
                            </span>
                        </div>
                        <div className="info-box">
                            <span className="info-label">Capital</span>
                            <span className="info-value">{formatLockedValue(activeInfoCountry.capital, activeInfoMasteryLevel >= 2)}</span>
                        </div>
                        {activeInfoCountry.capital !== activeInfoCountry.largest_city && (
                            <div className="info-box">
                                <span className="info-label">Largest City</span>
                                <span className="info-value">{formatLockedValue(activeInfoCountry.largest_city, activeInfoMasteryLevel >= 2)}</span>
                            </div>
                        )}
                        <div className="info-box">
                            <span className="info-label">Population</span>
                            <span className="info-value">
                                {formatLockedValue(
                                    activeInfoCountry.population >= 1e6 ? `${(activeInfoCountry.population / 1e6).toFixed(1)}M` : activeInfoCountry.population.toLocaleString(),
                                    activeInfoMasteryLevel >= 3,
                                )}
                            </span>
                        </div>
                        <div className="info-box">
                            <span className="info-label">Area</span>
                            <span className="info-value">
                                {formatLockedValue(
                                    activeInfoCountry.area >= 1000 ? `${(activeInfoCountry.area / 1000).toFixed(0)}K km²` : `${activeInfoCountry.area} km²`,
                                    activeInfoMasteryLevel >= 4,
                                )}
                            </span>
                        </div>
                        <div className="info-box">
                            <span className="info-label">Code</span>
                            <span className="info-value">{formatLockedValue(activeInfoCountry.alpha2, activeInfoMasteryLevel >= 5)}</span>
                        </div>
                    </div>
                </div>
            )}

            {completionPackOpen && (
                <PackOpening
                    result={completionPackResult}
                    packName="All Countries Collected"
                    onClose={handleCompletionPackClose}
                />
            )}
        </div>
    );
}
