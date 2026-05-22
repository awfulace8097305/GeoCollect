import fs from 'fs';
import * as topojson from 'topojson-client';
import * as turf from '@turf/turf';
import * as d3 from 'd3-geo';

// Use 10m high-res data for ALL countries
const USE_HIGHRES_FOR_ALL = true;

const SAFE_MICROSTATES = [
    'antigua_and_barbuda', 'bahamas', 'barbados', 'dominica', 'dominican_republic',
    'grenada', 'haiti', 'jamaica', 'saint_kitts_and_nevis', 'saint_lucia',
    'saint_vincent_and_the_grenadines', 'trinidad_and_tobago',
    'comoros', 'madagascar', 'maldives', 'mauritius', 'seychelles',
    'sao_tome_and_principe', 'cape_verde', 'malta', 'bahrain', 'singapore',
    'san_marino', 'vatican_city', 'monaco', 'liechtenstein', 'andorra',
    'kiribati', 'samoa', 'tonga', 'tuvalu', 'micronesia', 'marshall_islands',
    'palau', 'nauru',
];

const NAME_MAP = {
    'São Tomé and Principe': 'sao_tome_and_principe',
    'Cape Verde': 'cape_verde',
    'Cabo Verde': 'cape_verde',
    'Antigua and Barb.': 'antigua_and_barbuda',
    'Antigua and Barbuda': 'antigua_and_barbuda',
    'St. Vin. and Gren.': 'saint_vincent_and_the_grenadines',
    'Saint Vincent and the Grenadines': 'saint_vincent_and_the_grenadines',
    'St. Kitts and Nevis': 'saint_kitts_and_nevis',
    'Saint Kitts and Nevis': 'saint_kitts_and_nevis',
    'Vatican': 'vatican_city',
    'Holy See': 'vatican_city',
    'Dominican Rep.': 'dominican_republic',
    'Dominican Republic': 'dominican_republic'
};

const mapTranslations = {
    "United States of America": "United States",
    "Dem. Rep. Congo": "DR Congo",
    "Congo": "Congo",
    "Central African Rep.": "Central African Republic",
    "Eq. Guinea": "Equatorial Guinea",
    "Côte d'Ivoire": "Ivory Coast",
    "W. Sahara": "Western Sahara",
    "Somaliland": "Somalia",
    "Hong Kong": "China",
    "Macao": "China",
    "Macau": "China",
    "Bosnia and Herz.": "Bosnia and Herzegovina",
    "Macedonia": "North Macedonia",
    "S. Sudan": "South Sudan",
    "Czechia": "Czech Republic",
    "Falkland Is.": "United Kingdom",
    "Greenland": "Denmark",
    "Fr. S. Antarctic Lands": "France",
    "New Caledonia": "France",
    "Puerto Rico": "United States",
    "Palestine": "Israel",
    "Dominican Rep.": "Dominican Republic",
    "Solomon Is.": "Solomon Islands",
    "eSwatini": "Eswatini",
    "Vanuatu": "Vanuatu",
    "North Korea": "North Korea",
    "South Korea": "South Korea",
    "Bahamas": "Bahamas"
};

async function buildCleanMap() {
    console.log('Fetching 10m high-res TopoJSON...');
    const res = await fetch('https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-10m.json');
    const world10m = await res.json();
    const highResGeo = topojson.feature(world10m, world10m.objects.countries);

    const MERGE_MAP = {
        'n_cyprus': 'cyprus',
        'guinea_bissau': 'guinea_bissau',
        'somaliland': 'somalia',
        'falkland_is': 'united_kingdom',
        'greenland': 'denmark',
        'fr_s_antarctic_lands': 'france',
        'new_caledonia': 'france',
        'puerto_rico': 'united_states',
        'palestine': 'israel',
        'hong_kong': 'china',
        'macao': 'china',
        'macau': 'china',
    };

    // Group all 10m geometries by country ID
    const geometryGroups = {};
    world10m.objects.countries.geometries.forEach(g => {
        let name = g.properties?.name;
        if (!name) return;
        if (mapTranslations[name]) name = mapTranslations[name];

        let id = NAME_MAP[name] || name.toLowerCase()
            .replace(/ /g, '_')
            .replace(/-/g, '_')
            .replace(/ã/g, 'a')
            .replace(/í/g, 'i')
            .replace(/\./g, '')
            .replace(/'/g, '');

        if (MERGE_MAP[id]) {
            id = MERGE_MAP[id];
        }

        if (!geometryGroups[id]) geometryGroups[id] = [];
        geometryGroups[id].push(g);
    });

    const finalFeatures = [];
    const coastFeatures = [];

    // Build all countries from 10m data with territory merging
    for (const [id, geoms] of Object.entries(geometryGroups)) {
        const mergedGeometry = topojson.merge(world10m, geoms);
        const feature = {
            type: "Feature",
            id: id,
            properties: { name: geoms[0].properties.name },
            geometry: mergedGeometry
        };
        finalFeatures.push(feature);

        // Coastline mesh generation
        const coastMesh = topojson.mesh(world10m, world10m.objects.countries, (a, b) => a === b && geoms.includes(a));
        if (coastMesh && coastMesh.coordinates.length > 0) {
            coastFeatures.push({
                type: "Feature",
                id: id,
                geometry: coastMesh
            });
        }
    }

    console.log(`Built ${finalFeatures.length} high-res features from 10m data.`);

    // Ensure all exported GeoJSON features are spherically correct (Clockwise for D3)
    // If geoArea > 2 * Pi, it means the polygon is inverted (Counter-Clockwise).
    let fixCount = 0;
    finalFeatures.forEach(f => {
        const area = d3.geoArea(f);
        if (area > 2 * Math.PI) {
            turf.rewind(f, { reverse: true, mutate: true });
            fixCount++;
            console.log(` -> Auto-fixed spherical inversion for: ${f.id}`);
        }
    });
    console.log(`Mathematical inversion tests passed. Corrected ${fixCount} anomalous polygons.`);

    fs.writeFileSync('src/data/world.geojson', JSON.stringify({ type: "FeatureCollection", features: finalFeatures }));
    fs.writeFileSync('src/data/coastlines.geojson', JSON.stringify({ type: "FeatureCollection", features: coastFeatures }));
    console.log('Wrote final clean world.geojson and coastlines.geojson!');
}

buildCleanMap().catch(console.error);
