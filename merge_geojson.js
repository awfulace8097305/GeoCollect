import fs from 'fs';

const geojson = JSON.parse(fs.readFileSync('src/data/world.geojson', 'utf8'));

const featureMap = {};

geojson.features.forEach(f => {
    if (f.id === 'n._cyprus') f.id = 'cyprus';
    if (f.id === 'guinea-bissau') f.id = 'guinea_bissau';
    if (f.id === 'timor-leste') f.id = 'timor_leste';

    const id = f.id;
    if (!featureMap[id]) {
        featureMap[id] = {
            type: 'Feature',
            id: id,
            properties: f.properties,
            geometry: {
                type: 'MultiPolygon',
                coordinates: []
            }
        };
    }
    
    // Add coordinates to MultiPolygon
    if (f.geometry.type === 'Polygon') {
        featureMap[id].geometry.coordinates.push(f.geometry.coordinates);
    } else if (f.geometry.type === 'MultiPolygon') {
        featureMap[id].geometry.coordinates.push(...f.geometry.coordinates);
    }
});

// Convert MultiPolygons with 1 polygon back to Polygon for cleaner data (optional, but good)
Object.values(featureMap).forEach(f => {
    if (f.geometry.coordinates.length === 1) {
        f.geometry.type = 'Polygon';
        f.geometry.coordinates = f.geometry.coordinates[0];
    }
});

geojson.features = Object.values(featureMap);

fs.writeFileSync('src/data/world.geojson', JSON.stringify(geojson, null, 2));
console.log('Merged duplicate IDs into single MultiPolygons');
