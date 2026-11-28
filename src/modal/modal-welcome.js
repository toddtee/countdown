import { EVENTS } from '../countdown-app/countdown-app';

export class ModalWelcome extends HTMLElement {
    connectedCallback() {
        this.addEventListener('click', (event) => {
            if (event.target.matches('[data-action="play"]')) {
                event.preventDefault();
                this.app.createNewGame();
            }
        })
        
        this.app.addEventListener(EVENTS.NEW_GAME_CREATED, () => {
            this.render();
        });

        this.render();
    }

    get app () {
        return this.closest('countdown-app');
    }

    template = () => `
        <div class="modal${!this.app.game ? ' is-active' : ''}">
            <div class="modal-background"></div>
                <div class="modal-content">
                    <div class="card">
                        <div class="card-content">
                            <div class="content">
                                <h4>Welcome to Countdown &mdash; a classroom game of letters, numbers and conundrums.</h4>
                                Set the clock to suit your class, and pick a subject for the conundrums &mdash; Maths, Science, Sport, Music and more &mdash; to give students a head start on the answer.
                            </div>
                        </div>
                        <footer class="card-footer">
                            <a href="#" data-action="play" class="card-footer-item">Play Countdown</a>
                        </footer>
                    </div>
                </div>
            </div>
        </div>
        `.trim()

    render() {
        this.innerHTML = this.template();
    }
}