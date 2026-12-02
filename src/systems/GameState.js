
export class GameState {
    constructor(totalCollectibles = 10, pointsPerCollectible = 10) {
        this.totalCollectibles = totalCollectibles;
        this.pointsPerCollectible = pointsPerCollectible;

        this.score = 0;
        this.collected = 0;
        this.targetScore = totalCollectibles * pointsPerCollectible;

        this.finished = false;
        this.result = null;
    }

    addPoints() {
        if (this.finished) return;

        this.collected++;
        this.score += this.pointsPerCollectible;

        if (this.score >= this.targetScore) {
            this.finish('victory');
        }
    }

    finish(result) {
        if (this.finished) return;

        this.finished = true;
        this.result = result;
    }

    get remaining() {
        return this.totalCollectibles - this.collected;
    }

    get progress() {
        if (this.totalCollectibles === 0) return 0;

        return (this.collected / this.totalCollectibles) * 100;
    }
}
