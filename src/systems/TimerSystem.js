
export class TimerSystem {
    constructor(duration = 90) {
        this.duration = duration;
        this.remaining = duration;
        this.finished = false;
    }

    update(delta) {
        if (this.finished) return;

        this.remaining = Math.max(0, this.remaining - delta);

        if (this.remaining <= 0) {
            this.remaining = 0;
            this.finished = true;
        }
    }

    get displayTime() {
        const seconds = Math.ceil(this.remaining);
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;

        return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;
    }

    reset() {
        this.remaining = this.duration;
        this.finished = false;
    }
}
