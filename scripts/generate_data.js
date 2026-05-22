import fs from 'fs';

const prd_text = `
Southern Africa
Lesotho 50
Eswatini 54
Namibia 59
Botswana 62
Zimbabwe 64
Mozambique 67
South Africa 69
Malawi 73
Madagascar 76
Mauritius 80

East Africa
Zambia 84
Kenya 86
Tanzania 89
Rwanda 91
Burundi 92
Uganda 94
Ethiopia 97
Somalia 98
Eritrea 101
Djibouti 103
Comoros 105
Seychelles 108

Central Africa
Angola 111
DR Congo 115
South Sudan 116
Congo 119
Gabon 121
São Tomé and Príncipe 126
Equatorial Guinea 128
Central African Republic 131
Cameroon 134

West Africa
Nigeria 137
Benin 139
Togo 142
Ghana 146
Burkina Faso 149
Ivory Coast 151
Liberia 153
Sierra Leone 155
Guinea 159
Guinea-Bissau 162
Gambia 165
Senegal 167
Cape Verde 169

Northern Africa
Morocco 172
Mauritania 174
Mali 176
Algeria 179
Niger 182
Libya 185
Tunisia 188
Egypt 192

Western Europe
Portugal 196
Spain 200
France 204
Andorra 206
Monaco 208
Ireland 211
United Kingdom 215
Netherlands 218
Belgium 221
Luxembourg 223

Northern Europe
Iceland 226
Norway 229
Sweden 232
Finland 235
Denmark 238
Estonia 241
Latvia 243
Lithuania 245

Central Europe
Germany 248
Switzerland 252
Austria 255
Liechtenstein 257
Czech Republic 260
Slovakia 262
Poland 265
Hungary 268

Southern Europe
Italy 271
San Marino 273
Vatican City 275
Slovenia 278
Croatia 281
Bosnia and Herzegovina 284
Montenegro 286
Albania 288
North Macedonia 290
Greece 293
Malta 295

Eastern Europe
Romania 298
Bulgaria 301
Serbia 304
Moldova 307
Ukraine 311
Belarus 314

Middle East
Turkey 317
Cyprus 320
Lebanon 322
Syria 325
Israel 328
Jordan 331
Iraq 334
Kuwait 337
Saudi Arabia 341
Bahrain 343
Qatar 345
United Arab Emirates 348
Oman 351
Yemen 354

Central Asia
Kazakhstan 366
Turkmenistan 369
Uzbekistan 372
Tajikistan 375
Kyrgyzstan 378
Afghanistan 381

South Asia
Pakistan 384
India 389
Nepal 392
Bhutan 394
Bangladesh 397
Sri Lanka 400
Maldives 402

Southeast Asia
Myanmar 405
Thailand 408
Laos 411
Vietnam 414
Cambodia 417
Malaysia 420
Singapore 422
Brunei 424
Indonesia 428
Philippines 432
Timor-Leste 435

East Asia
China 438
Mongolia 442
North Korea 445
South Korea 449
Japan 453

Russia & Caucasus
Georgia 357
Armenia 359
Azerbaijan 362
Russia 457

North & Central America
Canada 461
United States 466
Mexico 470
Guatemala 473
Belize 475
Honduras 478
El Salvador 480
Nicaragua 483
Costa Rica 486
Panama 489

Caribbean
Cuba 492
Haiti 495
Dominican Republic 498
Jamaica 501
Trinidad and Tobago 504
Barbados 506
Saint Lucia 508
Saint Vincent and the Grenadines 510
Grenada 512
Antigua and Barbuda 514
Saint Kitts and Nevis 516
Dominica 518
Bahamas 521

South America
Colombia 524
Venezuela 528
Guyana 531
Suriname 534
Brazil 539
Ecuador 543
Peru 547
Bolivia 551
Chile 555
Paraguay 558
Argentina 562
Uruguay 565

Oceania
Australia 568
Papua New Guinea 573
Solomon Islands 576
Vanuatu 578
Fiji 580
New Zealand 584
Samoa 587
Tonga 589
Kiribati 591
Micronesia 593
Marshall Islands 595
Palau 597
Nauru 599
Tuvalu 601
`;

function parsePRD(text) {
  const regions = [];
  const countries = [];
  let currentRegion = null;
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);

  for (const line of lines) {
    if (!/\d/.test(line)) {
      currentRegion = line;
      regions.push(currentRegion);
    } else {
      const match = line.match(/(.+?)\s+(\d+)$/);
      if (match) {
        countries.push({
          name: match[1].trim(),
          price: parseInt(match[2]) * 3,
          region: currentRegion
        });
      }
    }
  }
  return { regions, countries };
}

const { regions, countries: prdCountries } = parsePRD(prd_text);
regions.push("Special");

const manualData = {
  "DR Congo": { capital: "Kinshasa", population: 95894118, area: 2344858, alpha2: "CD" },
  "Congo": { capital: "Brazzaville", population: 5970424, area: 342000, alpha2: "CG" },
  "Ivory Coast": { capital: "Yamoussoukro", largest_city: "Abidjan", population: 28160542, area: 322463, alpha2: "CI" },
  "Cape Verde": { capital: "Praia", population: 593146, area: 4033, alpha2: "CV" },
  "Vatican City": { capital: "Vatican City", population: 800, area: 0.49, alpha2: "VA" },
  "Czech Republic": { capital: "Prague", population: 10524167, area: 78865, alpha2: "CZ" },
  "Syria": { capital: "Damascus", population: 22125249, area: 185180, alpha2: "SY" },
  "South Korea": { capital: "Seoul", population: 51628117, area: 100210, alpha2: "KR" },
  "North Korea": { capital: "Pyongyang", population: 25778815, area: 120538, alpha2: "KP" },
  "Russia": { capital: "Moscow", population: 144104080, area: 17098242, alpha2: "RU" },
  "United States": { capital: "Washington, D.C.", largest_city: "New York City", population: 331449281, area: 9372610, alpha2: "US" },
  "Bahamas": { capital: "Nassau", population: 393248, area: 13943, alpha2: "BS" },
  "Micronesia": { capital: "Palikir", population: 115021, area: 702, alpha2: "FM" },
  "Eswatini": { capital: "Mbabane", population: 1160164, area: 17364, alpha2: "SZ" },
  "São Tomé and Príncipe": { capital: "São Tomé", population: 219159, area: 964, alpha2: "ST" },
  "Gambia": { capital: "Banjul", population: 2416664, area: 10689, alpha2: "GM" },
  "Turkey": { capital: "Ankara", largest_city: "Istanbul", population: 84339067, area: 783562, alpha2: "TR" }
};

// Map TopoJSON country names to PRD names, applying merges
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
  "Palestine": "Israel", // Often needed for simplicity in 110m un models unless specified
  "Dominican Rep.": "Dominican Republic",
  "Solomon Is.": "Solomon Islands",
  "eSwatini": "Eswatini",
  "Vanuatu": "Vanuatu",
  "North Korea": "North Korea",
  "South Korea": "South Korea",
  "Bahamas": "Bahamas"
};

async function generate() {
  let restData = [];
  try {
    console.log("Fetching REST Countries API...");
    const restRes = await fetch("https://restcountries.com/v3.1/all?fields=name,capital,population,area,cca2");
    restData = await restRes.json();
  } catch (err) {
    console.warn("Failed to fetch from REST API, using fallback data. Error:", err.message);
  }

  const apiLookup = {};
  if (Array.isArray(restData)) {
    restData.forEach(c => {
      if (c.name && c.name.common) apiLookup[c.name.common.toLowerCase()] = c;
      if (c.name && c.name.official) apiLookup[c.name.official.toLowerCase()] = c;
    });
  }

  const finalCountries = prdCountries.map(c => {
    let entry = {
      id: c.name.toLowerCase().replace(/ /g, "_").replace(/-/g, "_").replace(/ã/g, "a").replace(/í/g, "i"),
      name: c.name,
      price: c.price,
      region: c.region
    };

    let found = false;
    if (manualData[c.name]) {
      const m = manualData[c.name];
      entry.capital = m.capital;
      entry.largest_city = m.largest_city || m.capital;
      entry.population = m.population;
      entry.area = m.area;
      entry.alpha2 = m.alpha2;
      found = true;
    } else {
      let apiC = apiLookup[c.name.toLowerCase()];
      if (!apiC) {
        for (const key of Object.keys(apiLookup)) {
          if (key.includes(c.name.toLowerCase())) {
            apiC = apiLookup[key];
            break;
          }
        }
      }
      if (apiC) {
        entry.capital = apiC.capital?.[0] || "Unknown";
        entry.largest_city = entry.capital;
        entry.population = apiC.population || 0;
        entry.area = apiC.area || 0;
        entry.alpha2 = apiC.cca2 || "";
        found = true;
      }
    }

    if (!found) {
      console.warn("WARNING: Could not find data for", c.name);
      entry.capital = "Unknown";
      entry.largest_city = "Unknown";
      entry.population = 0;
      entry.area = 0;
      entry.alpha2 = "";
    }

    // Auto-generate flag emoji from alpha2 code
    if (entry.alpha2) {
      entry.flag = entry.alpha2
        .toUpperCase()
        .replace(/./g, char => String.fromCodePoint(char.charCodeAt(0) + 127397));
    } else {
      entry.flag = "🏳️"; // Fallback
    }

    return entry;
  });

  finalCountries.push({
    id: "antarctica",
    name: "Antarctica",
    price: 0,
    region: "Special",
    capital: "Research Stations",
    largest_city: "McMurdo Station",
    population: 1000,
    area: 14000000,
    alpha2: "AQ",
    flag: "🏔️"
  });

  fs.writeFileSync('src/data/countries.json', JSON.stringify({ regions, countries: finalCountries }, null, 2));
  console.log(`Wrote ${finalCountries.length} countries to src/data/countries.json`);

  console.log("Fetching TopoJSON map (110m)...");
  const topoRes = await fetch('https://unpkg.com/world-atlas@2.0.2/countries-110m.json');
  const topology = await topoRes.json();

  fs.writeFileSync('src/data/world.json', JSON.stringify(topology, null, 2));
  console.log(`Wrote TopoJSON to src/data/world.json`);
}

generate().catch(console.error);
