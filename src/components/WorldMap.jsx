import { useRef, useEffect, useCallback, useState, useMemo } from 'react';
import * as d3 from 'd3';
import { featureCollection } from '@turf/turf';
import useGameStore, { countriesData, lpRequiredForLevel } from '../store/gameStore';
import worldGeoJson from '../data/world.geojson?raw';
import coastlinesGeoJsonRaw from '../data/coastlines.geojson?raw';
import toast from 'react-hot-toast';

const parsedGeoJson = JSON.parse(worldGeoJson);
const parsedCoastlinesGeoJson = JSON.parse(coastlinesGeoJsonRaw);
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

// Base GeoJSON ID fixes (always applied)
const GEOJSON_ID_MAP_BASE = {
    'guinea-bissau': 'guinea_bissau',
    'timor-leste': 'timor_leste',
    'marshall_is': 'marshall_islands',
    'n._cyprus': 'cyprus',
    'cyprus_un_buffer_zone': 'cyprus',
    'akrotiri': 'cyprus',
    'dhekelia': 'cyprus',
};

// Region-specific ID overrides — merge territories into parent countries
// For regions that don't recognize certain states, remap their GeoJSON id
// to the parent country so they render as part of it.
const GEOJSON_ID_MAP_BY_REGION = {
    INTL:  {},  // Kosovo + Taiwan independent
    CN:    { 'taiwan': 'china', 'kosovo': 'serbia' },
    IN:    {},
    RU:    { 'kosovo': 'serbia' },
    JP_KR: {},
    AR:    {},
};

// Disputed territories per map region — dashed border + diagonal stripe fill
const DISPUTED_BY_REGION = {
    INTL:  new Set(['siachen_glacier']),
    CN:    new Set(['siachen_glacier']),
    IN:    new Set(['siachen_glacier']),
    RU:    new Set(['siachen_glacier']),
    JP_KR: new Set(['siachen_glacier']),
    AR:    new Set(['siachen_glacier']),
};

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

const MERGED_RENDER_FEATURE_IDS = {
    cyprus: new Set(['cyprus', 'cyprus_un_buffer_zone', 'akrotiri', 'dhekelia', 'n._cyprus']),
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

export default function WorldMap() {
    const svgRef = useRef(null);
    const zoomRef = useRef(null);
    const projectionRef = useRef(null);
    const pathRef = useRef(null);
    const gRef = useRef(null);
    const infoGroupRef = useRef(null);
    const currentTransformRef = useRef(d3.zoomIdentity);
    const showingInfoForRef = useRef(null);

    const inventory = useGameStore(s => s.inventory);
    const collectedCountries = useMemo(
        () => Object.keys(inventory).filter(id => inventory[id] > 0),
        [inventory]
    );
    const colorMap = useGameStore(s => s.colorMap);
    const level = useGameStore(s => s.level);
    const levelPoints = useGameStore(s => s.levelPoints);
    const mapRegion = useGameStore(s => s.mapRegion) || 'INTL';
    const disputedTerritories = DISPUTED_BY_REGION[mapRegion] || DISPUTED_BY_REGION.INTL;
    const geoJsonIdMap = useMemo(() => ({
        ...GEOJSON_ID_MAP_BASE,
        ...(GEOJSON_ID_MAP_BY_REGION[mapRegion] || {}),
    }), [mapRegion]);
    const renderedGeoFeatures = useMemo(() => {
        const consumed = new Set();
        const merged = [];

        Object.entries(MERGED_RENDER_FEATURE_IDS).forEach(([countryId, sourceIds]) => {
            const matching = parsedGeoJson.features.filter(feature => sourceIds.has(feature.id));
            if (matching.length === 0) return;

            matching.forEach(feature => consumed.add(feature.id));

            const coordinates = [];
            matching.forEach(feature => {
                if (feature.geometry.type === 'MultiPolygon') {
                    coordinates.push(...feature.geometry.coordinates);
                } else if (feature.geometry.type === 'Polygon') {
                    coordinates.push(feature.geometry.coordinates);
                }
            });

            if (coordinates.length > 0) {
                merged.push({
                    type: 'Feature',
                    id: countryId,
                    properties: { name: matching[0].properties?.name || countryId },
                    geometry: {
                        type: 'MultiPolygon',
                        coordinates,
                    },
                });
            }
        });

        parsedGeoJson.features.forEach(feature => {
            if (!consumed.has(feature.id)) merged.push(feature);
        });

        return featureCollection(merged).features;
    }, []);

    const [activeInfoCountry, setActiveInfoCountry] = useState(null);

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

    const getCountryZoomBounds = useCallback((id, feature) => {
        const overrideBounds = COUNTRY_FOCUS_BOUNDS[id];
        if (overrideBounds) {
            const projected = getProjectedBounds(overrideBounds);
            if (projected) return projected;
        }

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
            return pathRef.current.bounds(mainlandPoly);
        }

        return pathRef.current.bounds(feature);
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

        const transition = svg.transition().duration(800).ease(d3.easeCubicInOut)
            .call(zoomRef.current.transform, transform);

        return { scale: clampedScale, transition };
    }, []);

    const clearOverlayAndSidebar = useCallback(() => {
        if (infoGroupRef.current) infoGroupRef.current.selectAll('*').remove();
        showingInfoForRef.current = null;
        setActiveInfoCountry(null);
        if (svgRef.current) {
            d3.select(svgRef.current).selectAll('.country-path.selected').classed('selected', false);
        }
    }, []);

    const showInfoOverlay = useCallback((countryId, zoomScale) => {
        if (!infoGroupRef.current || !projectionRef.current) return;
        const infoG = infoGroupRef.current;
        infoG.selectAll('*').remove();
        showingInfoForRef.current = countryId;

        const country = countriesData.countries.find(c => c.id === countryId);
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
        const country = countriesData.countries.find(c => c.id === id);
        if (!country) return;

        const collectedSet = new Set(Object.keys(useGameStore.getState().inventory || {}).filter(id => useGameStore.getState().inventory[id] > 0));

        if (collectedSet.has(id)) {
            const svg = d3.select(svgRef.current);
            // Clear previous selection, highlight new one
            svg.selectAll('.country-path.selected').classed('selected', false);
            svg.selectAll(`.country-path-${id}`).classed('selected', true);

            const bounds = getCountryZoomBounds(id, feature);
            const zoomResult = zoomToBounds(bounds, 80);
            if (!zoomResult) return;
            zoomResult.transition.on('end', () => {
                showInfoOverlay(id, zoomResult.scale);
                setActiveInfoCountry(country);
            });
        } else {
            toast.error(`${country.name} is not collected. Find it in the Shop!`, {
                icon: '🔒'
            });
            setActiveInfoCountry(null);
            if (infoGroupRef.current) infoGroupRef.current.selectAll('*').remove();
        }
    }, [showInfoOverlay]);

    const onPointClick = useCallback((id) => {
        const country = countriesData.countries.find(c => c.id === id);
        if (!country) return;

        const collectedSet = new Set(Object.keys(useGameStore.getState().inventory || {}).filter(id => useGameStore.getState().inventory[id] > 0));

        if (collectedSet.has(id)) {
            const svg = d3.select(svgRef.current);
            // Clear previous selection, highlight new one
            svg.selectAll('.country-path.selected').classed('selected', false);
            svg.selectAll(`.country-path-${id}`).classed('selected', true);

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
            zoomResult.transition.on('end', () => {
                showInfoOverlay(id, zoomResult.scale);
                setActiveInfoCountry(country);
            });
        } else {
            toast.error(`${country.name} is not collected. Find it in the Shop!`, {
                icon: '🔒'
            });
            setActiveInfoCountry(null);
            if (infoGroupRef.current) infoGroupRef.current.selectAll('*').remove();
        }
    }, [showInfoOverlay]);

    const renderMap = useCallback(() => {
        const svg = d3.select(svgRef.current);
        const width = svgRef.current.clientWidth || 800; // Fallback
        const height = svgRef.current.clientHeight || 600;

        svg.selectAll('*').remove();

        const projection = d3.geoNaturalEarth1()
            .rotate([-11, 0])  // Center at 11°E — antimeridian cut at 169°W (empty Pacific)
            .fitSize([width, height], parsedGeoJson);
        projectionRef.current = projection;

        const path = d3.geoPath().projection(projection);
        pathRef.current = path;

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
        pattern.append('rect').attr('width', 6).attr('height', 6).attr('fill', '#1e2a45');
        pattern.append('line')
            .attr('x1', 0).attr('y1', 0).attr('x2', 0).attr('y2', 6)
            .attr('stroke', 'rgba(255,255,255,0.15)').attr('stroke-width', 2);

        const g = svg.append('g');
        gRef.current = g;

        g.attr('transform', currentTransformRef.current);

        const currentInventory = useGameStore.getState().inventory || {};
        const currentCollected = Object.keys(currentInventory).filter(id => currentInventory[id] > 0);
        const collectedSet = new Set(currentCollected);

        // Ocean & Graticule
        g.append('path').datum({ type: 'Sphere' }).attr('d', path).attr('fill', '#0d1520');
        g.append('path').datum(d3.geoGraticule10()).attr('d', path).attr('fill', 'none')
            .attr('stroke', 'rgba(255,255,255,0.03)').attr('stroke-width', 0.5);

        // --- LAYER 1: Background Glows ---
        // Renders specifically computed exterior boundaries (coastlines) to cast outward shadows over the ocean.
        const bgGlowGroup = g.append('g').attr('class', 'bg-glow-group');
        bgGlowGroup.selectAll('.country-glow-path')
            .data(parsedCoastlinesGeoJson.features)
            .enter().append('path')
            .attr('class', d => {
                const id = geoJsonIdMap[d.id] || d.id;
                return `country-glow-path country-glow-path-${id} ${collectedSet.has(id) ? 'collected' : 'uncollected'}`;
            })
            .attr('d', path)
            .attr('fill', 'none')
            .style('color', d => {
                const id = geoJsonIdMap[d.id] || d.id;
                return collectedSet.has(id) ? (colorMap[id] || '#4FC3F7') : 'transparent';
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
                const isCollected = collectedSet.has(countryId);
                return `country-path country-path-${countryId} ${isCollected ? 'collected' : 'uncollected'}`;
            })
            .attr('d', path)
            .style('fill', d => {
                if (disputedTerritories.has(d.id)) return 'url(#disputed-stripes)';
                const countryId = geoJsonIdMap[d.id] || d.id;
                return collectedSet.has(countryId) ? (colorMap[countryId] || '#4FC3F7') : '';
            })
            .style('color', d => {
                const countryId = geoJsonIdMap[d.id] || d.id;
                return collectedSet.has(countryId) ? (colorMap[countryId] || '#4FC3F7') : 'transparent';
            })
            .style('stroke', d => {
                if (disputedTerritories.has(d.id)) return 'rgba(255,255,255,0.5)';
                const countryId = geoJsonIdMap[d.id] || d.id;
                if (countryId === 'cyprus') return 'transparent';
                return collectedSet.has(countryId) ? (colorMap[countryId] || '#4FC3F7') : '';
            })
            .attr('aria-label', d => d.properties?.name || '')
            .on('mouseenter', (event, d) => {
                const id = geoJsonIdMap[d.id] || d.id;
                svg.selectAll(`.country-path-${id}`).classed('hovered', true);
                svg.selectAll(`.country-glow-path-${id}`).classed('hovered', true);
                svg.selectAll(`.point-marker-${id} circle:first-child`).attr('r', 6);
            })
            .on('mouseleave', (event, d) => {
                const id = geoJsonIdMap[d.id] || d.id;
                svg.selectAll(`.country-path-${id}`).classed('hovered', false);
                svg.selectAll(`.country-glow-path-${id}`).classed('hovered', false);
                const k = currentTransformRef.current.k;
                svg.selectAll(`.point-marker-${id} circle:first-child`).attr('r', Math.max(1, 4 / k));
            })
            .on('click', function (event, d) {
                event.stopPropagation();
                const id = geoJsonIdMap[d.id] || d.id;
                onCountryClick(id, d);
            });

        // Point markers
        const pointGroup = g.append('g').attr('class', 'point-countries');
        POINT_COUNTRIES.forEach(([id, lng, lat]) => {
            const [x, y] = projection([lng, lat]);
            if (x == null) return;
            const isCollected = collectedSet.has(id);
            const country = countriesData.countries.find(c => c.id === id);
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
                .attr('fill', isCollected ? (colorMap[id] || '#4FC3F7') : '#2a3040')
                .attr('stroke', isCollected ? 'rgba(255,255,255,0.95)' : 'rgba(255,255,255,0.3)')
                .attr('stroke-width', isCollected ? 1.4 : 0.8);
            mg.append('circle').attr('cx', x).attr('cy', y).attr('r', isCollected ? 2.1 : 1.5)
                .attr('fill', isCollected ? 'white' : 'rgba(255,255,255,0.3)');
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

                // Dynamic compensation for SVG zooming
                if (svgRef.current) {
                    svgRef.current.style.setProperty('--glow-radius', `${5 / k}px`);
                    svgRef.current.style.setProperty('--glow-radius-hover', `${10 / k}px`);
                }

                // Toggle zoomed-in class for fill logic
                svg.classed('zoomed-in', k > 4);
                // Keep markers size constant on screen
                pointGroup.selectAll('.point-marker circle:first-child')
                    .attr('r', Math.max(1, 4 / k));
                pointGroup.selectAll('.point-marker circle:last-child')
                    .attr('r', Math.max(0.3, 1.5 / k));

                // Fade out small-country dots later, and fade the whole marker together.
                pointGroup.style('opacity', k > 12 ? Math.max(0, 1 - (k - 12) / 6) : 1);

                // If user manually pans or zooms (mouse/touch/wheel), clear labels
                // But NOT during programmatic transitions (which have no direct user event)
                const src = event.sourceEvent;
                if (src && (src.type === 'mousedown' || src.type === 'wheel' || src.type === 'touchstart' || src.type === 'dblclick')) {
                    clearOverlayAndSidebar();
                }
            });

        svg.call(zoom);
        zoomRef.current = zoom;

        svg.on('click', () => {
            clearOverlayAndSidebar();
        });

    }, [colorMap, disputedTerritories, geoJsonIdMap, clearOverlayAndSidebar, onCountryClick, onPointClick]);

    useEffect(() => {
        renderMap();
        const handleResize = () => renderMap();
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [renderMap]);

    // Independent effect to toggle active country class without rebuilding the SVG
    useEffect(() => {
        if (!svgRef.current) return;
        const svg = d3.select(svgRef.current);
        svg.selectAll('.country-path').classed('active', false);
        if (activeInfoCountry?.id) {
            svg.selectAll(`.country-path-${activeInfoCountry.id}`).classed('active', true);
        }
    }, [activeInfoCountry]);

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

    return (
        <div className="map-container" style={{ display: 'flex' }}>
            <div style={{ position: 'relative', flex: 1, height: '100%', overflow: 'hidden' }}>
                <svg ref={svgRef} />

                <div className="dashboard-stats">
                    <div className="dash-stat">
                        🌍 <strong>{collectedCountries.length}</strong> / {countriesData.countries.length}
                    </div>
                    <div className="dash-stat level-stat">
                        <span>⭐ Lv.{level}</span>
                        <div className="level-progress-bar">
                            <div className="level-progress-fill" style={{ width: `${(levelPoints / lpRequiredForLevel(level)) * 100}%` }} />
                        </div>
                        <span className="level-progress-text">{levelPoints}/{lpRequiredForLevel(level)}</span>
                    </div>
                </div>

                <div className="region-zoom-bar">
                    {ZOOM_REGIONS.map((r, i) => (
                        <button key={r.name} className="region-zoom-btn" onClick={() => handleRegionZoom(i)}>
                            {r.name}
                        </button>
                    ))}
                </div>

                <div className="map-controls">
                    <button className="map-control-btn" onClick={handleZoomIn} title="Zoom In">+</button>
                    <button className="map-control-btn" onClick={handleZoomOut} title="Zoom Out">−</button>
                    <button className="map-control-btn" onClick={handleReset} title="Reset View">⌂</button>
                </div>
            </div>

            {activeInfoCountry && (
                <div className="info-sidebar">
                    <button className="info-close-btn" onClick={clearOverlayAndSidebar}>✕</button>
                    <div className="info-sidebar-flag">{activeInfoCountry.flag}</div>
                    <h2 className="info-sidebar-name">{activeInfoCountry.name}</h2>
                    <div className="info-sidebar-region">{activeInfoCountry.region}</div>

                    <div className="info-grid">
                        <div className="info-box">
                            <span className="info-label">Capital</span>
                            <span className="info-value">{activeInfoCountry.capital}</span>
                        </div>
                        {activeInfoCountry.capital !== activeInfoCountry.largest_city && (
                            <div className="info-box">
                                <span className="info-label">Largest City</span>
                                <span className="info-value">{activeInfoCountry.largest_city}</span>
                            </div>
                        )}
                        <div className="info-box">
                            <span className="info-label">Population</span>
                            <span className="info-value">{activeInfoCountry.population >= 1e6 ? `${(activeInfoCountry.population / 1e6).toFixed(1)}M` : activeInfoCountry.population.toLocaleString()}</span>
                        </div>
                        <div className="info-box">
                            <span className="info-label">Area</span>
                            <span className="info-value">{activeInfoCountry.area >= 1000 ? `${(activeInfoCountry.area / 1000).toFixed(0)}K km²` : `${activeInfoCountry.area} km²`}</span>
                        </div>
                        <div className="info-box">
                            <span className="info-label">Code</span>
                            <span className="info-value">{activeInfoCountry.alpha2}</span>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
