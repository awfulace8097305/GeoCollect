import fs from 'fs';
import * as turf from '@turf/turf';

// Load the current geojson
const geojsonRaw = fs.readFileSync('src/data/world.geojson', 'utf8');
const geojson = JSON.parse(geojsonRaw);

console.log('Features before rewinding:', geojson.features.length);

// Fix winding order for all features to strictly obey right-hand rule (D3 needs this)
// Reverse if needed. turf.rewind(geojson, { reverse: true }) or false?
// The standard is exterior rings are counterclockwise. Turf's default rewind makes exterior rings counterclockwise.
turf.rewind(geojson, { mutate: true });

fs.writeFileSync('src/data/world.geojson', JSON.stringify(geojson));
console.log('Rewound all polygons successfully!');
