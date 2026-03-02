import fs from 'fs';
import * as topojson from 'topojson-client';

// Removing antimeridian-spanning islands (Fiji, Kiribati, Tuvalu, etc.) that 
// break d3-geo spherical projections when decoded from 10m TopoJSON.
const SAFE_MICROSTATES = [
    'antigua_and_barbuda', 'bahamas', 'barbados', 'dominica', 'dominican_republic',
    'grenada', 'haiti', 'jamaica', 'st_kitts_and_nevis', 'st_lucia',
    'st_vincent_and_the_grenadines', 'trinidad_and_tobago',
    'comoros', 'madagascar', 'maldives', 'mauritius', 'seychelles',
    'sao_tome_and_principe', 'cape_verde', 'malta', 'bahrain', 'singapore',
    'san_marino', 'vatican_city', 'monaco', 'liechtenstein', 'andorra'
];

async function run() {
    console.log('Fetching world-10m topojson...');
    const res = await fetch('https://cdn.jsdelivr.net/npm/world-atlas@2.0.2/countries-10m.json');
    const topology = await res.json();

    const geojson = topojson.feature(topology, topology.objects.countries);
    console.log(`Fetched ${geojson.features.length} high-res features.`);

    // Current app geojson
    const appGeoJsonRaw = fs.readFileSync('src/data/world.geojson', 'utf8');
    const appGeoJson = JSON.parse(appGeoJsonRaw);
    const existingIds = new Set(appGeoJson.features.map(f => f.id));

    // Mapping high-res features to our IDs
    // The 10m properties.name has names like "San Marino", "Monaco", "Seychelles"
    let added = 0;

    // Some custom mappings to ensure we catch them
    const NAME_MAP = {
        'São Tomé and Principe': 'sao_tome_and_principe',
        'Cape Verde': 'cape_verde',
        'Cabo Verde': 'cape_verde',
        'Antigua and Barb.': 'antigua_and_barbuda',
        'Antigua and Barbuda': 'antigua_and_barbuda',
        'St. Vin. and Gren.': 'st_vincent_and_the_grenadines',
        'Saint Vincent and the Grenadines': 'st_vincent_and_the_grenadines',
        'St. Kitts and Nevis': 'st_kitts_and_nevis',
        'Saint Kitts and Nevis': 'st_kitts_and_nevis',
        'Vatican': 'vatican_city',
        'Holy See': 'vatican_city',
        'Dominican Rep.': 'dominican_republic',
        'Dominican Republic': 'dominican_republic'
    };

    for (const feature of geojson.features) {
        if (!feature.properties || !feature.properties.name) continue;

        let name = feature.properties.name;
        let id = NAME_MAP[name] || name.toLowerCase().replace(/ /g, '_').replace(/'/g, '');

        if (SAFE_MICROSTATES.includes(id) && !existingIds.has(id)) {
            // Found a missing polygon!
            feature.id = id;
            feature.properties = { name: name }; // normalize properties to save space

            appGeoJson.features.push(feature);
            existingIds.add(id);
            added++;
            console.log(`+ Added polygon for ${id}`);
        }
    }

    if (added > 0) {
        fs.writeFileSync('src/data/world.geojson', JSON.stringify(appGeoJson));
        console.log(`Successfully added ${added} missing microstate polygons!`);
    } else {
        console.log('No missing polygons found or matching failed.');
    }
}

run().catch(console.error);
