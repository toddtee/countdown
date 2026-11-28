import classicUrl from './classic-conundrums.json?url';
import everydayUrl from './everyday-conundrums.json?url';
import SUBJECT_WORDS from './subject-conundrums.json';
import { isClean } from './banned-fragments';
import { shuffleArray } from '../utils';

export const CATEGORIES = [
    { value: 'everyday', label: 'Everyday' },
    { value: 'general', label: 'General' },
    { value: 'maths', label: 'Maths' },
    { value: 'science', label: 'Science' },
    { value: 'sport', label: 'Sport' },
    { value: 'music', label: 'Music' },
    { value: 'geography', label: 'Geography' },
    { value: 'english', label: 'English' },
    { value: 'history', label: 'History' }
];

export const DEFAULT_CATEGORY = 'everyday';

// Categories drawn from the show, which keep its scrambles and aren't named on the board.
const SHOW_CATEGORIES = { everyday: everydayUrl, general: classicUrl };

export const isShowCategory = (value) => value in SHOW_CATEGORIES;

export const categoryLabel = (value) => CATEGORIES.find(category => category.value === value)?.label;

// Shuffle until the scramble neither gives the answer away nor spells anything a class would snigger at.
const scramble = (answer) => {
    for (let attempt = 0; attempt < 500; attempt++) {
        const word = shuffleArray([...answer]).join('');
        if (word !== answer && isClean(word)) return word;
    }
    return [...answer].sort().join('');
};

const requests = {};

const loadShowCategory = (category) => requests[category] ??= fetch(SHOW_CATEGORIES[category])
    .then(response => response.json())
    .catch(error => {
        delete requests[category];
        throw error;
    });

// Resolves to the answers available in a category. General draws from the show's conundrums
// (already screened by scripts/clean-conundrums.js), and Everyday from the ones with familiar
// answers (scripts/everyday-conundrums.py). Subjects scramble their word lists afresh.
export const loadConundrums = async (category = DEFAULT_CATEGORY) => {
    if (SUBJECT_WORDS[category]) {
        return SUBJECT_WORDS[category].map(answer => ({ answer, category }));
    }
    const showCategory = isShowCategory(category) ? category : DEFAULT_CATEGORY;
    return (await loadShowCategory(showCategory)).map(conundrum => ({ ...conundrum, category: showCategory }));
};

// The scramble to show for a conundrum picked from loadConundrums().
export const presentConundrum = (conundrum) => ({
    category: conundrum.category,
    answer: conundrum.answer,
    word: conundrum.word ?? scramble(conundrum.answer)
});
