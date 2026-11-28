// Drops any conundrum whose scramble or answer contains a banned fragment.
// Run with: node scripts/clean-conundrums.js
import { readFileSync, writeFileSync } from 'node:fs';
import { isClean } from '../src/data/banned-fragments.js';

const path = new URL('../src/data/classic-conundrums.json', import.meta.url);
const conundrums = JSON.parse(readFileSync(path, 'utf8'));
const clean = conundrums.filter(({ word, answer }) => isClean(word) && isClean(answer));

writeFileSync(path, `[\n${clean.map(conundrum => `  ${JSON.stringify(conundrum)}`).join(',\n')}\n]\n`);
console.log(`Kept ${clean.length} of ${conundrums.length} conundrums.`);
