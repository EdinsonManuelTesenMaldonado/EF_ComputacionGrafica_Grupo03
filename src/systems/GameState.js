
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

        if (this.collected >= this.totalCollectibles) return;

        this.collected++;
        this.score += this.pointsPerCollectible;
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

    get allCollected() {
        return this.collected >= this.totalCollectibles;
    }
}
