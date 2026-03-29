// src/data/quiz-pools.js
export const EASY_COUNTRIES = [
  'united_states', 'united_kingdom', 'france', 'germany', 'japan', 'china',
  'india', 'brazil', 'australia', 'canada', 'russia', 'italy', 'spain',
  'mexico', 'egypt', 'south_korea', 'turkey', 'saudi_arabia', 'argentina',
  'south_africa', 'nigeria', 'kenya', 'thailand', 'indonesia', 'sweden',
  'norway', 'switzerland', 'netherlands', 'portugal', 'greece', 'poland',
  'israel', 'new_zealand', 'colombia', 'chile', 'cuba', 'jamaica',
  'ireland', 'denmark', 'finland',
];

export const NORMAL_ADDITIONS = [
  'eswatini', 'namibia', 'botswana', 'zimbabwe', 'mozambique', 'malawi',
  'zambia', 'tanzania', 'rwanda', 'uganda', 'ethiopia', 'angola',
  'dr_congo', 'cameroon', 'ghana', 'ivory_coast', 'senegal', 'morocco',
  'algeria', 'tunisia', 'libya', 'belgium', 'austria', 'czech_republic',
  'hungary', 'romania', 'ukraine', 'croatia', 'serbia', 'bulgaria',
  'lebanon', 'jordan', 'iraq', 'kuwait', 'qatar', 'united_arab_emirates',
  'oman', 'iran', 'pakistan', 'bangladesh', 'sri_lanka', 'nepal',
  'vietnam', 'cambodia', 'malaysia', 'philippines', 'myanmar',
  'mongolia', 'kazakhstan', 'peru', 'ecuador', 'bolivia', 'uruguay',
  'venezuela', 'panama', 'costa_rica', 'dominican_republic',
];

export const NORMAL_COUNTRIES = [...EASY_COUNTRIES, ...NORMAL_ADDITIONS];
// Hard = all countries (no filter needed in code)
