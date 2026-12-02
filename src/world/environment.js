
import { createTerrain } from './terrain.js';
import { createObstacles } from './obstacles.js';
import { createVegetation } from './vegetation.js';

export function createEnvironment(scene) {
    createTerrain(scene);
    createVegetation(scene);

    const obstacles = createObstacles(scene);

    return obstacles;
}
