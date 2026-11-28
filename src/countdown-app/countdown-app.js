import { Storage } from '../storage';
import { CONSONANTS } from '../data/consonants';
import { DEFAULT_CATEGORY, loadConundrums } from '../data/conundrums';
import { VOWELS } from '../data/vowels';
import { LARGE, SMALL } from '../data/numbers';
import { shuffleArray } from '../utils';
import { SHORTCUTS } from '../shortcuts';
import clockVideo from '../videos/countdown-clock.mp4';
import clockPoster from '../images/countdown-clock-placeholder.jpg';
import { CLOCK_SECONDS, Clock } from './clock';

export const TIMER_OPTIONS = [15, 30, 45, 60, 90, 120];

export const EVENTS = {
    NEW_GAME_CREATED: 'new-game-created',
    GAME_LOADED: 'game-loaded',
    NEW_GAME_REQUESTED: 'new-game-requested'
}

const formatTime = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export class CountdownApp extends HTMLElement {
    static get observedAttributes () {
        return ['board'];
    }

    template = () => {
        return `
        <video src="${clockVideo}" preload="auto" poster="${clockPoster}" playsinline></video>
        <div class="game-controls">
            <div class="controls">
                <button class="button is-rounded is-small" value="new">New Game</button>
                <button class="button is-rounded is-small" value="play"><svg class="button-icon icon-play"><use href="#icon-play"></use></svg> Start Clock</button>
                <button class="button is-rounded is-small" value="pause"><svg class="button-icon icon-pause"><use href="#icon-pause"></use></svg> Pause Clock</button>
                <button class="button is-rounded is-small" value="reset"><svg class="button-icon icon-reset"><use href="#icon-reset"></use></svg> Reset Clock</button>
                <label class="select is-rounded is-small timer-select">
                    <span class="select-label">Timer</span>
                    <select name="timer" aria-label="Timer length">
                        ${TIMER_OPTIONS.map(seconds => `<option value="${seconds}"${seconds === this.timerSeconds ? ' selected' : ''}>${formatTime(seconds)}</option>`).join('')}
                    </select>
                </label>
                <span class="time-remaining" aria-live="off"></span>
                <button class="button is-rounded is-small shortcuts-button" value="shortcuts"><svg class="button-icon"><use href="#icon-keyboard"></use></svg> Shortcuts</button>
                <button class="button is-rounded is-small fullscreen-button" value="fullscreen">
                    <svg class="button-icon icon-expand"><use href="#icon-expand"></use></svg>
                    <svg class="button-icon icon-compress"><use href="#icon-compress"></use></svg>
                    Fullscreen
                </button>
            </div>
        </div>
        <letter-board></letter-board>
        <number-board></number-board>
        <conundrum-board></conundrum-board>
        <modal-welcome></modal-welcome>
        <modal-new-game></modal-new-game>
        <modal-letter-solution></modal-letter-solution>
        <modal-number-solution></modal-number-solution>
        <modal-shortcuts></modal-shortcuts>`
    }

    connectedCallback() {
        if (this.game) {
            this.loadGame();
        }

        this.addEventListener('click', (event) => {
            // detail is 0 for keyboard and scripted clicks. A mouse click would otherwise leave focus
            // behind for the next key press (a shortcut, or Esc on a modal) to paint a focus ring on.
            if (event.detail > 0) event.target.closest('button')?.blur();

            if (event.target.matches('[value="new"]')) {
                this.dispatchEvent(new Event(EVENTS.NEW_GAME_REQUESTED));
            }

            if (event.target.matches('[value="reset"]')) {
                this.countingState = '';
                this.clock.reset();
                this.updateTimeRemaining();
            }

            if (event.target.matches('[value="play"]')) {
                // Once time's up, Start Clock goes round again.
                if (this.clock.finished) this.clock.reset();
                this.countingState = 'counting';
                this.clock.start();
            }

            if (event.target.matches('[value="pause"]')) {
                this.countingState = 'paused';
                this.clock.pause();
                this.updateTimeRemaining();
            }

            if (event.target.matches('[value="fullscreen"]')) {
                document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
            } 

            if (event.target.matches('[value="shortcuts"]')) {
                this.querySelector('modal-shortcuts').toggle(true);
            }

            if (event.target.matches('[value="letters"]')) {
                this.board = 'letters';
            } 

            if (event.target.matches('[value="numbers"]')) {
                this.board = 'numbers';
            } 

            if (event.target.matches('[value="conundrum"]')) {
                this.board = 'conundrum';
            } 
        })

        // Boards re-render their buttons on every change, so label them whenever the DOM changes.
        new MutationObserver(this.labelShortcuts).observe(this, { childList: true, subtree: true });

        document.addEventListener('keydown', this.onKeydown);

        // A button focused by an earlier click would otherwise also press on Space's keyup.
        document.addEventListener('keyup', (event) => {
            if (event.key === ' ') event.preventDefault();
        });

        this.addEventListener('change', (event) => {
            if (event.target.matches('[name="timer"]')) {
                // A new length starts the clock afresh.
                this.countingState = '';
                this.timerSeconds = +event.target.value;
                // Hand the keyboard back to the shortcuts.
                event.target.blur();
            }
        });

        this.render()

        this.clock = new Clock(this.video, {
            onEnded: () => {
                this.countingState = 'paused';
                this.updateTimeRemaining();
            }
        });
        this.clock.setSeconds(this.timerSeconds);

        // The video's timeupdate doesn't fire while the intro loops, so tick the readout ourselves.
        setInterval(() => {
            if (this.clock.running) this.updateTimeRemaining();
        }, 200);
        this.updateTimeRemaining();
    }

    get timerSeconds () {
        const seconds = Storage.getItem('timerSeconds');
        return TIMER_OPTIONS.includes(seconds) ? seconds : CLOCK_SECONDS;
    }

    set timerSeconds (seconds) {
        Storage.setItem('timerSeconds', seconds);
        this.clock.setSeconds(seconds);
        this.updateTimeRemaining();
    }

    // The clock face only has 30 seconds marked on it, so show the real time left alongside.
    updateTimeRemaining = () => {
        const label = this.querySelector('.time-remaining');
        if (!label) return;
        label.textContent = this.clock.finished ? "Time's up!" : formatTime(Math.ceil(this.clock.remaining));
    }

    onKeydown = (event) => {
        if (event.metaKey || event.ctrlKey || event.altKey) return;

        // Leave a focused dropdown to the keyboard.
        if (event.target.matches?.('select')) return;

        const key = event.key === '?' ? '/' : event.key.length === 1 ? event.key.toLowerCase() : event.key;
        const openModal = this.querySelector('.modal.is-active');

        if (openModal) {
            const isShortcuts = openModal.closest('modal-shortcuts');
            if (key === 'Escape' || (isShortcuts && key === '/')) {
                event.preventDefault();
                openModal.querySelector('[data-action="dismiss"]')?.click();
            }
            if (key === 'f') {
                event.preventDefault();
                if (!event.repeat) this.querySelector('[value="fullscreen"]').click();
            }
            // Stops a focused button behind the modal pressing, while leaving the modal's own links usable.
            if (key === 'Enter' && !openModal.contains(document.activeElement)) {
                event.preventDefault();
            }
            return;
        }

        const targets = SHORTCUTS
            .filter(shortcut => shortcut.key === key && shortcut.target)
            .map(shortcut => shortcut.target);
        if (!targets.length) return;

        // Even with nothing to press, stop Enter/Space activating whichever button was last clicked.
        event.preventDefault();
        if (event.repeat) return;

        [...this.querySelectorAll(targets.join(', '))]
            // No rects means display: none here or on an ancestor. checkVisibility() would read better, but needs Safari 17.4.
            .find(button => button.getClientRects().length)
            ?.click();
    }

    labelShortcuts = () => {
        for (const shortcut of SHORTCUTS) {
            const ariaKey = shortcut.key === ' ' ? 'Space' : shortcut.key.length === 1 ? shortcut.key.toUpperCase() : shortcut.key;

            this.querySelectorAll(shortcut.target).forEach(button => {
                button.dataset.shortcut = shortcut.label;
                button.setAttribute('aria-keyshortcuts', ariaKey);
            });
        }
    }

    get game () {
        return Storage.getItem('game');
    }

    set game (data) {
        Storage.setItem('game', data);
    }

    get countingState () {
        return this.getAttribute('counting-state');
    }

    set countingState (value) {
        this.setAttribute('counting-state', value);
    }

    get video () {
        return this.querySelector('video');
    }

    get board () {
        return this.getAttribute('board')
    }

    set board (value) {
        return this.setAttribute('board', value)
    }

    attributeChangedCallback (name) {
        if (name === 'board') {
            const game = this.game;
            game.board = this.board;
            this.game = game;
        }
    }

    loadGame () {
        const game = this.game;

        // Older saves held the whole shuffled list, or indexes into it, and may come from a Cats game.
        if (!game.conundrumCategory) {
            game.conundrumCategory = DEFAULT_CATEGORY;
            game.usedConundrums = [];
            if (game.boardConundrum && !game.boardConundrum.category) game.boardConundrum = null;
            delete game.conundrums;
            delete game.conundrumSet;
            this.game = game;
        }

        loadConundrums(game.conundrumCategory);
        this.board = game.board;
        this.dispatchEvent(new Event(EVENTS.GAME_LOADED));
    }

    createNewGame () {
        this.game = {
            consonants: shuffleArray(shuffleArray(shuffleArray(shuffleArray(CONSONANTS)))),
            conundrumCategory: DEFAULT_CATEGORY,
            usedConundrums: [],
            vowels: shuffleArray(VOWELS),
            boardLetters: [],
            board: 'letters',
            largeNumbers: shuffleArray(LARGE),
            smallNumbers: shuffleArray(SMALL),
            boardNumbers: [],
            target: 0,
            boardConundrum: null
        }

        loadConundrums(this.game.conundrumCategory);

        this.dispatchEvent(new CustomEvent(EVENTS.NEW_GAME_CREATED, {
            bubbles: true,
            detail: {
                gameMode: 'Classroom'
            }
        }));

        this.board = this.game.board;
    }

    render () {
        this.innerHTML = this.template();
    }
}