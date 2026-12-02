import * as THREE from 'three';
import { loadModel } from '../loaders/modelLoader.js';
import {
    PATH_SAMPLES,
    PLAZAS,
    PONDS,
    STRUCTURES,
    angleDiff,
    createPlacement,
    createRandom
} from './layout.js';

const MODEL_PATHS = {
    tree: '/models/environment/tree.glb',
    rock: '/models/environment/rock.glb',
    bench: '/models/props/bench.glb',
    trashBin: '/models/props/trash_bin.glb',
    fountain: '/models/environment/fountain.glb',
    gazebo: '/models/structures/gazebo.glb',
    pergola: '/models/structures/pergola.glb',
    fence: '/models/props/fence.glb',
    outdoorFurniture: '/models/props/outdoor-furniture.glb',
    playground: '/models/props/playground.glb',
    swing: '/models/props/swing.glb'
};

const MODEL_SIZES = {
    tree: 5,
    rock: 2.2,
    bench: 3.2,
    trashBin: 1.5,
    fountain: 5,
    gazebo: 7,
    pergola: 6.5,
    fence: 2.4,
    outdoorFurniture: 3.5,
    playground: 5.5,
    swing: 4
};

const DEFAULT_RADIUS = {
    tree: 1.3,
    rock: 0.65,
    bench: 0.9,
    trashBin: 0.45,
    fountain: 2.5,
    gazebo: 3.2,
    pergola: 3,
    fence: 0.9,
    outdoorFurniture: 1.8,
    playground: 3,
    swing: 1.8
};

// Si las bancas se ven "de espaldas" al camino, cambia esto a Math.PI
const BENCH_ROTATION_OFFSET = 0;

const modelCache = new Map();

function getModel(type) {
    if (modelCache.has(type)) {
        return modelCache.get(type);
    }

    const promise = new Promise((resolve, reject) => {
        loadModel(
            MODEL_PATHS[type],
            model => resolve(model),
            error => reject(error)
        );
    });

    modelCache.set(type, promise);

    return promise;
}

function prepareModel(originalModel, type, targetSize) {
    const model = originalModel.clone(true);

    model.traverse(child => {
        if (!child.isMesh) return;

        if (Array.isArray(child.material)) {
            child.material = child.material.map(material => material.clone());
        } else {
            child.material = child.material.clone();
        }

        child.castShadow = true;
        child.receiveShadow = true;
        child.frustumCulled = false;
    });

    const bounds = new THREE.Box3().setFromObject(model);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();

    bounds.getSize(size);
    bounds.getCenter(center);

    const maxDimension = Math.max(size.x, size.y, size.z);

    if (maxDimension <= 0) {
        throw new Error(`Dimensiones inválidas: ${type}`);
    }

    const scale = targetSize / maxDimension;

    model.scale.multiplyScalar(scale);

    model.position.set(
        -center.x * scale,
        -bounds.min.y * scale,
        -center.z * scale
    );

    return model;
}

function addModel(scene, type, x, z, rotation, size) {
    const container = new THREE.Group();

    container.position.set(x, 0, z);
    container.rotation.y = rotation;

    scene.add(container);

    getModel(type)
        .then(originalModel => {
            container.add(prepareModel(originalModel, type, size));
        })
        .catch(error => {
            console.error(`ERROR CARGANDO ${type}:`, error);
            scene.remove(container);
        });

    return container;
}

function faceTo(x, z, targetX, targetZ) {
    return Math.atan2(targetX - x, targetZ - z);
}

function pointAlongPath(pathIndex, u, offset) {
    const { samples } = PATH_SAMPLES[pathIndex];
    const sample = samples[Math.min(samples.length - 1, Math.round(u * (samples.length - 1)))];

    return {
        x: sample.x + -sample.tz * offset,
        z: sample.z + sample.tx * offset,
        pathX: sample.x,
        pathZ: sample.z
    };
}

export function createObstacles(scene, placement = createPlacement()) {
    const rng = createRandom(31337);
    const obstacles = [];

    const counts = {
        trees: 0,
        rocks: 0,
        benches: 0,
        bins: 0,
        fences: 0,
        structures: 0
    };

    function place(type, x, z, {
        radius = DEFAULT_RADIUS[type],
        rotation = 0,
        size = MODEL_SIZES[type],
        solid = true,
        reserve
    } = {}) {
        addModel(scene, type, x, z, rotation, size);

        if (solid) obstacles.push({ x, z, radius });

        placement.reserve(x, z, reserve ?? Math.max(radius, size * 0.4));
    }

    function placeBench(x, z, targetX, targetZ) {
        place('bench', x, z, {
            rotation: faceTo(x, z, targetX, targetZ) + BENCH_ROTATION_OFFSET,
            reserve: 1.7
        });
        counts.benches++;
    }

    function placeBin(x, z, rotation = 0) {
        place('trashBin', x, z, { rotation, reserve: 0.8 });
        counts.bins++;
    }

    /* ----- Estructuras principales (posiciones del diseño original) ----- */

    place('gazebo', STRUCTURES.gazebo.x, STRUCTURES.gazebo.z, { radius: 3.2 });
    place('pergola', STRUCTURES.pergola.x, STRUCTURES.pergola.z, { radius: 3 });
    place('fountain', STRUCTURES.fountain.x, STRUCTURES.fountain.z, { radius: 2.5 });
    place('playground', STRUCTURES.playground.x, STRUCTURES.playground.z, { radius: 3 });
    place('swing', STRUCTURES.swing.x, STRUCTURES.swing.z, { radius: 1.8 });
    place('outdoorFurniture', STRUCTURES.furniture.x, STRUCTURES.furniture.z, { radius: 1.8 });

    // Un segundo columpio dentro del parque infantil
    place('swing', 36, 50, { radius: 1.8, rotation: Math.PI / 2 });

    counts.structures = 7;

    /* ----- Cerca del parque infantil, ahora con puerta de entrada al oeste ----- */

    const fencePositions = [];

    for (let x = 32; x <= 53; x += 3) {
        fencePositions.push([x, 30, 0]);
        fencePositions.push([x, 54, 0]);
    }

    for (let z = 33; z <= 51; z += 3) {
        fencePositions.push([53, z, Math.PI / 2]);
    }

    [33, 36, 39, 45, 48, 51].forEach(z => {
        fencePositions.push([31, z, Math.PI / 2]);
    });

    fencePositions.forEach(([x, z, rotation]) => {
        place('fence', x, z, { rotation, radius: 0.9, reserve: 1.1 });
        counts.fences++;
    });

    /* ----- Plazas: bancas alrededor de la fuente central y de cada estructura ----- */

    [0, 1, 2, 3].forEach(i => {
        const angle = Math.PI / 4 + (i * Math.PI) / 2;
        const x = Math.cos(angle) * 6.2;
        const z = Math.sin(angle) * 6.2;

        placeBench(x, z, 0, 0);

        const binAngle = angle + 0.28;

        placeBin(Math.cos(binAngle) * 7.6, Math.sin(binAngle) * 7.6, rng() * 6);
    });

    const structureBenches = [
        [STRUCTURES.gazebo, [1.55, 3.4]],
        [STRUCTURES.pergola, [Math.PI - 1.55, Math.PI - 3.4]],
        [STRUCTURES.fountain, [1.6, 3.3, 4.6]]
    ];

    structureBenches.forEach(([center, angles]) => {
        angles.forEach(angle => {
            const x = center.x + Math.cos(angle) * 5.3;
            const z = center.z + Math.sin(angle) * 5.3;

            placeBench(x, z, center.x, center.z);
        });

        const binAngle = angles[0] + 0.9;

        placeBin(center.x + Math.cos(binAngle) * 5.4, center.z + Math.sin(binAngle) * 5.4);
    });

    // Dentro del parque infantil: banca para los papás y papelera
    placeBench(49, 34, 40, 42);
    placeBin(34, 32.6);
    placeBin(51, 50);

    /* ----- Bancas y papeleras a lo largo de los caminos ----- */

    const pathBenches = [
        // Camino norte-sur: ambos lados cada cierto tramo
        [0, 0.125, 1], [0, 0.33, -1], [0, 0.33, 1], [0, 0.67, -1], [0, 0.67, 1], [0, 0.875, -1],
        // Camino este-oeste
        [1, 0.125, -1], [1, 0.33, -1], [1, 0.33, 1], [1, 0.67, -1], [1, 0.67, 1], [1, 0.875, 1],
        // Caminos diagonales
        [2, 0.5, 1], [3, 0.5, -1], [4, 0.5, -1], [5, 0.5, 1]
    ];

    pathBenches.forEach(([pathIndex, u, side]) => {
        const width = PATH_SAMPLES[pathIndex].width;
        const spot = pointAlongPath(pathIndex, u, side * (width / 2 + 1.1));

        if (!placement.isFree(spot.x, spot.z, 1.2, { paths: false })) return;

        placeBench(spot.x, spot.z, spot.pathX, spot.pathZ);

        const bin = pointAlongPath(pathIndex, Math.min(0.99, u + 0.035), side * (width / 2 + 0.9));

        if (placement.isFree(bin.x, bin.z, 0.6, { paths: false })) {
            placeBin(bin.x, bin.z, rng() * 6);
        }
    });

    /* ----- Estanques: rocas en la orilla y bancas mirando al agua ----- */

    PONDS.forEach(pond => {
        const rockCount = 7;

        for (let i = 0; i < rockCount; i++) {
            const angle = (i / rockCount) * Math.PI * 2 + rng() * 0.3;

            if (angleDiff(angle, pond.dockAngle) < 0.45) continue;

            const factor = 1.05 + rng() * 0.1;
            const x = pond.x + Math.cos(angle) * pond.rx * factor;
            const z = pond.z + Math.sin(angle) * pond.rz * factor;

            if (!placement.isFree(x, z, 0.8, { ponds: false })) continue;

            const size = 1.1 + rng() * 1.1;

            place('rock', x, z, {
                size,
                radius: size * 0.3,
                rotation: rng() * 6,
                reserve: size * 0.55
            });
            counts.rocks++;
        }

        [pond.dockAngle + 2.3, pond.dockAngle + 3.9].forEach(angle => {
            const x = pond.x + Math.cos(angle) * pond.rx * 1.25;
            const z = pond.z + Math.sin(angle) * pond.rz * 1.25;

            if (!placement.isFree(x, z, 1.5, { ponds: false })) return;

            placeBench(x, z, pond.x, pond.z);
        });
    });

    /* ----- Árboles grandes: línea del borde (diseño original) ----- */

    const trees = [
        [-55, -44], [-55, -22], [-55, 0], [-55, 22], [-55, 44],
        [55, -44], [55, -22], [55, 0], [55, 22], [55, 44],
        [-42, -55], [-20, -55], [20, -55], [42, -55],
        [-42, 55], [-20, 55], [20, 55], [42, 55]
    ];

    trees.forEach(([x, z], index) => {
        place('tree', x, z, {
            rotation: index * 0.7,
            radius: 1.3,
            reserve: 2.2
        });
        counts.trees++;
    });

    // Árboles grandes repartidos por celdas para que ninguna zona quede pelada
    const cell = 28;

    for (let cx = -56; cx < 56; cx += cell) {
        for (let cz = -56; cz < 56; cz += cell) {
            if (rng() < 0.25) continue;

            const spot = placement.find(rng, {
                minX: cx,
                maxX: cx + cell,
                minZ: cz,
                maxZ: cz + cell,
                r: 3.4,
                tries: 60
            });

            if (!spot) continue;

            place('tree', spot.x, spot.z, {
                size: MODEL_SIZES.tree * (0.9 + rng() * 0.3),
                rotation: rng() * 6,
                radius: 1.3,
                reserve: 3
            });
            counts.trees++;
        }
    }

    console.log('ÁRBOLES:', counts.trees);
    console.log('ROCAS:', counts.rocks);
    console.log('BANCAS:', counts.benches);
    console.log('PAPELERAS:', counts.bins);
    console.log('ESTRUCTURAS Y MOBILIARIO:', counts.structures);
    console.log('CERCAS:', counts.fences);

    return obstacles;
}