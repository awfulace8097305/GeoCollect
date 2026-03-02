import fs from 'fs';
import * as topojson from 'topojson-client';

const topology = JSON.parse(fs.readFileSync('src/data/world.json', 'utf8'));
const geojson = topojson.feature(topology, topology.objects.countries);
fs.writeFileSync('src/data/world.geojson', JSON.stringify(geojson, null, 2));
console.log('Restored pure world.geojson from TopoJSON cache!');
