import fs from 'fs';
import * as d3 from 'd3-geo';

const geojson = JSON.parse(fs.readFileSync('src/data/world.geojson', 'utf8'));

try {
    const projection = d3.geoNaturalEarth1().fitSize([800, 600], geojson);
    console.log('Projection center:', projection.center());
    console.log('Projection scale:', projection.scale());
    console.log('Projection translate:', projection.translate());

    if (isNaN(projection.scale())) {
        console.error('Scale is NaN! Finding the broken feature...');
        geojson.features.forEach(f => {
            const p = d3.geoNaturalEarth1().fitSize([800, 600], f);
            if (isNaN(p.scale())) {
                console.error(`Broken feature found: ${f.id} (${f.properties.name})`);
            }
        });
    } else {
        console.log('Projection is valid!');
    }
} catch (e) {
    console.error('D3 error:', e);
}
