import fs from 'fs';

const data = JSON.parse(fs.readFileSync('src/data/countries.json', 'utf8'));

data.countries.forEach(c => {
    if (typeof c.price === 'number') {
        c.price = c.price * 3;
    }
});

fs.writeFileSync('src/data/countries.json', JSON.stringify(data, null, 2));
console.log('Tripled all prices in countries.json');
