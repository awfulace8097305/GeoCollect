import fs from 'fs';
import * as topojson from 'topojson-client';
import * as d3 from 'd3-geo';

const world110m = JSON.parse(fs.readFileSync('src/data/world.json', 'utf8'));

// D3's topojson-client has a very specific way of binding geometries for sphere.
// If we extract features one by one, we might lose topological stitching.
const geojson = topojson.feature(world110m, world110m.objects.countries);

console.log("Extracted 110m TopoJSON. Testing D3 projection...");

const projection = d3.geoNaturalEarth1();
const path = d3.geoPath().projection(projection);

let allValid = true;
geojson.features.forEach(f => {
    const area = d3.geoArea(f);
    // If geoArea is > 2 * Pi, it means the polygon covers MORE than half the globe,
    // which signifies an inverted (counter-clockwise) spherical polygon.
    if (area > 2 * Math.PI) {
        console.error(`WARNING: Feature ${f.id || f.properties.name} is INVERTED! Area = ${area.toFixed(2)} steradians`);
        allValid = false;
    }
});

if (allValid) {
    console.log("SUCCESS: All 110m polygons are correctly wound for D3 (area < 2 * Pi).");
} else {
    console.log("Failed. 110m data requires structural rewinding.");
}
