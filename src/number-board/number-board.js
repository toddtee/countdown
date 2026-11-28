import { EVENTS } from '../countdown-app/countdown-app';
import { shuffleArray } from '../utils';
import { LARGE, SMALL } from '../data/numbers';
import { solve_numbers as solveNumbers } from './solver'

// As on the show: six numbers, no more than four of them large, then the target.
export const BOARD_SIZE = 6;
export const MAX_LARGE = 4;

export class NumberBoard extends HTMLElement {
    connectedCallback() {
        this.addEventListener('click', (event) => {
            if (event.target.matches('[value="clear"]')) {
                this.reset();
            }

            if (event.target.matches('[value="large"]')) {
               this.takeLarge();
            }

            if (event.target.matches('[value="small"]')) {
                this.takeSmall();
            }

            if (event.target.matches('[value="target"]')) {
                this.setTarget();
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
                    <button class="button is-rounded is-small" value="large"${this.canTakeLarge ? '' : ' disabled'}>Large <span class="count">${this.largePicked}/${MAX_LARGE}</span></button>
                    <button class="button is-rounded is-small" value="small"${this.canTakeSmall ? '' : ' disabled'}>Small</button>
                    <button class="button is-rounded is-small" value="target"${this.canSetTarget ? '' : ' disabled'}>Target</button>
                    ${this.readyToSolve ? 
                        `<button class="button is-rounded is-small" value="solve">Solution</button>`
                        :
                        ``
                    }
                </div>
                ${this.hint ? `<span class="rule-hint">${this.hint}</span>` : ''}
            </div>
            <div class="board-selection">
                <button value="letters">Letters</button>
                <button value="numbers">Numbers</button>
                <button value="conundrum">Conundrum</button>
            </div>
        </div>
        <div class="board">
            <div class="target"></div>
            <div class="number-selection">
                ${'<div class="number-tile"></div>'.repeat(BOARD_SIZE)}
            </div>
        </div>`.trim();
    }

    get board () {
        return this.querySelector('.board form');
    }

    get numberTiles () {
        return this.querySelectorAll('.number-selection .number-tile');
    }

    get target () {
        return +this.querySelector('.target').innerText
    }

    set target (value) {
        this.querySelector('.target').innerText = value
    }

    get app () {
        return this.closest('countdown-app');
    }

    get readyToSolve () {
        return this.boardFull && this.app.game.target > 100
    }

    get boardFull () {
        return this.app.game.boardNumbers.length >= BOARD_SIZE;
    }

    get largePicked () {
        return this.app.game.boardNumbers.filter(number => LARGE.includes(number)).length;
    }

    // Numbers are locked in once the target is drawn.
    get canPick () {
        return !this.boardFull && !this.app.game.target && !this.rolling;
    }

    get canTakeLarge () {
        return this.canPick && this.largePicked < MAX_LARGE && this.app.game.largeNumbers.length > 0;
    }

    get canTakeSmall () {
        return this.canPick && this.app.game.smallNumbers.length > 0;
    }

    get canSetTarget () {
        return this.boardFull && !this.app.game.target && !this.rolling;
    }

    get hint () {
        if (this.rolling || this.app.game.target) return '';
        if (!this.boardFull) {
            const remaining = BOARD_SIZE - this.app.game.boardNumbers.length;
            const rule = this.largePicked >= MAX_LARGE ? `All ${MAX_LARGE} large numbers are out. ` : '';
            return `${rule}Pick ${remaining} more number${remaining === 1 ? '' : 's'} before the target.`;
        }
        return '';
    }

    setTarget () {
        if (!this.canSetTarget) return;
        this.rolling = true;
        this.render();
        let count = 100;

        const setNumber = () => {
            // Cleared mid-roll.
            if (!this.rolling) return;
            this.target = Math.floor(Math.random()*(999-101+1)+101);
            count--;

            if (count < 1) {
                this.rolling = false;
                const game = {...this.app.game};
                game.target = this.target;
                this.app.game = game;
                this.render();
                return
            }

            requestAnimationFrame(setNumber);
        }

        setNumber();
    }

    reset () {
        this.rolling = false;
        const game = {...this.app.game};
        game.target = this.target = 0;
        game.boardNumbers = [];
        game.largeNumbers = shuffleArray(LARGE);
        game.smallNumbers = shuffleArray(SMALL);
        this.app.game = game;
        this.render();
    }

    takeLarge () {
        if (!this.canTakeLarge) return;
        const game = {...this.app.game}
        const number = game.largeNumbers.pop();
        game.boardNumbers.push(number)
        this.app.game = game;
        this.render();
    }

    takeSmall () {
        if (!this.canTakeSmall) return;
        const game = {...this.app.game}
        const number = game.smallNumbers.pop();
        game.boardNumbers.push(number)
        this.app.game = game;
        this.render();
    }

    render () {
        this.innerHTML = this.template();
        this.target = this.app.game.target;
        const numberTiles = [...this.numberTiles];
        const boardValues = [...this.app.game.boardNumbers, ...Array(BOARD_SIZE - this.app.game.boardNumbers.length).fill('')];

        boardValues.forEach((number, index) => {
            numberTiles[index].innerText = number;
        });
    }

    solve () {
        let numbers = this.app.game.boardNumbers;
        let target = this.app.game.target;
        document.querySelector('modal-number-solution')
            .setSolution(solveNumbers(numbers, target))
    }
}
