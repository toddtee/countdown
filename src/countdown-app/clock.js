import introLoopUrl from '../audio/clock-intro-loop.wav';

// The clock video's hand sweeps once in 30 seconds, with the music to match.
export const CLOCK_SECONDS = 30;

// The opening four bars of the music, cut to loop seamlessly back to the start.
// Played in a loop before the video for timers longer than 30 seconds.
let introLoop;
const loadIntroLoop = (context) => introLoop ??= fetch(introLoopUrl)
    .then(response => response.arrayBuffer())
    .then(data => context.decodeAudioData(data))
    .catch(error => {
        introLoop = undefined;
        throw error;
    });

/**
 * Runs the countdown clock for any length of time without changing the music's speed.
 *
 * - Up to 30 seconds: the video starts part way in, so it finishes on time.
 * - Over 30 seconds: the hand waits at the top while the music's opening bars loop,
 *   then the video plays as normal for the final 30 seconds.
 */
export class Clock {
    constructor (video, { onEnded } = {}) {
        this.video = video;
        this.seconds = CLOCK_SECONDS;
        this.elapsedBeforeStart = 0;
        this.running = false;

        video.addEventListener('ended', () => {
            this.running = false;
            this.finished = true;
            onEnded?.();
        });
        video.addEventListener('loadedmetadata', () => {
            if (!this.running && !this.elapsed) this.cueVideo(0);
        });
    }

    // Time spent looping the intro before the video starts.
    get leadIn () {
        return Math.max(0, this.seconds - CLOCK_SECONDS);
    }

    // Where in the video a timer shorter than 30 seconds starts.
    get videoOffset () {
        return Math.max(0, CLOCK_SECONDS - this.seconds);
    }

    get elapsed () {
        if (this.finished) return this.seconds;
        if (!this.running) return this.elapsedBeforeStart;
        if (this.phase === 'lead-in') return this.elapsedBeforeStart + (performance.now() - this.startedAt) / 1000;
        return this.leadIn + this.video.currentTime - this.videoOffset;
    }

    get remaining () {
        return Math.max(0, this.seconds - this.elapsed);
    }

    setSeconds (seconds) {
        this.seconds = seconds;
        this.reset();
    }

    async start () {
        if (this.running || this.finished) return;
        this.running = true;
        const run = this.run = {};

        if (this.elapsedBeforeStart >= this.leadIn) {
            this.playVideo();
            return;
        }

        this.phase = 'lead-in';
        this.startedAt = performance.now();
        // Only a click or key press may start sound, and the video plays later from a timer.
        // Starting both now lets them play once the lead-in is over.
        this.context ??= new AudioContext();
        this.context.resume();
        this.unlockVideo();

        let buffer;
        try {
            buffer = await loadIntroLoop(this.context);
        } catch {
            // Without the loop, count down the lead-in in silence.
        }
        if (this.run !== run) return;

        const elapsed = this.elapsed;
        const remaining = this.leadIn - elapsed;

        if (buffer) {
            // Start part way through the loop so it ends on a bar line, right as the video begins.
            const offset = (((elapsed - this.leadIn) % buffer.duration) + buffer.duration) % buffer.duration;
            this.source = this.context.createBufferSource();
            this.source.buffer = buffer;
            this.source.loop = true;
            this.source.connect(this.context.destination);
            this.source.start(0, offset);
            this.source.stop(this.context.currentTime + remaining);
        }

        this.leadInTimer = setTimeout(() => {
            if (this.run !== run) return;
            this.playVideo();
        }, remaining * 1000);
    }

    pause () {
        if (!this.running) return;
        this.elapsedBeforeStart = this.elapsed;
        this.stop();
    }

    reset () {
        this.stop();
        this.finished = false;
        this.elapsedBeforeStart = 0;
        this.cueVideo(0);
    }

    // Everything that start() set going.
    stop () {
        this.running = false;
        this.run = null;
        clearTimeout(this.leadInTimer);
        this.stopIntroLoop();
        this.video.pause();
    }

    stopIntroLoop () {
        try {
            this.source?.stop();
        } catch {
            // Older browsers throw if it has already stopped.
        }
        this.source = null;
    }

    playVideo () {
        this.stopIntroLoop();
        this.phase = 'video';
        this.cueVideo(this.elapsedBeforeStart);
        this.video.play();
    }

    // Shows the clock as it should look `elapsed` seconds into the timer.
    cueVideo (elapsed) {
        const time = this.videoOffset + Math.max(0, elapsed - this.leadIn);
        if (this.video.readyState > 0) this.video.currentTime = time;
    }

    // Browsers like Safari only let a video play with sound once it has been played from a click.
    unlockVideo () {
        if (this.videoUnlocked) return;
        this.videoUnlocked = true;
        const { video } = this;
        const time = video.currentTime;
        video.muted = true;
        video.play()
            .then(() => {
                if (this.phase === 'lead-in') {
                    video.pause();
                    video.currentTime = time;
                }
            })
            .catch(() => {})
            .finally(() => { video.muted = false; });
    }
}
