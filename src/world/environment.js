import { createTerrain } from './terrain.js';
import { createObstacles } from './obstacles.js';
import { createParkDetails } from './parkdetails.js';
import { createVegetation } from './vegetation.js';
import { createPlacement } from './layout.js';

export function createEnvironment(scene) {
    // Registro compartido: cada módulo reserva su espacio y el siguiente lo respeta
    const placement = createPlacement();

    createTerrain(scene);

    // Orden importante: primero lo grande y fijo, al final la vegetación que rellena huecos
    const modelObstacles = createObstacles(scene, placement);
    const detailObstacles = createParkDetails(scene, placement);
    const vegetationObstacles = createVegetation(scene, placement);

    return [
        ...modelObstacles,
        ...detailObstacles,
        ...vegetationObstacles
    ];
}