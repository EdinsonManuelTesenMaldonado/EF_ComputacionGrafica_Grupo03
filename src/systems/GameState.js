
export class GameState {
    constructor(totalCollectibles = 10, pointsPerCollectible = 10) {
        this.totalCollectibles = totalCollectibles;
        this.pointsPerCollectible = pointsPerCollectible;

        this.score = 0;
        this.collected = 0;
        this.targetScore = totalCollectibles * pointsPerCollectible;
        this.finished = false;
    }

    addPoints() {
        if (this.finished) return;

        this.collected++;
        this.score += this.pointsPerCollectible;

        if (this.score >= this.targetScore) {
            this.finished = true;
        }
    }

    get remaining() {
        return this.totalCollectibles - this.collected;
    }

    get progress() {
        return (this.collected / this.totalCollectibles) * 100;
    }
}
