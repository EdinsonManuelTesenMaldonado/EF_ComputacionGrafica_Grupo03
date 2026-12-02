
import { Collectible } from '../entities/Collectible.js';

export class CollectionSystem {
    constructor(scene, robot, gameState, hud, timer) {
        this.scene = scene;
        this.robot = robot;
        this.gameState = gameState;
        this.hud = hud;
        this.timer = timer;

        this.collectionRadius = 1.5;

        const positions = [
            [-38, -40],
            [38, -40],
            [-44, -12],
            [44, -12],
            [-42, 20],
            [42, 20],
            [-27, 40],
            [27, 40],
            [-8, -49],
            [8, 49]
        ];

        const types = [
            'bottle',
            'can',
            'paper',
            'bottle',
            'can',
            'paper',
            'bottle',
            'can',
            'paper',
            'bottle'
        ];

        this.collectibles = positions.map((position, index) => {
            return new Collectible(
                scene,
                position,
                types[index],
                index
            );
        });
    }

    update(delta) {
        if (this.gameState.finished) return;

        const robotPosition = this.robot.position;

        if (!robotPosition) return;

        for (let i = this.collectibles.length - 1; i >= 0; i--) {
            const collectible = this.collectibles[i];

            collectible.update(delta);

            const dx =
                robotPosition.x - collectible.object.position.x;

            const dz =
                robotPosition.z - collectible.object.position.z;

            const distance = Math.hypot(dx, dz);

            if (distance <= this.collectionRadius) {
                collectible.remove();

                this.collectibles.splice(i, 1);

                this.gameState.addPoints();

                this.hud.update(
                    this.gameState,
                    this.timer ? this.timer.remaining : 90
                );

                console.log(
                    `RESIDUO RECOGIDO: ${this.gameState.collected}/${this.gameState.totalCollectibles} | PUNTOS: ${this.gameState.score}`
                );
            }
        }
    }
}
