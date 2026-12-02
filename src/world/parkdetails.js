import * as THREE from 'three';
import {
    PATH_SAMPLES,
    PLAZAS,
    PONDS,
    PLAYGROUND,
    animate,
    createPlacement,
    createRandom,
    pathClearance
} from './layout.js';

const mat = (color, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.9, ...extra });

const M = {
    stone: mat(0xbdb7a7),
    stoneDark: mat(0x8d887b),
    wood: mat(0x8a5a36),
    woodDark: mat(0x5d3b24),
    metal: mat(0x2f3a3f, { roughness: 0.5, metalness: 0.4 }),
    lampGlow: new THREE.MeshStandardMaterial({
        color: 0xfff1c4,
        emissive: 0xffcf70,
        emissiveIntensity: 0.9,
        roughness: 0.4
    }),
    water: new THREE.MeshStandardMaterial({
        color: 0x4cabc0,
        roughness: 0.2,
        metalness: 0.1,
        transparent: true,
        opacity: 0.85
    }),
    droplet: new THREE.MeshStandardMaterial({
        color: 0xcdf1f5,
        transparent: true,
        opacity: 0.8,
        roughness: 0.1
    }),
    hedge: mat(0x2f6f35),
    hedgeLight: mat(0x3f8741),
    sand: mat(0xe3cf9a),
    soil: mat(0x5a3d28),
    red: mat(0xd9534f),
    white: mat(0xf4efe2),
    basket: mat(0x9c6b3a),
    duckBody: mat(0x8b7355),
    duckHead: mat(0x2e6b4f),
    duckBeak: mat(0xf0a030),
    green: mat(0x4c8a35),
    blue: mat(0x4a7fc1),
    yellow: mat(0xe7c84c)
};

function part(geometry, material, x = 0, y = 0, z = 0) {
    const mesh = new THREE.Mesh(geometry, material);

    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    return mesh;
}

function createTextTexture(text, { width = 512, height = 128, bg = '#e8d6a6', fg = '#4a2f17' } = {}) {
    const canvas = document.createElement('canvas');

    canvas.width = width;
    canvas.height = height;

    const context = canvas.getContext('2d');

    context.fillStyle = bg;
    context.fillRect(0, 0, width, height);

    context.strokeStyle = fg;
    context.lineWidth = 6;
    context.strokeRect(6, 6, width - 12, height - 12);

    let fontSize = Math.floor(height * 0.5);

    context.font = `bold ${fontSize}px sans-serif`;

    while (context.measureText(text).width > width - 50 && fontSize > 12) {
        fontSize -= 2;
        context.font = `bold ${fontSize}px sans-serif`;
    }

    context.fillStyle = fg;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(text, width / 2, height / 2 + 3);

    const texture = new THREE.CanvasTexture(canvas);

    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;

    return texture;
}

function createCheckerTexture(colorA, colorB) {
    const canvas = document.createElement('canvas');

    canvas.width = 128;
    canvas.height = 128;

    const context = canvas.getContext('2d');
    const cell = 16;

    for (let row = 0; row < 8; row++) {
        for (let col = 0; col < 8; col++) {
            context.fillStyle = (row + col) % 2 === 0 ? colorA : colorB;
            context.fillRect(col * cell, row * cell, cell, cell);
        }
    }

    const texture = new THREE.CanvasTexture(canvas);

    texture.colorSpace = THREE.SRGBColorSpace;

    return texture;
}

/* ---------- Geometrías compartidas ---------- */

const G = {
    lampBase: new THREE.CylinderGeometry(0.17, 0.22, 0.28, 8),
    lampPole: new THREE.CylinderGeometry(0.05, 0.07, 3.3, 8),
    lampHead: new THREE.BoxGeometry(0.4, 0.5, 0.4),
    lampCap: new THREE.ConeGeometry(0.34, 0.28, 4),
    hedgeBox: new THREE.BoxGeometry(1.9, 0.95, 0.9),
    hedgeBump: new THREE.SphereGeometry(0.5, 8, 6),
    plank: new THREE.BoxGeometry(1.7, 0.07, 0.34),
    post: new THREE.CylinderGeometry(0.07, 0.07, 0.8, 6)
};

/* ---------- Piezas ---------- */

function buildLamp() {
    const group = new THREE.Group();

    group.add(part(G.lampBase, M.metal, 0, 0.14, 0));
    group.add(part(G.lampPole, M.metal, 0, 1.8, 0));
    group.add(part(G.lampHead, M.lampGlow, 0, 3.55, 0));
    group.add(part(G.lampCap, M.metal, 0, 3.94, 0));

    group.children[3].rotation.y = Math.PI / 4;

    return group;
}

function addCentralFountain(scene) {
    const group = new THREE.Group();

    const basin = part(new THREE.CylinderGeometry(3, 3.15, 0.65, 32), M.stone, 0, 0.325, 0);
    const lip = part(new THREE.TorusGeometry(3.05, 0.17, 8, 40), M.stone, 0, 0.66, 0);

    lip.rotation.x = Math.PI / 2;

    const pool = part(new THREE.CylinderGeometry(2.85, 2.85, 0.05, 32), M.water, 0, 0.58, 0);

    pool.castShadow = false;

    const pedestal = part(new THREE.CylinderGeometry(0.45, 0.6, 1.3, 16), M.stone, 0, 1.15, 0);
    const tier = part(new THREE.CylinderGeometry(1.5, 1.2, 0.3, 24), M.stone, 0, 1.7, 0);
    const tierWater = part(new THREE.CylinderGeometry(1.35, 1.35, 0.05, 24), M.water, 0, 1.85, 0);
    const stem = part(new THREE.CylinderGeometry(0.2, 0.3, 1.0, 12), M.stone, 0, 2.3, 0);
    const bowl = part(new THREE.SphereGeometry(0.55, 14, 10), M.stone, 0, 2.9, 0);

    bowl.scale.y = 0.45;
    tierWater.castShadow = false;

    group.add(basin, lip, pool, pedestal, tier, tierWater, stem, bowl);

    // Chorros de agua animados
    const droplets = [];

    for (let i = 0; i < 18; i++) {
        const drop = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), M.droplet);

        group.add(drop);
        droplets.push({ mesh: drop, angle: (i % 6) * (Math.PI / 3), offset: i / 18 });
    }

    animate(bowl, time => {
        droplets.forEach(({ mesh, angle, offset }) => {
            const p = (time * 0.8 + offset) % 1;

            mesh.position.set(
                Math.cos(angle) * 1.25 * p,
                2.95 + 2.0 * p - 3.05 * p * p,
                Math.sin(angle) * 1.25 * p
            );
        });
    });

    scene.add(group);

    return { x: 0, z: 0, radius: 3.4 };
}

function addRoundaboutBed(scene, plaza) {
    const group = new THREE.Group();

    const soil = part(new THREE.CylinderGeometry(plaza.bed, plaza.bed, 0.1, 28), M.soil, 0, 0.1, 0);

    soil.castShadow = false;

    const edge = part(new THREE.TorusGeometry(plaza.bed + 0.1, 0.16, 8, 36), M.stone, 0, 0.17, 0);

    edge.rotation.x = Math.PI / 2;

    const pedestal = part(new THREE.CylinderGeometry(0.2, 0.28, 0.6, 10), M.stone, 0, 0.4, 0);
    const urn = part(new THREE.SphereGeometry(0.32, 12, 9), M.stoneDark, 0, 0.88, 0);
    const finial = part(new THREE.SphereGeometry(0.1, 8, 6), M.stone, 0, 1.28, 0);

    group.add(soil, edge, pedestal, urn, finial);
    group.position.set(plaza.x, 0, plaza.z);

    scene.add(group);
}

function addHedgeRing(scene, placement, obstacles) {
    const radius = 12;
    const segmentLength = 1.9;
    const count = Math.round((Math.PI * 2 * radius) / segmentLength);

    for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;

        // Aberturas donde pasan los caminos
        if (pathClearance(x, z) < 0.9) continue;

        const group = new THREE.Group();

        group.add(part(G.hedgeBox, M.hedge, 0, 0.475, 0));

        for (let b = -1; b <= 1; b++) {
            const bump = part(G.hedgeBump, b === 0 ? M.hedgeLight : M.hedge, b * 0.6, 0.95, 0);

            bump.scale.set(1, 0.55, 0.85);
            group.add(bump);
        }

        group.position.set(x, 0, z);
        group.rotation.y = Math.atan2(-Math.cos(angle), -Math.sin(angle));

        scene.add(group);

        obstacles.push({ x, z, radius: 0.85 });
        placement.reserve(x, z, 0.9);
    }
}

function addLamps(scene, placement, obstacles) {
    const lampPositions = [];

    // A lo largo de los caminos, alternando lados
    PATH_SAMPLES.forEach(({ width, samples }, pathIndex) => {
        let distance = 6 + pathIndex * 1.5;
        let side = pathIndex % 2 === 0 ? 1 : -1;

        for (let i = 1; i < samples.length - 1; i++) {
            const a = samples[i - 1];
            const b = samples[i];

            distance += Math.hypot(b.x - a.x, b.z - a.z);

            if (distance < 13) continue;

            distance = 0;
            side *= -1;

            const offset = side * (width / 2 + 0.9);

            lampPositions.push([b.x + -b.tz * offset, b.z + b.tx * offset, true]);
        }
    });

    // En las plazoletas
    PLAZAS.forEach(plaza => {
        const angles = plaza.kind === 'fountain'
            ? [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4]
            : [Math.PI / 2 + 0.5, (3 * Math.PI) / 2 + 0.5];

        angles.forEach(angle => {
            const radius = plaza.radius - 0.9;

            lampPositions.push([
                plaza.x + Math.cos(angle) * radius,
                plaza.z + Math.sin(angle) * radius,
                false
            ]);
        });
    });

    lampPositions.forEach(([x, z, alongPath]) => {
        if (pathClearance(x, z) < 0.7) return;

        if (alongPath) {
            const insidePlaza = PLAZAS.some(
                plaza => Math.hypot(x - plaza.x, z - plaza.z) < plaza.radius + 1
            );

            if (insidePlaza) return;
            if (!placement.isFree(x, z, 0.5, { paths: false })) return;
        }

        const lamp = buildLamp();

        lamp.position.set(x, 0, z);
        scene.add(lamp);

        obstacles.push({ x, z, radius: 0.3 });
        placement.reserve(x, z, 0.6);
    });
}

function addDock(scene, pond, placement) {
    const dirX = -Math.cos(pond.dockAngle);
    const dirZ = -Math.sin(pond.dockAngle);

    const startX = pond.x + Math.cos(pond.dockAngle) * pond.rx * 1.12;
    const startZ = pond.z + Math.sin(pond.dockAngle) * pond.rz * 1.12;

    const endX = pond.x + Math.cos(pond.dockAngle) * pond.rx * 0.42;
    const endZ = pond.z + Math.sin(pond.dockAngle) * pond.rz * 0.42;

    const length = Math.hypot(endX - startX, endZ - startZ);

    const dock = new THREE.Group();

    for (let d = 0; d < length; d += 0.4) {
        dock.add(part(G.plank, M.wood, 0, 0.16, d));
    }

    for (let d = 0.5; d < length; d += 2) {
        dock.add(part(G.post, M.woodDark, -0.85, 0.2, d));
        dock.add(part(G.post, M.woodDark, 0.85, 0.2, d));
    }

    // Farol al final del muelle
    const lamp = buildLamp();

    lamp.scale.setScalar(0.6);
    lamp.position.set(0.85, 0.16, length - 0.2);
    dock.add(lamp);

    dock.position.set(startX, 0, startZ);
    dock.rotation.y = Math.atan2(dirX, dirZ);

    scene.add(dock);

    placement.reserve(startX, startZ, 1.4);
}

function buildDuck() {
    const group = new THREE.Group();

    const body = part(new THREE.SphereGeometry(0.2, 10, 8), M.duckBody, 0, 0.1, 0);

    body.scale.set(1, 0.7, 1.4);

    const head = part(new THREE.SphereGeometry(0.1, 8, 6), M.duckHead, 0, 0.27, 0.22);
    const beak = part(new THREE.BoxGeometry(0.07, 0.03, 0.12), M.duckBeak, 0, 0.25, 0.34);
    const tail = part(new THREE.ConeGeometry(0.07, 0.16, 5), M.duckBody, 0, 0.14, -0.3);

    tail.rotation.x = -Math.PI / 2.4;

    group.add(body, head, beak, tail);

    return { group, body };
}

function addDucks(scene, pond, index) {
    const rng = createRandom(300 + index);
    const awayAngle = pond.dockAngle + Math.PI;

    for (let i = 0; i < 3; i++) {
        const { group, body } = buildDuck();

        const angle = awayAngle + (i - 1) * 0.9;
        const centerX = pond.x + Math.cos(angle) * pond.rx * 0.3;
        const centerZ = pond.z + Math.sin(angle) * pond.rz * 0.3;
        const radius = pond.rx * 0.2;
        const speed = 0.18 + rng() * 0.12;
        const phase = rng() * 20;
        const direction = i % 2 === 0 ? 1 : -1;

        scene.add(group);

        animate(body, time => {
            const a = (time * speed + phase) * direction;

            group.position.set(
                centerX + Math.cos(a) * radius,
                0.08 + Math.sin(time * 2 + phase) * 0.012,
                centerZ + Math.sin(a) * radius * 0.8
            );

            group.rotation.y = Math.atan2(-Math.sin(a) * direction, Math.cos(a) * 0.8 * direction);
        });
    }
}

function addPicnicTable(scene, x, z, rotation, parasolColor, obstacles, placement) {
    const group = new THREE.Group();

    group.add(part(new THREE.BoxGeometry(1.9, 0.08, 0.9), M.wood, 0, 0.78, 0));

    [-0.7, 0.7].forEach(lx => {
        group.add(part(new THREE.BoxGeometry(0.09, 0.78, 0.09), M.woodDark, lx, 0.39, -0.3));
        group.add(part(new THREE.BoxGeometry(0.09, 0.78, 0.09), M.woodDark, lx, 0.39, 0.3));
    });

    [-0.85, 0.85].forEach(lz => {
        group.add(part(new THREE.BoxGeometry(1.9, 0.07, 0.34), M.wood, 0, 0.46, lz));
        group.add(part(new THREE.BoxGeometry(0.08, 0.46, 0.08), M.woodDark, -0.7, 0.23, lz));
        group.add(part(new THREE.BoxGeometry(0.08, 0.46, 0.08), M.woodDark, 0.7, 0.23, lz));
    });

    if (parasolColor) {
        group.add(part(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6), M.metal, 0, 1.9, 0));

        const canopy = part(new THREE.ConeGeometry(1.6, 0.5, 10), parasolColor, 0, 3.05, 0);

        group.add(canopy);
    }

    group.position.set(x, 0, z);
    group.rotation.y = rotation;
    scene.add(group);

    obstacles.push({ x, z, radius: 1.6 });
    placement.reserve(x, z, 2.2);
}

function addPicnicBlanket(scene, x, z, rotation, placement) {
    const group = new THREE.Group();

    const blanket = new THREE.Mesh(
        new THREE.PlaneGeometry(1.9, 1.7).rotateX(-Math.PI / 2),
        new THREE.MeshStandardMaterial({
            map: createCheckerTexture('#d9534f', '#f4efe2'),
            roughness: 1,
            polygonOffset: true,
            polygonOffsetFactor: -3,
            polygonOffsetUnits: -3
        })
    );

    blanket.position.y = 0.05;
    blanket.receiveShadow = true;
    group.add(blanket);

    group.add(part(new THREE.BoxGeometry(0.4, 0.22, 0.28), M.basket, 0.3, 0.17, 0.1));

    const handle = part(new THREE.TorusGeometry(0.15, 0.015, 6, 12, Math.PI), M.woodDark, 0.3, 0.28, 0.1);

    handle.rotation.y = Math.PI / 2;
    group.add(handle);

    [-0.4, -0.15].forEach(lx => {
        group.add(part(new THREE.CylinderGeometry(0.05, 0.04, 0.1, 8), M.blue, lx, 0.1, -0.35));
    });

    group.position.set(x, 0, z);
    group.rotation.y = rotation;
    scene.add(group);

    placement.reserve(x, z, 1.6);
}

function addSandbox(scene, x, z, obstacles, placement) {
    const group = new THREE.Group();

    group.add(part(new THREE.BoxGeometry(3.2, 0.12, 3.2), M.sand, 0, 0.06, 0));

    [
        [0, 0.18, -1.65, 3.5, 0.3, 0.2],
        [0, 0.18, 1.65, 3.5, 0.3, 0.2],
        [-1.65, 0.18, 0, 0.2, 0.3, 3.1],
        [1.65, 0.18, 0, 0.2, 0.3, 3.1]
    ].forEach(([px, py, pz, sx, sy, sz]) => {
        group.add(part(new THREE.BoxGeometry(sx, sy, sz), M.wood, px, py, pz));
    });

    // Castillo de arena y cubito
    group.add(part(new THREE.ConeGeometry(0.4, 0.45, 8), M.sand, -0.5, 0.33, -0.4));
    group.add(part(new THREE.CylinderGeometry(0.14, 0.1, 0.2, 8), M.red, 0.7, 0.22, 0.6));

    group.position.set(x, 0, z);
    scene.add(group);

    obstacles.push({ x, z, radius: 1.9 });
    placement.reserve(x, z, 2.2);
}

function addSeesaw(scene, x, z, rotation, obstacles, placement) {
    const group = new THREE.Group();

    group.add(part(new THREE.CylinderGeometry(0.12, 0.18, 0.55, 8), M.metal, 0, 0.28, 0));

    const plank = part(new THREE.BoxGeometry(3, 0.12, 0.35), M.red, 0, 0.62, 0);

    plank.rotation.z = 0.14;
    group.add(plank);

    [-1.3, 1.3].forEach((sx, i) => {
        const y = 0.62 + sx * Math.tan(0.14);

        group.add(part(new THREE.BoxGeometry(0.05, 0.3, 0.45), M.metal, sx * 0.98, y + 0.2, 0));
        group.add(part(new THREE.SphereGeometry(0.07, 6, 5), i === 0 ? M.yellow : M.green, sx * 0.98, y + 0.38, 0));
    });

    group.position.set(x, 0, z);
    group.rotation.y = rotation;
    scene.add(group);

    obstacles.push({ x, z, radius: 1.6 });
    placement.reserve(x, z, 2);
}

function addGateArch(scene, x, z) {
    const group = new THREE.Group();

    [-1.8, 1.8].forEach(pz => {
        group.add(part(new THREE.BoxGeometry(0.25, 3, 0.25), M.wood, 0, 1.5, pz));
    });

    group.add(part(new THREE.BoxGeometry(0.3, 0.25, 4.2), M.woodDark, 0, 3.05, 0));

    const signMaterial = new THREE.MeshStandardMaterial({
        map: createTextTexture('PARQUE INFANTIL', { width: 1024, height: 160, bg: '#f2d98a', fg: '#7a3b1e' }),
        roughness: 0.9
    });

    const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.55), signMaterial);

    sign.position.set(-0.17, 3.45, 0);
    sign.rotation.y = -Math.PI / 2;
    group.add(sign);

    const back = sign.clone();

    back.position.x = 0.17;
    back.rotation.y = Math.PI / 2;
    group.add(back);

    group.position.set(x, 0, z);
    scene.add(group);
}

function addSignpost(scene, x, z, boards, obstacles, placement) {
    if (pathClearance(x, z) < 0.6) return;

    const group = new THREE.Group();

    group.add(part(new THREE.BoxGeometry(0.14, 2.9, 0.14), M.woodDark, 0, 1.45, 0));

    boards.forEach(({ text, targetX, targetZ }, index) => {
        const board = new THREE.Group();
        const dx = targetX - x;
        const dz = targetZ - z;

        board.add(part(new THREE.BoxGeometry(2.1, 0.36, 0.07), M.wood, 1.0, 0, 0));

        const face = new THREE.MeshStandardMaterial({
            map: createTextTexture(text),
            roughness: 0.9
        });

        const front = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 0.3), face);

        front.position.set(1.0, 0, 0.037);
        board.add(front);

        const back = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 0.3), face);

        back.position.set(1.0, 0, -0.037);
        back.rotation.y = Math.PI;
        board.add(back);

        board.position.y = 2.45 - index * 0.5;
        board.rotation.y = -Math.atan2(dz, dx);

        group.add(board);
    });

    group.position.set(x, 0, z);
    scene.add(group);

    obstacles.push({ x, z, radius: 0.25 });
    placement.reserve(x, z, 0.6);
}

export function createParkDetails(scene, placement = createPlacement()) {
    const rng = createRandom(555);
    const obstacles = [];

    // Fuente central
    const fountain = addCentralFountain(scene);

    obstacles.push(fountain);
    placement.reserve(fountain.x, fountain.z, 4);

    // Rotondas con macizo y urna
    PLAZAS.filter(plaza => plaza.kind === 'roundabout').forEach(plaza => {
        addRoundaboutBed(scene, plaza);

        obstacles.push({ x: plaza.x, z: plaza.z, radius: plaza.bed + 0.3 });
        placement.reserve(plaza.x, plaza.z, plaza.bed + 0.5);
    });

    addHedgeRing(scene, placement, obstacles);
    addLamps(scene, placement, obstacles);

    // Muelles y patos
    PONDS.forEach((pond, index) => {
        addDock(scene, pond, placement);
        addDucks(scene, pond, index);
    });

    // Mesas de picnic
    const tableRegions = [
        { minX: 12, maxX: 34, minZ: -30, maxZ: -8 },
        { minX: -32, maxX: -12, minZ: 8, maxZ: 30 },
        { minX: 6, maxX: 24, minZ: 34, maxZ: 56 },
        { minX: -58, maxX: -38, minZ: -10, maxZ: -4 }
    ];

    const parasols = [M.red, M.blue, null, M.yellow];

    tableRegions.forEach((region, index) => {
        const spot = placement.find(rng, { ...region, r: 3 });

        if (!spot) return;

        addPicnicTable(scene, spot.x, spot.z, rng() * Math.PI, parasols[index], obstacles, placement);
    });

    // Mantas de picnic
    [
        { minX: 14, maxX: 30, minZ: 8, maxZ: 26 },
        { minX: -30, maxX: -10, minZ: -34, maxZ: -12 },
        { minX: -58, maxX: -40, minZ: 10, maxZ: 28 }
    ].forEach(region => {
        const spot = placement.find(rng, { ...region, r: 2 });

        if (spot) addPicnicBlanket(scene, spot.x, spot.z, rng() * Math.PI, placement);
    });

    // Parque infantil: arco de entrada, arenero y balancín
    addGateArch(scene, 31, 42);
    addSandbox(scene, 35.8, 36, obstacles, placement);
    addSeesaw(scene, 49.5, 38.5, Math.PI / 2, obstacles, placement);

    // Letreros en las rotondas
    const signs = [
        { plaza: PLAZAS[1], dx: 3.6, dz: 2.2, boards: [['GLORIETA', -40, -42], ['PÉRGOLA', 40, -42]] },
        { plaza: PLAZAS[2], dx: -3.6, dz: -2.2, boards: [['FUENTE', -45, 43], ['ZONA INFANTIL', 40, 42]] },
        { plaza: PLAZAS[3], dx: -2.2, dz: 3.6, boards: [['ESTANQUE', -39, -20], ['CENTRO', 0, 0]] },
        { plaza: PLAZAS[4], dx: 2.2, dz: -3.6, boards: [['ESTANQUE', 39, 20], ['CENTRO', 0, 0]] }
    ];

    signs.forEach(({ plaza, dx, dz, boards }) => {
        addSignpost(
            scene,
            plaza.x + dx,
            plaza.z + dz,
            boards.map(([text, targetX, targetZ]) => ({ text, targetX, targetZ })),
            obstacles,
            placement
        );
    });

    console.log('DETALLES DE PARQUE GENERADOS:', obstacles.length, 'obstáculos');

    return obstacles;
}