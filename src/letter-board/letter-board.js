import { EVENTS } from '../countdown-app/countdown-app'
import { loadWords } from '../data/words'
import { longestWords } from './longest-words'
import { VOWELS } from '../data/vowels'

// As on the show: nine letters, with at least three vowels and four consonants.
export const BOARD_SIZE = 9;
export const MIN_VOWELS = 3;
export const MIN_CONSONANTS = 4;

const isVowel = (letter) => VOWELS.includes(letter);

export class LetterBoard extends HTMLElement {
    connectedCallback() {
        this.addEventListener('click', (event) => {
            if (event.target.matches('[value="clear"]')) {
                this.reset()
            }

            if (event.target.matches('[value="consonant"]')) {
                this.takeConsonant();
            }

            if (event.target.matches('[value="vowel"]')) {
                this.takeVowel();
            }

            if (event.target.matches('[value="solve"]')) {
                this.solve();
            }
        })

        this.app.addEventListener(EVENTS.NEW_GAME_CREATED, () => {
            this.render();
        });

        this.app.addEventListener(EVENTS.GAME_LOADED, () => {
            this.render();
        });

        if (this.app.game) {
            this.render();
        }
    }
    template = () => {
        return `
        <div class="board-controls">
            <div class="controls">
                <button class="button is-rounded is-small" value="clear">Clear Board</button>
                <div>
                    <button class="button is-rounded is-small" value="consonant"${this.canTakeConsonant ? '' : ' disabled'}>Consonant <span class="count consonant-count"></span></button>
                    <button class="button is-rounded is-small" value="vowel"${this.canTakeVowel ? '' : ' disabled'}>Vowel <span class="count vowel-count"></span></button>
                    ${this.boardFull ? `<button class="button is-rounded is-small" value="solve">Dictionary Corner</button>` : ``}
                </div>
                ${this.hint ? `<span class="rule-hint">${this.hint}</span>` : ''}
            </div>
            <div class="board-selection">
            <button value="letters">Letters</button>
            <button value="numbers">Numbers</button>
            <button value="conundrum">Conundrum</button>
            </div>
        </div>
        <div class="letter-selection">
            ${'<div class="letter-tile"></div>'.repeat(BOARD_SIZE)}
        </div>`.trim();
    }

    get boardFull () {
        return this.app.game.boardLetters.length >= BOARD_SIZE;
    }

    get vowelsPicked () {
        return this.app.game.boardLetters.filter(isVowel).length;
    }

    get consonantsPicked () {
        return this.app.game.boardLetters.length - this.vowelsPicked;
    }

    // Each pick must leave room for the other kind's minimum.
    get canTakeVowel () {
        return !this.boardFull
            && this.app.game.vowels.length > 0
            && this.vowelsPicked < BOARD_SIZE - MIN_CONSONANTS;
    }

    get canTakeConsonant () {
        return !this.boardFull
            && this.app.game.consonants.length > 0
            && this.consonantsPicked < BOARD_SIZE - MIN_VOWELS;
    }

    get hint () {
        if (this.boardFull) return '';
        if (!this.canTakeVowel && !this.canTakeConsonant) return 'The letter decks have run out. Start a new game for a fresh deck.';
        if (!this.canTakeVowel) return `At least ${MIN_CONSONANTS} consonants are needed, so it's consonants from here.`;
        if (!this.canTakeConsonant) return `At least ${MIN_VOWELS} vowels are needed, so it's vowels from here.`;
        return '';
    }

    render () {
        this.innerHTML = this.template();

        // Fetch the word list while the clock runs so the solution appears instantly.
        if (this.boardFull) loadWords();

        const letterTiltes = [...this.board.querySelectorAll('.letter-tile')]

        this.querySelector('.consonant-count').innerText = this.app.game.consonants.length;
        this.querySelector('.vowel-count').innerText = this.app.game.vowels.length;

        const boardValues = [...this.app.game.boardLetters, ...Array(BOARD_SIZE - this.app.game.boardLetters.length).fill('')];

        boardValues.forEach((letter, index) => {
            letterTiltes[index].innerText = letter;
        });
    }

    takeConsonant () {
        if (!this.canTakeConsonant) return
        const game = {...this.app.game}
        const consonant = game.consonants.pop();
        game.boardLetters.push(consonant)
        this.app.game = game;
        this.render();
    }

    takeVowel () {
        if (!this.canTakeVowel) return
        const game = {...this.app.game}
        const vowel = game.vowels.pop();
        game.boardLetters.push(vowel)
        this.app.game = game;
        this.render();
    }

    async solve () {
        const words = await loadWords();
        document.querySelector('modal-letter-solution')
            .setSolution(longestWords(words, this.app.game.boardLetters.join('')));
    }

    reset () {
        const game = {...this.app.game};
        game.boardLetters = [];
        this.app.game = game;
        this.render();
    }

    get board () {
        return this.querySelector('.letter-selection');
    }

    get app () {
        return this.closest('countdown-app');
    }
}
