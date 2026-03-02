import fs from 'fs';
import * as d3 from 'd3-geo';

const geojson = JSON.parse(fs.readFileSync('src/data/world.geojson', 'utf8'));

console.log(`Total features to test: ${geojson.features.length}`);

let globalMinX = Infinity, globalMaxX = -Infinity;
let globalMinY = Infinity, globalMaxY = -Infinity;

geojson.features.forEach(f => {
    try {
        const bounds = d3.geoPath().bounds(f);
        const [[x0, y0], [x1, y1]] = bounds;

        // Spherical bounds check. In planar d3 (without projection), bounds are just lng/lat.
        // Longitude should be roughly [-180, 180] and Latitude [-90, 90]
        if (x0 < -181 || x1 > 181 || y0 < -91 || y1 > 91) {
            console.error(`ERROR: Feature ${f.id} breaks the [-180, 180] longitude or [-90, 90] latitude limits!`);
            console.error(`Bounds: X:[${x0}, ${x1}] Y:[${y0}, ${y1}]`);
        }

        globalMinX = Math.min(globalMinX, x0);
        globalMaxX = Math.max(globalMaxX, x1);
        globalMinY = Math.min(globalMinY, y0);
        globalMaxY = Math.max(globalMaxY, y1);

    } catch (e) {
        console.error(`Failed to calculate bounds for ${f.id}:`, e.message);
    }
});

console.log(`Global Map Bounds: X:[${globalMinX}, ${globalMaxX}] Y:[${globalMinY}, ${globalMaxY}]`);

// Now test with the actual projection
const projection = d3.geoNaturalEarth1();
const path = d3.geoPath().projection(projection);

geojson.features.forEach(f => {
    try {
        const bounds = path.bounds(f);
        if (isNaN(bounds[0][0])) {
            console.error(`ERROR: Feature ${f.id} projects to NaN!`);
        }
    } catch (e) {
        console.error(`Failed to project ${f.id}:`, e.message);
    }
});

try {
    projection.fitSize([800, 600], geojson);
    console.log('Final fitSize center:', projection.center());
    console.log('Final fitSize scale:', projection.scale());
    console.log('Final fitSize translate:', projection.translate());
    if (isNaN(projection.scale())) console.error('CRITICAL: Global scale is NaN!');
} catch (e) {
    console.error('FitSize crashed:', e);
}
