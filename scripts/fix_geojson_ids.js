import fs from 'fs';

const mapTranslations = {
    "United States of America": "United States",
    "Dem. Rep. Congo": "DR Congo",
    "Congo": "Congo",
    "Central African Rep.": "Central African Republic",
    "Eq. Guinea": "Equatorial Guinea",
    "Côte d'Ivoire": "Ivory Coast",
    "W. Sahara": "Morocco",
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

const geojsonRaw = fs.readFileSync('src/data/world.geojson', 'utf8');
const geojson = JSON.parse(geojsonRaw);

geojson.features.forEach(f => {
    let name = f.properties.name;
    if (name) {
        if (mapTranslations[name]) {
            name = mapTranslations[name];
        }
        f.id = name.toLowerCase()
            .replace(/ /g, '_')
            .replace(/-/g, '_')
            .replace(/ã/g, 'a')
            .replace(/í/g, 'i')
            .replace(/'/g, '');
    }
});

fs.writeFileSync('src/data/world.geojson', JSON.stringify(geojson));
console.log('Fixed IDs for ' + geojson.features.length + ' features.');
