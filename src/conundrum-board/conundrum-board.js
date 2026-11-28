import { EVENTS } from '../countdown-app/countdown-app';
import { CATEGORIES, DEFAULT_CATEGORY, categoryLabel, isShowCategory, loadConundrums, presentConundrum } from '../data/conundrums';

export class ConundrumBoard extends HTMLElement {
    connectedCallback() {
        this.addEventListener('click', (event) => {
            if (event.target.matches('[value="reveal"]')) {
                this.state = 'reveal';
            }

            if (event.target.matches('[value="new"]')) {
                event.stopPropagation();
                this.state = '';
                this.getNewConundrum();
            }

            if (event.target.matches('[value="clear"]')) {
                this.reset();
            }
        })

        this.addEventListener('change', (event) => {
            if (event.target.matches('[name="category"]')) {
                const game = this.app.game;
                game.conundrumCategory = event.target.value;
                this.app.game = game;
                // Warm the list so New Conundrum is instant, then hand the keyboard back to the shortcuts.
                loadConundrums(game.conundrumCategory);
                event.target.blur();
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
                    <label class="select is-rounded is-small">
                        <span class="select-label">Subject</span>
                        <select name="category" aria-label="Conundrum subject">
                            ${CATEGORIES.map(({ value, label }) => `<option value="${value}"${value === this.category ? ' selected' : ''}>${label}</option>`).join('')}
                        </select>
                    </label>
                    <button class="button is-rounded is-small" value="new">New Conundrum</button>
                    ${this.app.game?.boardConundrum ? `<button class="button is-rounded is-small" value="reveal">Reveal</button>` : ``}
                </div>
                ${this.message ? `<span class="rule-hint">${this.message}</span>` : ''}
            </div>
            <div class="board-selection">
                <button value="letters">Letters</button>
                <button value="numbers">Numbers</button>
                <button value="conundrum">Conundrum</button>
            </div>
        </div>
        <div class="board">
            ${this.shownCategory ? `<div class="conundrum-category">${this.shownCategory}</div>` : ''}
            <div class="conundrum-board">
                ${'<div class="letter-tile"></div>'.repeat(this.boardLength)}
            </div>
            <div class="answer-board">
                ${'<div class="letter-tile"></div>'.repeat(this.boardLength)}
            </div>
        </div>`.trim();
    }

    get state () {
        return this.getAttribute('state')
    }

    set state (value) {
        return this.setAttribute('state', value)
    }

    get category () {
        return this.app.game?.conundrumCategory ?? DEFAULT_CATEGORY;
    }

    // Name the subject on the board, as a clue. Everyday and General conundrums could be anything.
    get shownCategory () {
        const category = this.app.game?.boardConundrum?.category;
        return category && !isShowCategory(category) ? categoryLabel(category) : '';
    }

    get conundrumBoard () {
        return this.querySelector('.conundrum-board');
    }

    get answerBoard () {
        return this.querySelector('.answer-board');
    }

    get app () {
        return this.closest('countdown-app');
    }
    
    get boardLength () {
        if (!this.app.game || !this.app.game.boardConundrum) {
            return 9;
        }

        return this.app.game.boardConundrum.word.length;
    }

    async getNewConundrum () {
        const category = this.category;
        const conundrums = await loadConundrums(category);
        const game = this.app.game;
        const used = new Set(game.usedConundrums);
        const unused = conundrums.filter(conundrum => !used.has(conundrum.answer));

        if (unused.length < 1) {
            this.message = `That's every ${categoryLabel(category)} conundrum this game. Try another subject, or start a new game.`;
            this.render();
            return;
        }

        this.message = '';
        const conundrum = presentConundrum(unused[Math.floor(Math.random() * unused.length)]);
        game.usedConundrums.push(conundrum.answer);
        game.boardConundrum = conundrum;
        this.app.game = game;
        this.render();
    }

    reset () {
        this.state = '';
        this.message = '';
        const game = this.app.game;
        game.boardConundrum = null;
        this.app.game = game;
        this.render();
    }

    render () {
        this.innerHTML = this.template();
        
        if (!this.app.game.boardConundrum) {
            return
        }

        this.app.game.boardConundrum.word
            .split('')
            .forEach((letter, index) => {
                this.conundrumBoard.querySelectorAll('.letter-tile')[index].innerText = letter;
        })

        this.app.game.boardConundrum.answer
            .split('')
            .forEach((letter, index) => {
                this.answerBoard.querySelectorAll('.letter-tile')[index].innerText = letter;
        })
    }
}
