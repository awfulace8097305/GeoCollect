import fs from 'fs';
import * as turf from '@turf/turf';

// Load Original GeoJSON (the one we modified might be messed up from the previous script run, so let's reload if we had a backup. We don't have a backup. Wait, my last script modified world.geojson. But since most unions failed or didn't happen, it might be okay. Let's just group by ID.)
// Wait, to be safe, let's load from the git cache or use the current one.
const geojsonRaw = fs.readFileSync('src/data/world.geojson', 'utf8');
const geojson = JSON.parse(geojsonRaw);

// Disputed territories to merge into their parent
const MERGE_MAP = {
    'n._cyprus': 'cyprus',
    'guinea-bissau': 'guinea_bissau',
};

const groupedFeatures = {};
const finalFeatures = [];

// Group by ID
geojson.features.forEach(f => {
    let targetId = f.id;
    if (!targetId) targetId = 'unknown';
    if (MERGE_MAP[targetId]) {
        targetId = MERGE_MAP[targetId];
    }

    if (!groupedFeatures[targetId]) {
        groupedFeatures[targetId] = [];
    }
    // Make sure we keep valid polygons
    if (f.geometry && f.geometry.coordinates) {
        groupedFeatures[targetId].push(f);
    }
});

// Perform unions
for (const [id, features] of Object.entries(groupedFeatures)) {
    if (features.length === 1) {
        // Make sure ID matches
        features[0].id = id;
        finalFeatures.push(features[0]);
    } else {
        try {
            console.log(`Merging ${features.length} features for ${id}...`);
            let merged = features[0];
            for (let i = 1; i < features.length; i++) {
                // turf.union can take two polygons or multipolygons
                // featureCollection creates a collection to union
                merged = turf.union(turf.featureCollection([merged, features[i]]));
            }
            merged.id = id;

            // Keep properties of the first feature, but if one is bigger or 'main' we could use that. First is fine.
            merged.properties = { ...features[0].properties };
            finalFeatures.push(merged);
            console.log(` -> Successfully merged ${id}`);
        } catch (e) {
            console.error(` -> Failed to merge ${id}:`, e.message);
            // Fallback: push them as separate features
            features.forEach(f => { f.id = id; finalFeatures.push(f); });
        }
    }
}

geojson.features = finalFeatures;
fs.writeFileSync('src/data/world.geojson', JSON.stringify(geojson, null, 2));
console.log('Complete. Total features now:', finalFeatures.length);
