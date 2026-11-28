import classicUrl from './classic-conundrums.json?url';
import SUBJECT_WORDS from './subject-conundrums.json';
import { isClean } from './banned-fragments';
import { shuffleArray } from '../utils';

export const CATEGORIES = [
    { value: 'general', label: 'General' },
    { value: 'maths', label: 'Maths' },
    { value: 'science', label: 'Science' },
    { value: 'sport', label: 'Sport' },
    { value: 'music', label: 'Music' },
    { value: 'geography', label: 'Geography' },
    { value: 'english', label: 'English' },
    { value: 'history', label: 'History' }
];

export const DEFAULT_CATEGORY = 'general';

export const categoryLabel = (value) => CATEGORIES.find(category => category.value === value)?.label;

// Shuffle until the scramble neither gives the answer away nor spells anything a class would snigger at.
const scramble = (answer) => {
    for (let attempt = 0; attempt < 500; attempt++) {
        const word = shuffleArray([...answer]).join('');
        if (word !== answer && isClean(word)) return word;
    }
    return [...answer].sort().join('');
};

let classicRequest;

const loadClassic = () => classicRequest ??= fetch(classicUrl)
    .then(response => response.json())
    .catch(error => {
        classicRequest = undefined;
        throw error;
    });

// Resolves to the answers available in a category. General draws from the show's conundrums
// (already screened by scripts/clean-conundrums.js); subjects scramble their word lists afresh.
export const loadConundrums = async (category = DEFAULT_CATEGORY) => {
    if (SUBJECT_WORDS[category]) {
        return SUBJECT_WORDS[category].map(answer => ({ answer, category }));
    }
    return (await loadClassic()).map(conundrum => ({ ...conundrum, category: DEFAULT_CATEGORY }));
};

// The scramble to show for a conundrum picked from loadConundrums().
export const presentConundrum = (conundrum) => ({
    category: conundrum.category,
    answer: conundrum.answer,
    word: conundrum.word ?? scramble(conundrum.answer)
});
