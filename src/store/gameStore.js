import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import countriesData from '../data/countries.json';

const STARTING_COINS = 0;
const COINS_PER_CORRECT = 5;

// Curated color palette for collected countries — visually distinct, vibrant
const COLOR_PALETTE = [
    '#4FC3F7', '#81C784', '#FFB74D', '#E57373', '#BA68C8',
    '#4DB6AC', '#FFD54F', '#F06292', '#AED581', '#64B5F6',
    '#FF8A65', '#9575CD', '#4DD0E1', '#DCE775', '#A1887F',
    '#7986CB', '#FFF176', '#E091C9', '#80CBC4', '#FFAB91',
    '#CE93D8', '#90CAF9', '#C5E1A5', '#FFCC80', '#EF9A9A',
    '#80DEEA', '#F48FB1', '#B39DDB', '#A5D6A7', '#FFE082',
];

// Adjacency map for graph coloring (major land neighbors)
const ADJACENCY = {
    lesotho: ['south_africa'],
    eswatini: ['south_africa', 'mozambique'],
    namibia: ['south_africa', 'botswana', 'angola', 'zambia'],
    botswana: ['south_africa', 'namibia', 'zimbabwe', 'zambia'],
    zimbabwe: ['south_africa', 'botswana', 'mozambique', 'zambia'],
    mozambique: ['south_africa', 'eswatini', 'zimbabwe', 'zambia', 'malawi', 'tanzania'],
    south_africa: ['lesotho', 'eswatini', 'namibia', 'botswana', 'zimbabwe', 'mozambique'],
    malawi: ['mozambique', 'zambia', 'tanzania'],
    zambia: ['namibia', 'botswana', 'zimbabwe', 'mozambique', 'malawi', 'tanzania', 'dr_congo', 'angola'],
    tanzania: ['mozambique', 'malawi', 'zambia', 'dr_congo', 'burundi', 'rwanda', 'uganda'],
    rwanda: ['tanzania', 'burundi', 'dr_congo', 'uganda'],
    burundi: ['tanzania', 'rwanda', 'dr_congo'],
    uganda: ['tanzania', 'rwanda', 'dr_congo', 'south_sudan'],
    ethiopia: ['eritrea', 'djibouti', 'somalia', 'south_sudan'],
    somalia: ['ethiopia', 'djibouti'],
    eritrea: ['ethiopia', 'djibouti'],
    djibouti: ['ethiopia', 'eritrea', 'somalia'],
    angola: ['namibia', 'zambia', 'dr_congo', 'congo'],
    dr_congo: ['zambia', 'tanzania', 'burundi', 'rwanda', 'uganda', 'south_sudan', 'central_african_republic', 'congo', 'angola'],
    south_sudan: ['dr_congo', 'uganda', 'ethiopia', 'central_african_republic'],
    congo: ['dr_congo', 'angola', 'gabon', 'cameroon', 'central_african_republic'],
    gabon: ['congo', 'cameroon', 'equatorial_guinea'],
    equatorial_guinea: ['gabon', 'cameroon'],
    central_african_republic: ['dr_congo', 'south_sudan', 'congo', 'cameroon'],
    cameroon: ['congo', 'gabon', 'equatorial_guinea', 'central_african_republic', 'nigeria'],
    nigeria: ['cameroon', 'benin', 'niger'],
    benin: ['nigeria', 'togo', 'burkina_faso', 'niger'],
    togo: ['benin', 'ghana', 'burkina_faso'],
    ghana: ['togo', 'burkina_faso', 'ivory_coast'],
    burkina_faso: ['ghana', 'togo', 'benin', 'niger', 'mali', 'ivory_coast'],
    ivory_coast: ['ghana', 'burkina_faso', 'mali', 'guinea', 'liberia'],
    liberia: ['ivory_coast', 'guinea', 'sierra_leone'],
    sierra_leone: ['liberia', 'guinea'],
    guinea: ['ivory_coast', 'liberia', 'sierra_leone', 'guinea_bissau', 'senegal', 'mali'],
    guinea_bissau: ['guinea', 'senegal', 'gambia'],
    gambia: ['senegal'],
    senegal: ['guinea_bissau', 'guinea', 'gambia', 'mali', 'mauritania'],
    morocco: ['algeria', 'mauritania'],
    mauritania: ['morocco', 'algeria', 'mali', 'senegal'],
    mali: ['mauritania', 'algeria', 'niger', 'burkina_faso', 'ivory_coast', 'guinea', 'senegal'],
    algeria: ['morocco', 'mauritania', 'mali', 'niger', 'libya', 'tunisia'],
    niger: ['algeria', 'libya', 'nigeria', 'benin', 'burkina_faso', 'mali'],
    libya: ['algeria', 'niger', 'tunisia', 'egypt'],
    tunisia: ['algeria', 'libya'],
    egypt: ['libya', 'israel'],
    portugal: ['spain'],
    spain: ['portugal', 'france', 'andorra'],
    france: ['spain', 'andorra', 'monaco', 'belgium', 'luxembourg', 'germany', 'switzerland', 'italy'],
    andorra: ['spain', 'france'],
    ireland: ['united_kingdom'],
    united_kingdom: ['ireland'],
    netherlands: ['belgium', 'germany'],
    belgium: ['netherlands', 'france', 'luxembourg', 'germany'],
    luxembourg: ['france', 'belgium', 'germany'],
    norway: ['sweden', 'finland', 'russia'],
    sweden: ['norway', 'finland'],
    finland: ['sweden', 'norway', 'russia'],
    denmark: ['germany'],
    estonia: ['latvia', 'russia'],
    latvia: ['estonia', 'lithuania', 'russia', 'belarus'],
    lithuania: ['latvia', 'poland', 'belarus', 'russia'],
    germany: ['france', 'netherlands', 'belgium', 'luxembourg', 'denmark', 'poland', 'czech_republic', 'austria', 'switzerland'],
    switzerland: ['france', 'germany', 'austria', 'italy', 'liechtenstein'],
    austria: ['germany', 'czech_republic', 'slovakia', 'hungary', 'switzerland', 'liechtenstein', 'italy', 'slovenia'],
    liechtenstein: ['switzerland', 'austria'],
    czech_republic: ['germany', 'poland', 'slovakia', 'austria'],
    slovakia: ['czech_republic', 'poland', 'ukraine', 'hungary', 'austria'],
    poland: ['germany', 'czech_republic', 'slovakia', 'ukraine', 'belarus', 'lithuania', 'russia'],
    hungary: ['austria', 'slovakia', 'ukraine', 'romania', 'serbia', 'croatia', 'slovenia'],
    italy: ['france', 'switzerland', 'austria', 'slovenia', 'san_marino', 'vatican_city'],
    san_marino: ['italy'],
    vatican_city: ['italy'],
    slovenia: ['italy', 'austria', 'hungary', 'croatia'],
    croatia: ['slovenia', 'hungary', 'serbia', 'bosnia_and_herzegovina', 'montenegro'],
    bosnia_and_herzegovina: ['croatia', 'serbia', 'montenegro'],
    montenegro: ['croatia', 'bosnia_and_herzegovina', 'serbia', 'albania'],
    albania: ['montenegro', 'serbia', 'north_macedonia', 'greece'],
    north_macedonia: ['albania', 'serbia', 'bulgaria', 'greece'],
    greece: ['albania', 'north_macedonia', 'bulgaria', 'turkey'],
    romania: ['hungary', 'ukraine', 'moldova', 'bulgaria', 'serbia'],
    bulgaria: ['romania', 'serbia', 'north_macedonia', 'greece', 'turkey'],
    serbia: ['hungary', 'romania', 'bulgaria', 'north_macedonia', 'albania', 'montenegro', 'bosnia_and_herzegovina', 'croatia'],
    moldova: ['romania', 'ukraine'],
    ukraine: ['poland', 'slovakia', 'hungary', 'romania', 'moldova', 'belarus', 'russia'],
    belarus: ['poland', 'lithuania', 'latvia', 'ukraine', 'russia'],
    turkey: ['bulgaria', 'greece', 'georgia', 'armenia', 'azerbaijan', 'syria', 'iraq'],
    lebanon: ['syria', 'israel'],
    syria: ['turkey', 'iraq', 'jordan', 'israel', 'lebanon'],
    israel: ['egypt', 'jordan', 'syria', 'lebanon'],
    jordan: ['syria', 'iraq', 'saudi_arabia', 'israel'],
    iraq: ['turkey', 'syria', 'jordan', 'saudi_arabia', 'kuwait'],
    kuwait: ['iraq', 'saudi_arabia'],
    saudi_arabia: ['jordan', 'iraq', 'kuwait', 'qatar', 'united_arab_emirates', 'oman', 'yemen'],
    qatar: ['saudi_arabia'],
    united_arab_emirates: ['saudi_arabia', 'oman'],
    oman: ['saudi_arabia', 'united_arab_emirates', 'yemen'],
    yemen: ['saudi_arabia', 'oman'],
    georgia: ['turkey', 'armenia', 'azerbaijan', 'russia'],
    armenia: ['turkey', 'georgia', 'azerbaijan'],
    azerbaijan: ['turkey', 'georgia', 'armenia', 'russia'],
    kazakhstan: ['russia', 'turkmenistan', 'uzbekistan', 'kyrgyzstan', 'china'],
    turkmenistan: ['kazakhstan', 'uzbekistan', 'afghanistan'],
    uzbekistan: ['kazakhstan', 'turkmenistan', 'tajikistan', 'kyrgyzstan', 'afghanistan'],
    tajikistan: ['uzbekistan', 'kyrgyzstan', 'china', 'afghanistan'],
    kyrgyzstan: ['kazakhstan', 'uzbekistan', 'tajikistan', 'china'],
    afghanistan: ['turkmenistan', 'uzbekistan', 'tajikistan', 'china', 'pakistan'],
    pakistan: ['afghanistan', 'china', 'india'],
    india: ['pakistan', 'china', 'nepal', 'bhutan', 'bangladesh', 'myanmar'],
    nepal: ['india', 'china'],
    bhutan: ['india', 'china'],
    bangladesh: ['india', 'myanmar'],
    myanmar: ['india', 'bangladesh', 'china', 'laos', 'thailand'],
    thailand: ['myanmar', 'laos', 'cambodia', 'malaysia'],
    laos: ['myanmar', 'china', 'vietnam', 'cambodia', 'thailand'],
    vietnam: ['china', 'laos', 'cambodia'],
    cambodia: ['laos', 'vietnam', 'thailand'],
    malaysia: ['thailand', 'indonesia', 'brunei'],
    brunei: ['malaysia'],
    indonesia: ['malaysia', 'papua_new_guinea', 'timor_leste'],
    timor_leste: ['indonesia'],
    china: ['russia', 'mongolia', 'north_korea', 'kazakhstan', 'kyrgyzstan', 'tajikistan', 'afghanistan', 'pakistan', 'india', 'nepal', 'bhutan', 'myanmar', 'laos', 'vietnam'],
    mongolia: ['russia', 'china'],
    north_korea: ['china', 'south_korea', 'russia'],
    south_korea: ['north_korea'],
    russia: ['norway', 'finland', 'estonia', 'latvia', 'lithuania', 'poland', 'belarus', 'ukraine', 'georgia', 'azerbaijan', 'kazakhstan', 'china', 'mongolia', 'north_korea'],
    canada: ['united_states'],
    united_states: ['canada', 'mexico'],
    mexico: ['united_states', 'guatemala', 'belize'],
    guatemala: ['mexico', 'belize', 'honduras', 'el_salvador'],
    belize: ['mexico', 'guatemala'],
    honduras: ['guatemala', 'el_salvador', 'nicaragua'],
    el_salvador: ['guatemala', 'honduras'],
    nicaragua: ['honduras', 'costa_rica'],
    costa_rica: ['nicaragua', 'panama'],
    panama: ['costa_rica', 'colombia'],
    colombia: ['panama', 'venezuela', 'brazil', 'ecuador', 'peru'],
    venezuela: ['colombia', 'brazil', 'guyana'],
    guyana: ['venezuela', 'brazil', 'suriname'],
    suriname: ['guyana', 'brazil'],
    brazil: ['colombia', 'venezuela', 'guyana', 'suriname', 'ecuador', 'peru', 'bolivia', 'paraguay', 'argentina', 'uruguay'],
    ecuador: ['colombia', 'peru'],
    peru: ['colombia', 'ecuador', 'brazil', 'bolivia', 'chile'],
    bolivia: ['brazil', 'peru', 'chile', 'argentina', 'paraguay'],
    chile: ['peru', 'bolivia', 'argentina'],
    paraguay: ['brazil', 'bolivia', 'argentina'],
    argentina: ['chile', 'bolivia', 'paraguay', 'brazil', 'uruguay'],
    uruguay: ['brazil', 'argentina'],
    papua_new_guinea: ['indonesia'],
};

function assignColor(countryId, colorMap) {
    const neighbors = ADJACENCY[countryId] || [];
    const usedColors = new Set();
    for (const n of neighbors) {
        if (colorMap[n]) usedColors.add(colorMap[n]);
    }
    for (const color of COLOR_PALETTE) {
        if (!usedColors.has(color)) return color;
    }
    return COLOR_PALETTE[Math.floor(Math.random() * COLOR_PALETTE.length)];
}

const useGameStore = create(
    persist(
        (set, get) => ({
            coins: STARTING_COINS,
            collectedCountries: [],
            colorMap: {},
            currentRegionIndex: 0,
            quizState: null,
            selectedCountry: null,
            currentView: 'dashboard',

            // Actions
            setView: (view) => set((state) => {
                const newState = { currentView: view };
                if (state.currentView === 'quiz' && view !== 'quiz') {
                    newState.quizState = null;
                }
                return newState;
            }),
            setSelectedCountry: (countryId) => set({ selectedCountry: countryId }),
            clearSelectedCountry: () => set({ selectedCountry: null }),
            earnCoins: (amount) => set((state) => ({ coins: state.coins + amount })),

            buyCountry: (countryId) => {
                const state = get();
                const country = countriesData.countries.find(c => c.id === countryId);
                if (!country || state.coins < country.price) return false;
                if (state.collectedCountries.includes(countryId)) return false;

                const newCollected = [...state.collectedCountries, countryId];
                const newColorMap = { ...state.colorMap };
                newColorMap[countryId] = assignColor(countryId, newColorMap);

                const currentRegion = countriesData.regions[state.currentRegionIndex];
                const regionCountries = countriesData.countries.filter(c => c.region === currentRegion);
                const collectedSet = new Set(newCollected);
                const regionComplete = regionCountries.every(c => collectedSet.has(c.id));

                return set({
                    coins: state.coins - country.price,
                    collectedCountries: newCollected,
                    colorMap: newColorMap,
                    currentRegionIndex: regionComplete
                        ? Math.min(state.currentRegionIndex + 1, countriesData.regions.length - 1)
                        : state.currentRegionIndex,
                });
            },

            startQuiz: () => {
                const question = generateQuestion();
                set({
                    currentView: 'quiz',
                    quizState: {
                        score: 0,
                        questionIndex: 0,
                        currentQuestion: question,
                        isGameOver: false,
                        lastAnswer: null,
                    }
                });
                return true;
            },

            answerQuestion: (answerIndex) => {
                const state = get();
                if (!state.quizState || state.quizState.isGameOver) return;

                const { currentQuestion, score } = state.quizState;
                const isCorrect = answerIndex === currentQuestion.correctIndex;

                if (isCorrect) {
                    const newScore = score + 1;
                    const newQuestion = generateQuestion();
                    set({
                        quizState: {
                            ...state.quizState,
                            score: newScore,
                            questionIndex: state.quizState.questionIndex + 1,
                            currentQuestion: newQuestion,
                            lastAnswer: { isCorrect: true, selectedIndex: answerIndex },
                        }
                    });
                } else {
                    set({
                        coins: state.coins + (score * COINS_PER_CORRECT),
                        quizState: {
                            ...state.quizState,
                            isGameOver: true,
                            lastAnswer: { isCorrect: false, selectedIndex: answerIndex, correctIndex: currentQuestion.correctIndex },
                        }
                    });
                }
            },

            endQuiz: () => set({
                currentView: 'dashboard',
                quizState: null,
            }),

            clearData: () => {
                localStorage.removeItem('geocollect-game');
                set({
                    coins: STARTING_COINS,
                    collectedCountries: [],
                    colorMap: {},
                    currentRegionIndex: 0,
                    quizState: null,
                    selectedCountry: null,
                    currentView: 'dashboard',
                });
            },
        }),
        {
            name: 'geocollect-game',
            partialize: (state) => ({
                coins: state.coins,
                collectedCountries: state.collectedCountries,
                colorMap: state.colorMap,
                currentRegionIndex: state.currentRegionIndex,
            }),
        }
    )
);

// Question generation — quizzes on ALL 194 countries
// Options are ALWAYS 4 country names
const CATEGORIES = ['capital', 'largest_city', 'country_code', 'flag'];
const allCountries = countriesData.countries;

function generateQuestion() {
    const category = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
    const targetCountry = allCountries[Math.floor(Math.random() * allCountries.length)];

    // Build wrong options — 3 random countries (ensure distinct names)
    const wrongPool = allCountries.filter(c => c.id !== targetCountry.id);
    const shuffled = wrongPool.sort(() => Math.random() - 0.5).slice(0, 3);

    // Options are always country names
    const correctAnswer = targetCountry.name;
    const wrongAnswers = shuffled.map(c => c.name);

    const options = [correctAnswer, ...wrongAnswers];
    for (let i = options.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [options[i], options[j]] = [options[j], options[i]];
    }

    const correctIndex = options.indexOf(correctAnswer);

    // Build the hint/clue text shown in the question
    const clue = getClue(targetCountry, category);

    return {
        countryName: targetCountry.name,
        countryFlag: targetCountry.flag,
        category,
        categoryLabel: getCategoryLabel(category),
        question: getQuestionText(clue, category),
        options,
        correctIndex,
    };
}

function getClue(country, category) {
    switch (category) {
        case 'capital': return country.capital;
        case 'largest_city': return country.largest_city;
        case 'population': return country.population.toLocaleString();
        case 'area': return `${country.area.toLocaleString()} km²`;
        case 'country_code': return country.alpha2;
        case 'flag': return country.flag;
        default: return '';
    }
}

function getCategoryLabel(category) {
    switch (category) {
        case 'capital': return 'Capital City';
        case 'largest_city': return 'Largest City';
        case 'population': return 'Population';
        case 'area': return 'Land Area';
        case 'country_code': return 'Country Code';
        case 'flag': return 'National Flag';
        default: return '';
    }
}

function getQuestionText(clue, category) {
    switch (category) {
        case 'capital': return `Which country has the capital ${clue}?`;
        case 'largest_city': return `Which country's largest city is ${clue}?`;
        case 'population': return `Which country has a population of ${clue}?`;
        case 'area': return `Which country has an area of ${clue}?`;
        case 'country_code': return `Which country has the code "${clue}"?`;
        case 'flag': return `Which country's flag is this?`;
        default: return '';
    }
}

export { countriesData };
export default useGameStore;
