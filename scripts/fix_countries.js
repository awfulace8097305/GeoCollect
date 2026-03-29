// Fix all country data in countries.json
// This script fills in capital, largest_city, population, area, alpha2, and flag for all 194 UN member countries

import { readFileSync, writeFileSync } from 'fs';

const COUNTRY_DATA = {
  // Southern Africa
  lesotho: { capital: "Maseru", largest_city: "Maseru", population: 2281454, area: 30355, alpha2: "LS", flag: "🇱🇸" },
  eswatini: { capital: "Mbabane", largest_city: "Manzini", population: 1160164, area: 17364, alpha2: "SZ", flag: "🇸🇿" },
  namibia: { capital: "Windhoek", largest_city: "Windhoek", population: 2540905, area: 825615, alpha2: "NA", flag: "🇳🇦" },
  botswana: { capital: "Gaborone", largest_city: "Gaborone", population: 2351627, area: 581730, alpha2: "BW", flag: "🇧🇼" },
  zimbabwe: { capital: "Harare", largest_city: "Harare", population: 15092171, area: 390757, alpha2: "ZW", flag: "🇿🇼" },
  mozambique: { capital: "Maputo", largest_city: "Maputo", population: 31255435, area: 801590, alpha2: "MZ", flag: "🇲🇿" },
  south_africa: { capital: "Pretoria", largest_city: "Johannesburg", population: 59308690, area: 1221037, alpha2: "ZA", flag: "🇿🇦" },
  malawi: { capital: "Lilongwe", largest_city: "Lilongwe", population: 19129952, area: 118484, alpha2: "MW", flag: "🇲🇼" },
  madagascar: { capital: "Antananarivo", largest_city: "Antananarivo", population: 27691019, area: 587041, alpha2: "MG", flag: "🇲🇬" },
  mauritius: { capital: "Port Louis", largest_city: "Port Louis", population: 1271768, area: 2040, alpha2: "MU", flag: "🇲🇺" },

  // East Africa
  zambia: { capital: "Lusaka", largest_city: "Lusaka", population: 18383955, area: 752612, alpha2: "ZM", flag: "🇿🇲" },
  kenya: { capital: "Nairobi", largest_city: "Nairobi", population: 53771296, area: 580367, alpha2: "KE", flag: "🇰🇪" },
  tanzania: { capital: "Dodoma", largest_city: "Dar es Salaam", population: 59734218, area: 945087, alpha2: "TZ", flag: "🇹🇿" },
  rwanda: { capital: "Kigali", largest_city: "Kigali", population: 12952218, area: 26338, alpha2: "RW", flag: "🇷🇼" },
  burundi: { capital: "Gitega", largest_city: "Bujumbura", population: 11890781, area: 27834, alpha2: "BI", flag: "🇧🇮" },
  uganda: { capital: "Kampala", largest_city: "Kampala", population: 45741007, area: 241550, alpha2: "UG", flag: "🇺🇬" },
  ethiopia: { capital: "Addis Ababa", largest_city: "Addis Ababa", population: 114963588, area: 1104300, alpha2: "ET", flag: "🇪🇹" },
  somalia: { capital: "Mogadishu", largest_city: "Mogadishu", population: 15893222, area: 637657, alpha2: "SO", flag: "🇸🇴" },
  eritrea: { capital: "Asmara", largest_city: "Asmara", population: 3546421, area: 117600, alpha2: "ER", flag: "🇪🇷" },
  djibouti: { capital: "Djibouti", largest_city: "Djibouti", population: 988000, area: 23200, alpha2: "DJ", flag: "🇩🇯" },
  comoros: { capital: "Moroni", largest_city: "Moroni", population: 869601, area: 1862, alpha2: "KM", flag: "🇰🇲" },
  seychelles: { capital: "Victoria", largest_city: "Victoria", population: 98347, area: 459, alpha2: "SC", flag: "🇸🇨" },

  // Central Africa
  angola: { capital: "Luanda", largest_city: "Luanda", population: 32866272, area: 1246700, alpha2: "AO", flag: "🇦🇴" },
  dr_congo: { capital: "Kinshasa", largest_city: "Kinshasa", population: 95894118, area: 2344858, alpha2: "CD", flag: "🇨🇩" },
  south_sudan: { capital: "Juba", largest_city: "Juba", population: 11193725, area: 619745, alpha2: "SS", flag: "🇸🇸" },
  congo: { capital: "Brazzaville", largest_city: "Brazzaville", population: 5970424, area: 342000, alpha2: "CG", flag: "🇨🇬" },
  gabon: { capital: "Libreville", largest_city: "Libreville", population: 2225734, area: 267668, alpha2: "GA", flag: "🇬🇦" },
  sao_tomé_and_principe: { capital: "São Tomé", largest_city: "São Tomé", population: 219159, area: 964, alpha2: "ST", flag: "🇸🇹" },
  equatorial_guinea: { capital: "Malabo", largest_city: "Bata", population: 1402985, area: 28051, alpha2: "GQ", flag: "🇬🇶" },
  central_african_republic: { capital: "Bangui", largest_city: "Bangui", population: 4829767, area: 622984, alpha2: "CF", flag: "🇨🇫" },
  cameroon: { capital: "Yaoundé", largest_city: "Douala", population: 26545863, area: 475442, alpha2: "CM", flag: "🇨🇲" },
  chad: { capital: "N'Djamena", largest_city: "N'Djamena", population: 16425864, area: 1284000, alpha2: "TD", flag: "🇹🇩" },

  // West Africa
  nigeria: { capital: "Abuja", largest_city: "Lagos", population: 206139589, area: 923768, alpha2: "NG", flag: "🇳🇬" },
  benin: { capital: "Porto-Novo", largest_city: "Cotonou", population: 12123200, area: 114763, alpha2: "BJ", flag: "🇧🇯" },
  togo: { capital: "Lomé", largest_city: "Lomé", population: 8278724, area: 56785, alpha2: "TG", flag: "🇹🇬" },
  ghana: { capital: "Accra", largest_city: "Accra", population: 31072940, area: 238533, alpha2: "GH", flag: "🇬🇭" },
  burkina_faso: { capital: "Ouagadougou", largest_city: "Ouagadougou", population: 20903273, area: 272967, alpha2: "BF", flag: "🇧🇫" },
  ivory_coast: { capital: "Yamoussoukro", largest_city: "Abidjan", population: 28160542, area: 322463, alpha2: "CI", flag: "🇨🇮" },
  liberia: { capital: "Monrovia", largest_city: "Monrovia", population: 5057681, area: 111369, alpha2: "LR", flag: "🇱🇷" },
  sierra_leone: { capital: "Freetown", largest_city: "Freetown", population: 7976983, area: 71740, alpha2: "SL", flag: "🇸🇱" },
  guinea: { capital: "Conakry", largest_city: "Conakry", population: 13132795, area: 245857, alpha2: "GN", flag: "🇬🇳" },
  guinea_bissau: { capital: "Bissau", largest_city: "Bissau", population: 1968001, area: 36125, alpha2: "GW", flag: "🇬🇼" },
  gambia: { capital: "Banjul", largest_city: "Serrekunda", population: 2416664, area: 10689, alpha2: "GM", flag: "🇬🇲" },
  senegal: { capital: "Dakar", largest_city: "Dakar", population: 16743927, area: 196722, alpha2: "SN", flag: "🇸🇳" },
  cape_verde: { capital: "Praia", largest_city: "Praia", population: 593146, area: 4033, alpha2: "CV", flag: "🇨🇻" },

  // Northern Africa
  morocco: { capital: "Rabat", largest_city: "Casablanca", population: 36910560, area: 446550, alpha2: "MA", flag: "🇲🇦" },
  mauritania: { capital: "Nouakchott", largest_city: "Nouakchott", population: 4649658, area: 1030700, alpha2: "MR", flag: "🇲🇷" },
  mali: { capital: "Bamako", largest_city: "Bamako", population: 20250833, area: 1240192, alpha2: "ML", flag: "🇲🇱" },
  algeria: { capital: "Algiers", largest_city: "Algiers", population: 43851044, area: 2381741, alpha2: "DZ", flag: "🇩🇿" },
  niger: { capital: "Niamey", largest_city: "Niamey", population: 24206644, area: 1267000, alpha2: "NE", flag: "🇳🇪" },
  libya: { capital: "Tripoli", largest_city: "Tripoli", population: 6871292, area: 1759540, alpha2: "LY", flag: "🇱🇾" },
  tunisia: { capital: "Tunis", largest_city: "Tunis", population: 11818619, area: 163610, alpha2: "TN", flag: "🇹🇳" },
  egypt: { capital: "Cairo", largest_city: "Cairo", population: 102334404, area: 1002450, alpha2: "EG", flag: "🇪🇬" },
  sudan: { capital: "Khartoum", largest_city: "Khartoum", population: 43849260, area: 1861484, alpha2: "SD", flag: "🇸🇩" },

  // Western Europe
  portugal: { capital: "Lisbon", largest_city: "Lisbon", population: 10196709, area: 92212, alpha2: "PT", flag: "🇵🇹" },
  spain: { capital: "Madrid", largest_city: "Madrid", population: 46754778, area: 505992, alpha2: "ES", flag: "🇪🇸" },
  france: { capital: "Paris", largest_city: "Paris", population: 67390000, area: 640679, alpha2: "FR", flag: "🇫🇷" },
  andorra: { capital: "Andorra la Vella", largest_city: "Andorra la Vella", population: 77265, area: 468, alpha2: "AD", flag: "🇦🇩" },
  monaco: { capital: "Monaco", largest_city: "Monaco", population: 39242, area: 2, alpha2: "MC", flag: "🇲🇨" },
  ireland: { capital: "Dublin", largest_city: "Dublin", population: 4937786, area: 70273, alpha2: "IE", flag: "🇮🇪" },
  united_kingdom: { capital: "London", largest_city: "London", population: 67886011, area: 242495, alpha2: "GB", flag: "🇬🇧" },
  netherlands: { capital: "Amsterdam", largest_city: "Amsterdam", population: 17134872, area: 41543, alpha2: "NL", flag: "🇳🇱" },
  belgium: { capital: "Brussels", largest_city: "Brussels", population: 11589623, area: 30528, alpha2: "BE", flag: "🇧🇪" },
  luxembourg: { capital: "Luxembourg City", largest_city: "Luxembourg City", population: 625978, area: 2586, alpha2: "LU", flag: "🇱🇺" },

  // Northern Europe
  iceland: { capital: "Reykjavik", largest_city: "Reykjavik", population: 341243, area: 103000, alpha2: "IS", flag: "🇮🇸" },
  norway: { capital: "Oslo", largest_city: "Oslo", population: 5421241, area: 323802, alpha2: "NO", flag: "🇳🇴" },
  sweden: { capital: "Stockholm", largest_city: "Stockholm", population: 10099265, area: 450295, alpha2: "SE", flag: "🇸🇪" },
  finland: { capital: "Helsinki", largest_city: "Helsinki", population: 5540720, area: 338424, alpha2: "FI", flag: "🇫🇮" },
  denmark: { capital: "Copenhagen", largest_city: "Copenhagen", population: 5792202, area: 42933, alpha2: "DK", flag: "🇩🇰" },
  estonia: { capital: "Tallinn", largest_city: "Tallinn", population: 1326535, area: 45228, alpha2: "EE", flag: "🇪🇪" },
  latvia: { capital: "Riga", largest_city: "Riga", population: 1886198, area: 64559, alpha2: "LV", flag: "🇱🇻" },
  lithuania: { capital: "Vilnius", largest_city: "Vilnius", population: 2722289, area: 65300, alpha2: "LT", flag: "🇱🇹" },

  // Central Europe
  germany: { capital: "Berlin", largest_city: "Berlin", population: 83783942, area: 357022, alpha2: "DE", flag: "🇩🇪" },
  switzerland: { capital: "Bern", largest_city: "Zürich", population: 8654622, area: 41285, alpha2: "CH", flag: "🇨🇭" },
  austria: { capital: "Vienna", largest_city: "Vienna", population: 9006398, area: 83871, alpha2: "AT", flag: "🇦🇹" },
  liechtenstein: { capital: "Vaduz", largest_city: "Schaan", population: 38128, area: 160, alpha2: "LI", flag: "🇱🇮" },
  czech_republic: { capital: "Prague", largest_city: "Prague", population: 10708981, area: 78867, alpha2: "CZ", flag: "🇨🇿" },
  slovakia: { capital: "Bratislava", largest_city: "Bratislava", population: 5459642, area: 49035, alpha2: "SK", flag: "🇸🇰" },
  poland: { capital: "Warsaw", largest_city: "Warsaw", population: 37846611, area: 312696, alpha2: "PL", flag: "🇵🇱" },
  hungary: { capital: "Budapest", largest_city: "Budapest", population: 9660351, area: 93028, alpha2: "HU", flag: "🇭🇺" },

  // Southern Europe
  italy: { capital: "Rome", largest_city: "Rome", population: 60461826, area: 301340, alpha2: "IT", flag: "🇮🇹" },
  san_marino: { capital: "San Marino", largest_city: "Dogana", population: 33931, area: 61, alpha2: "SM", flag: "🇸🇲" },
  vatican_city: { capital: "Vatican City", largest_city: "Vatican City", population: 825, area: 0.44, alpha2: "VA", flag: "🇻🇦" },
  slovenia: { capital: "Ljubljana", largest_city: "Ljubljana", population: 2078938, area: 20273, alpha2: "SI", flag: "🇸🇮" },
  croatia: { capital: "Zagreb", largest_city: "Zagreb", population: 4105267, area: 56594, alpha2: "HR", flag: "🇭🇷" },
  bosnia_and_herzegovina: { capital: "Sarajevo", largest_city: "Sarajevo", population: 3280819, area: 51197, alpha2: "BA", flag: "🇧🇦" },
  montenegro: { capital: "Podgorica", largest_city: "Podgorica", population: 628066, area: 13812, alpha2: "ME", flag: "🇲🇪" },
  albania: { capital: "Tirana", largest_city: "Tirana", population: 2877797, area: 28748, alpha2: "AL", flag: "🇦🇱" },
  north_macedonia: { capital: "Skopje", largest_city: "Skopje", population: 2083374, area: 25713, alpha2: "MK", flag: "🇲🇰" },
  greece: { capital: "Athens", largest_city: "Athens", population: 10423054, area: 131957, alpha2: "GR", flag: "🇬🇷" },
  malta: { capital: "Valletta", largest_city: "Birkirkara", population: 441543, area: 316, alpha2: "MT", flag: "🇲🇹" },

  // Eastern Europe
  romania: { capital: "Bucharest", largest_city: "Bucharest", population: 19237691, area: 238391, alpha2: "RO", flag: "🇷🇴" },
  bulgaria: { capital: "Sofia", largest_city: "Sofia", population: 6948445, area: 110879, alpha2: "BG", flag: "🇧🇬" },
  serbia: { capital: "Belgrade", largest_city: "Belgrade", population: 6908224, area: 88361, alpha2: "RS", flag: "🇷🇸" },
  moldova: { capital: "Chișinău", largest_city: "Chișinău", population: 2657637, area: 33846, alpha2: "MD", flag: "🇲🇩" },
  ukraine: { capital: "Kyiv", largest_city: "Kyiv", population: 43733762, area: 603500, alpha2: "UA", flag: "🇺🇦" },
  belarus: { capital: "Minsk", largest_city: "Minsk", population: 9449323, area: 207600, alpha2: "BY", flag: "🇧🇾" },
  cyprus: { capital: "Nicosia", largest_city: "Nicosia", population: 1207359, area: 9251, alpha2: "CY", flag: "🇨🇾" },

  // Middle East
  turkey: { capital: "Ankara", largest_city: "Istanbul", population: 84339067, area: 783562, alpha2: "TR", flag: "🇹🇷" },
  lebanon: { capital: "Beirut", largest_city: "Beirut", population: 6825445, area: 10452, alpha2: "LB", flag: "🇱🇧" },
  syria: { capital: "Damascus", largest_city: "Aleppo", population: 17500658, area: 185180, alpha2: "SY", flag: "🇸🇾" },
  israel: { capital: "Jerusalem", largest_city: "Jerusalem", population: 8655535, area: 20770, alpha2: "IL", flag: "🇮🇱" },
  jordan: { capital: "Amman", largest_city: "Amman", population: 10203134, area: 89342, alpha2: "JO", flag: "🇯🇴" },
  iraq: { capital: "Baghdad", largest_city: "Baghdad", population: 40222493, area: 438317, alpha2: "IQ", flag: "🇮🇶" },
  kuwait: { capital: "Kuwait City", largest_city: "Kuwait City", population: 4270571, area: 17818, alpha2: "KW", flag: "🇰🇼" },
  saudi_arabia: { capital: "Riyadh", largest_city: "Riyadh", population: 34813871, area: 2149690, alpha2: "SA", flag: "🇸🇦" },
  bahrain: { capital: "Manama", largest_city: "Manama", population: 1701575, area: 765, alpha2: "BH", flag: "🇧🇭" },
  qatar: { capital: "Doha", largest_city: "Doha", population: 2881053, area: 11586, alpha2: "QA", flag: "🇶🇦" },
  united_arab_emirates: { capital: "Abu Dhabi", largest_city: "Dubai", population: 9890402, area: 83600, alpha2: "AE", flag: "🇦🇪" },
  oman: { capital: "Muscat", largest_city: "Muscat", population: 5106626, area: 309500, alpha2: "OM", flag: "🇴🇲" },
  yemen: { capital: "Sana'a", largest_city: "Sana'a", population: 29825964, area: 527968, alpha2: "YE", flag: "🇾🇪" },
  iran: { capital: "Tehran", largest_city: "Tehran", population: 83992949, area: 1648195, alpha2: "IR", flag: "🇮🇷" },

  // Central Asia / Caucasus
  georgia: { capital: "Tbilisi", largest_city: "Tbilisi", population: 3989167, area: 69700, alpha2: "GE", flag: "🇬🇪" },
  armenia: { capital: "Yerevan", largest_city: "Yerevan", population: 2963243, area: 29743, alpha2: "AM", flag: "🇦🇲" },
  azerbaijan: { capital: "Baku", largest_city: "Baku", population: 10139177, area: 86600, alpha2: "AZ", flag: "🇦🇿" },
  kazakhstan: { capital: "Astana", largest_city: "Almaty", population: 18776707, area: 2724900, alpha2: "KZ", flag: "🇰🇿" },
  turkmenistan: { capital: "Ashgabat", largest_city: "Ashgabat", population: 6031200, area: 488100, alpha2: "TM", flag: "🇹🇲" },
  uzbekistan: { capital: "Tashkent", largest_city: "Tashkent", population: 33469203, area: 448978, alpha2: "UZ", flag: "🇺🇿" },
  tajikistan: { capital: "Dushanbe", largest_city: "Dushanbe", population: 9537645, area: 143100, alpha2: "TJ", flag: "🇹🇯" },
  kyrgyzstan: { capital: "Bishkek", largest_city: "Bishkek", population: 6524195, area: 199951, alpha2: "KG", flag: "🇰🇬" },

  // South Asia
  afghanistan: { capital: "Kabul", largest_city: "Kabul", population: 38928346, area: 652230, alpha2: "AF", flag: "🇦🇫" },
  pakistan: { capital: "Islamabad", largest_city: "Karachi", population: 220892340, area: 881912, alpha2: "PK", flag: "🇵🇰" },
  india: { capital: "New Delhi", largest_city: "Mumbai", population: 1380004385, area: 3287263, alpha2: "IN", flag: "🇮🇳" },
  nepal: { capital: "Kathmandu", largest_city: "Kathmandu", population: 29136808, area: 147516, alpha2: "NP", flag: "🇳🇵" },
  bhutan: { capital: "Thimphu", largest_city: "Thimphu", population: 771608, area: 38394, alpha2: "BT", flag: "🇧🇹" },
  bangladesh: { capital: "Dhaka", largest_city: "Dhaka", population: 164689383, area: 147570, alpha2: "BD", flag: "🇧🇩" },
  sri_lanka: { capital: "Sri Jayawardenepura Kotte", largest_city: "Colombo", population: 21413249, area: 65610, alpha2: "LK", flag: "🇱🇰" },
  maldives: { capital: "Malé", largest_city: "Malé", population: 540544, area: 298, alpha2: "MV", flag: "🇲🇻" },

  // Southeast Asia
  myanmar: { capital: "Naypyidaw", largest_city: "Yangon", population: 54409800, area: 676578, alpha2: "MM", flag: "🇲🇲" },
  thailand: { capital: "Bangkok", largest_city: "Bangkok", population: 69799978, area: 513120, alpha2: "TH", flag: "🇹🇭" },
  laos: { capital: "Vientiane", largest_city: "Vientiane", population: 7275560, area: 236800, alpha2: "LA", flag: "🇱🇦" },
  vietnam: { capital: "Hanoi", largest_city: "Ho Chi Minh City", population: 97338579, area: 331212, alpha2: "VN", flag: "🇻🇳" },
  cambodia: { capital: "Phnom Penh", largest_city: "Phnom Penh", population: 16718965, area: 181035, alpha2: "KH", flag: "🇰🇭" },
  malaysia: { capital: "Kuala Lumpur", largest_city: "Kuala Lumpur", population: 32365999, area: 330803, alpha2: "MY", flag: "🇲🇾" },
  singapore: { capital: "Singapore", largest_city: "Singapore", population: 5850342, area: 728, alpha2: "SG", flag: "🇸🇬" },
  brunei: { capital: "Bandar Seri Begawan", largest_city: "Bandar Seri Begawan", population: 437479, area: 5765, alpha2: "BN", flag: "🇧🇳" },
  indonesia: { capital: "Jakarta", largest_city: "Jakarta", population: 273523615, area: 1904569, alpha2: "ID", flag: "🇮🇩" },
  philippines: { capital: "Manila", largest_city: "Quezon City", population: 109581078, area: 300000, alpha2: "PH", flag: "🇵🇭" },
  timor_leste: { capital: "Dili", largest_city: "Dili", population: 1318445, area: 14874, alpha2: "TL", flag: "🇹🇱" },

  // East Asia
  china: { capital: "Beijing", largest_city: "Shanghai", population: 1402112000, area: 9596961, alpha2: "CN", flag: "🇨🇳" },
  mongolia: { capital: "Ulaanbaatar", largest_city: "Ulaanbaatar", population: 3278290, area: 1564110, alpha2: "MN", flag: "🇲🇳" },
  north_korea: { capital: "Pyongyang", largest_city: "Pyongyang", population: 25778816, area: 120538, alpha2: "KP", flag: "🇰🇵" },
  south_korea: { capital: "Seoul", largest_city: "Seoul", population: 51269185, area: 100210, alpha2: "KR", flag: "🇰🇷" },
  japan: { capital: "Tokyo", largest_city: "Tokyo", population: 126476461, area: 377975, alpha2: "JP", flag: "🇯🇵" },
  taiwan: { capital: "Taipei", largest_city: "New Taipei City", population: 23816775, area: 36193, alpha2: "TW", flag: "🇹🇼" },

  // Russia & Caucasus
  russia: { capital: "Moscow", largest_city: "Moscow", population: 145934462, area: 17098242, alpha2: "RU", flag: "🇷🇺" },

  // North & Central America
  canada: { capital: "Ottawa", largest_city: "Toronto", population: 37742154, area: 9984670, alpha2: "CA", flag: "🇨🇦" },
  united_states: { capital: "Washington, D.C.", largest_city: "New York City", population: 331002651, area: 9833520, alpha2: "US", flag: "🇺🇸" },
  mexico: { capital: "Mexico City", largest_city: "Mexico City", population: 128932753, area: 1964375, alpha2: "MX", flag: "🇲🇽" },
  guatemala: { capital: "Guatemala City", largest_city: "Guatemala City", population: 16858333, area: 108889, alpha2: "GT", flag: "🇬🇹" },
  belize: { capital: "Belmopan", largest_city: "Belize City", population: 397628, area: 22966, alpha2: "BZ", flag: "🇧🇿" },
  honduras: { capital: "Tegucigalpa", largest_city: "Tegucigalpa", population: 9904607, area: 112492, alpha2: "HN", flag: "🇭🇳" },
  el_salvador: { capital: "San Salvador", largest_city: "San Salvador", population: 6486205, area: 21041, alpha2: "SV", flag: "🇸🇻" },
  nicaragua: { capital: "Managua", largest_city: "Managua", population: 6624554, area: 130373, alpha2: "NI", flag: "🇳🇮" },
  costa_rica: { capital: "San José", largest_city: "San José", population: 5094118, area: 51100, alpha2: "CR", flag: "🇨🇷" },
  panama: { capital: "Panama City", largest_city: "Panama City", population: 4314767, area: 75417, alpha2: "PA", flag: "🇵🇦" },

  // Caribbean
  cuba: { capital: "Havana", largest_city: "Havana", population: 11326616, area: 109884, alpha2: "CU", flag: "🇨🇺" },
  haiti: { capital: "Port-au-Prince", largest_city: "Port-au-Prince", population: 11402528, area: 27750, alpha2: "HT", flag: "🇭🇹" },
  dominican_republic: { capital: "Santo Domingo", largest_city: "Santo Domingo", population: 10847910, area: 48671, alpha2: "DO", flag: "🇩🇴" },
  jamaica: { capital: "Kingston", largest_city: "Kingston", population: 2961167, area: 10991, alpha2: "JM", flag: "🇯🇲" },
  trinidad_and_tobago: { capital: "Port of Spain", largest_city: "Chaguanas", population: 1399488, area: 5130, alpha2: "TT", flag: "🇹🇹" },
  barbados: { capital: "Bridgetown", largest_city: "Bridgetown", population: 287375, area: 430, alpha2: "BB", flag: "🇧🇧" },
  saint_lucia: { capital: "Castries", largest_city: "Castries", population: 183627, area: 616, alpha2: "LC", flag: "🇱🇨" },
  saint_vincent_and_the_grenadines: { capital: "Kingstown", largest_city: "Kingstown", population: 110940, area: 389, alpha2: "VC", flag: "🇻🇨" },
  grenada: { capital: "St. George's", largest_city: "St. George's", population: 112523, area: 344, alpha2: "GD", flag: "🇬🇩" },
  antigua_and_barbuda: { capital: "St. John's", largest_city: "St. John's", population: 97929, area: 442, alpha2: "AG", flag: "🇦🇬" },
  saint_kitts_and_nevis: { capital: "Basseterre", largest_city: "Basseterre", population: 53199, area: 261, alpha2: "KN", flag: "🇰🇳" },
  dominica: { capital: "Roseau", largest_city: "Roseau", population: 71986, area: 751, alpha2: "DM", flag: "🇩🇲" },
  bahamas: { capital: "Nassau", largest_city: "Nassau", population: 393244, area: 13943, alpha2: "BS", flag: "🇧🇸" },

  // South America
  colombia: { capital: "Bogotá", largest_city: "Bogotá", population: 50882891, area: 1141748, alpha2: "CO", flag: "🇨🇴" },
  venezuela: { capital: "Caracas", largest_city: "Caracas", population: 28436000, area: 916445, alpha2: "VE", flag: "🇻🇪" },
  guyana: { capital: "Georgetown", largest_city: "Georgetown", population: 786552, area: 214969, alpha2: "GY", flag: "🇬🇾" },
  suriname: { capital: "Paramaribo", largest_city: "Paramaribo", population: 586632, area: 163820, alpha2: "SR", flag: "🇸🇷" },
  brazil: { capital: "Brasília", largest_city: "São Paulo", population: 212559417, area: 8515767, alpha2: "BR", flag: "🇧🇷" },
  ecuador: { capital: "Quito", largest_city: "Guayaquil", population: 17643054, area: 256369, alpha2: "EC", flag: "🇪🇨" },
  peru: { capital: "Lima", largest_city: "Lima", population: 32971854, area: 1285216, alpha2: "PE", flag: "🇵🇪" },
  bolivia: { capital: "Sucre", largest_city: "Santa Cruz de la Sierra", population: 11673021, area: 1098581, alpha2: "BO", flag: "🇧🇴" },
  chile: { capital: "Santiago", largest_city: "Santiago", population: 19116201, area: 756102, alpha2: "CL", flag: "🇨🇱" },
  paraguay: { capital: "Asunción", largest_city: "Asunción", population: 7132538, area: 406752, alpha2: "PY", flag: "🇵🇾" },
  argentina: { capital: "Buenos Aires", largest_city: "Buenos Aires", population: 45195774, area: 2780400, alpha2: "AR", flag: "🇦🇷" },
  uruguay: { capital: "Montevideo", largest_city: "Montevideo", population: 3473730, area: 176215, alpha2: "UY", flag: "🇺🇾" },

  // Oceania
  australia: { capital: "Canberra", largest_city: "Sydney", population: 25499884, area: 7692024, alpha2: "AU", flag: "🇦🇺" },
  papua_new_guinea: { capital: "Port Moresby", largest_city: "Port Moresby", population: 8947024, area: 462840, alpha2: "PG", flag: "🇵🇬" },
  solomon_islands: { capital: "Honiara", largest_city: "Honiara", population: 686884, area: 28896, alpha2: "SB", flag: "🇸🇧" },
  vanuatu: { capital: "Port Vila", largest_city: "Port Vila", population: 307145, area: 12189, alpha2: "VU", flag: "🇻🇺" },
  fiji: { capital: "Suva", largest_city: "Suva", population: 896445, area: 18274, alpha2: "FJ", flag: "🇫🇯" },
  new_zealand: { capital: "Wellington", largest_city: "Auckland", population: 5084300, area: 268021, alpha2: "NZ", flag: "🇳🇿" },
  samoa: { capital: "Apia", largest_city: "Apia", population: 198414, area: 2842, alpha2: "WS", flag: "🇼🇸" },
  tonga: { capital: "Nukuʻalofa", largest_city: "Nukuʻalofa", population: 105695, area: 747, alpha2: "TO", flag: "🇹🇴" },
  kiribati: { capital: "Tarawa", largest_city: "Tarawa", population: 119449, area: 811, alpha2: "KI", flag: "🇰🇮" },
  marshall_islands: { capital: "Majuro", largest_city: "Majuro", population: 59190, area: 181, alpha2: "MH", flag: "🇲🇭" },
  palau: { capital: "Ngerulmud", largest_city: "Koror", population: 18094, area: 459, alpha2: "PW", flag: "🇵🇼" },
  nauru: { capital: "Yaren", largest_city: "Yaren", population: 10824, area: 21, alpha2: "NR", flag: "🇳🇷" },
  tuvalu: { capital: "Funafuti", largest_city: "Funafuti", population: 11792, area: 26, alpha2: "TV", flag: "🇹🇻" },
  micronesia: { capital: "Palikir", largest_city: "Weno", population: 115023, area: 702, alpha2: "FM", flag: "🇫🇲" },
};

// Countries missing entirely from the JSON (need to be added)
const MISSING_COUNTRIES = {
  chad: { region: "Central Africa", price: 370 },
  sudan: { region: "Northern Africa", price: 540 },
  iran: { region: "Middle East", price: 300 },
  taiwan: { region: "East Asia", price: 200 },
};

const data = JSON.parse(readFileSync('src/data/countries.json', 'utf8'));

let fixed = 0;
let added = 0;
let errors = [];

// Fix existing countries
for (const country of data.countries) {
  const correct = COUNTRY_DATA[country.id];
  if (!correct) {
    errors.push(`No data found for country: ${country.id}`);
    continue;
  }

  let changed = false;
  for (const [key, value] of Object.entries(correct)) {
    if (key === 'population' || key === 'area') {
      // Update if zero or significantly different
      if (country[key] === 0 || country[key] === undefined) {
        country[key] = value;
        changed = true;
      }
    } else if (country[key] === 'Unknown' || country[key] === '' || country[key] === '🏳️' || country[key] === undefined) {
      country[key] = value;
      changed = true;
    }
  }

  // Also fix some known inaccuracies even if data exists
  // Eswatini largest city is Manzini, not Mbabane
  if (country.id === 'eswatini' && country.largest_city === 'Mbabane') {
    country.largest_city = 'Manzini';
    changed = true;
  }
  // Gambia largest city is Serrekunda, not Banjul
  if (country.id === 'gambia' && country.largest_city === 'Banjul') {
    country.largest_city = 'Serrekunda';
    changed = true;
  }
  // Turkey largest city is Istanbul, not Ankara
  if (country.id === 'turkey' && country.largest_city !== 'Istanbul') {
    country.largest_city = 'Istanbul';
    changed = true;
  }
  // Syria largest city is Aleppo (historically), update
  if (country.id === 'syria' && country.largest_city === 'Damascus') {
    country.largest_city = 'Aleppo';
    changed = true;
  }
  // US largest city is New York City
  if (country.id === 'united_states' && country.largest_city !== 'New York City') {
    country.largest_city = 'New York City';
    changed = true;
  }

  if (changed) fixed++;
}

// Add missing countries
const existingIds = new Set(data.countries.map(c => c.id));
for (const [id, meta] of Object.entries(MISSING_COUNTRIES)) {
  if (existingIds.has(id)) continue;
  const correct = COUNTRY_DATA[id];
  if (!correct) {
    errors.push(`No data for missing country: ${id}`);
    continue;
  }

  // Find insertion point (after last country in same region)
  const regionCountries = data.countries.filter(c => c.region === meta.region);
  const lastInRegion = regionCountries[regionCountries.length - 1];
  const insertIndex = lastInRegion
    ? data.countries.indexOf(lastInRegion) + 1
    : data.countries.length;

  const newCountry = {
    id,
    name: correct.capital ? id.split('_').map(w => w[0].toUpperCase() + w.slice(1)).join(' ') : id,
    price: meta.price,
    region: meta.region,
    ...correct,
  };

  // Fix display name
  const NAME_MAP = {
    chad: "Chad",
    sudan: "Sudan",
    iran: "Iran",
    taiwan: "Taiwan",
  };
  newCountry.name = NAME_MAP[id] || newCountry.name;

  data.countries.splice(insertIndex, 0, newCountry);
  added++;
  console.log(`Added missing country: ${newCountry.name} (${id}) to ${meta.region}`);
}

if (errors.length) {
  console.log('\nErrors:');
  errors.forEach(e => console.log(' ', e));
}

console.log(`\nFixed ${fixed} countries, added ${added} new countries`);
console.log(`Total countries: ${data.countries.length}`);

// Verify all countries have valid data
const issues = [];
for (const c of data.countries) {
  if (c.capital === 'Unknown') issues.push(`${c.id}: missing capital`);
  if (c.largest_city === 'Unknown') issues.push(`${c.id}: missing largest_city`);
  if (!c.alpha2) issues.push(`${c.id}: missing alpha2`);
  if (c.flag === '🏳️') issues.push(`${c.id}: missing flag`);
  if (c.population === 0) issues.push(`${c.id}: missing population`);
  if (c.area === 0) issues.push(`${c.id}: missing area`);
}

if (issues.length) {
  console.log(`\nRemaining issues (${issues.length}):`);
  issues.forEach(i => console.log(' ', i));
} else {
  console.log('\nAll countries have complete data!');
}

writeFileSync('src/data/countries.json', JSON.stringify(data, null, 2) + '\n');
console.log('Written to src/data/countries.json');
