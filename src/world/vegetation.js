import * as THREE from 'three';
import {
    EDGE,
    PATH_SAMPLES,
    PLAZAS,
    PONDS,
    angleDiff,
    animate,
    createPlacement,
    createRandom
} from './layout.js';

const mat = (color, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: 1, ...extra });

const materials = {
    green: mat(0x347c35),
    lightGreen: mat(0x579b42),
    darkGreen: mat(0x205d32),
    leafy: mat(0x6aa83f),
    pine: mat(0x1f5a3a),
    pineLight: mat(0x2f7048),
    cherry: mat(0xf0a8bd),
    cherryLight: mat(0xf7c6d4),
    trunk: mat(0x765034),
    birchTrunk: mat(0xe8e4d8),
    cherryTrunk: mat(0x6a4a3a),
    rock: mat(0x777c72),
    mossRock: mat(0x6f7f5e),
    cattail: mat(0x6b4423),
    yellow: mat(0xe7c84c),
    plain: mat(0xffffff),
    petals: new THREE.MeshStandardMaterial({
        color: 0xf4b6c8,
        transparent: true,
        opacity: 0.55,
        roughness: 1,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2
    }),
    tuft: new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 1,
        side: THREE.DoubleSide
    })
};

const COLORS = {
    yellow: 0xe7c84c,
    pink: 0xe98a9a,
    white: 0xf0e9d6,
    purple: 0x9b79c9,
    orange: 0xf0a04b,
    red: 0xd9534f,
    blue: 0x6fa8dc
};

const PALETTES = [
    [COLORS.pink, COLORS.white],
    [COLORS.yellow, COLORS.orange],
    [COLORS.purple, COLORS.white],
    [COLORS.red, COLORS.yellow],
    [COLORS.blue, COLORS.white],
    [COLORS.pink, COLORS.purple],
    [COLORS.orange, COLORS.yellow],
    [COLORS.white, COLORS.pink]
];

const TUFT_COLORS = [0x5f9c3d, 0x7ab648, 0x4c8a35, 0x8bc34a, 0x9dc25a];

const geo = {
    trunk: new THREE.CylinderGeometry(0.13, 0.2, 1, 7).translate(0, 0.5, 0),
    blob: new THREE.IcosahedronGeometry(1, 1),
    cone: new THREE.ConeGeometry(1, 1, 9).translate(0, 0.5, 0),
    sphere: new THREE.SphereGeometry(1, 10, 8),
    rock: new THREE.DodecahedronGeometry(1, 0),
    reed: new THREE.CylinderGeometry(0.035, 0.055, 1, 5).translate(0, 0.5, 0),
    cattailTip: new THREE.CylinderGeometry(0.06, 0.06, 0.28, 6),
    petalDisc: new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2),
    wing: new THREE.PlaneGeometry(0.22, 0.16).rotateX(-Math.PI / 2).translate(0.11, 0, 0),
    butterflyBody: new THREE.CylinderGeometry(0.018, 0.018, 0.2, 5).rotateX(Math.PI / 2)
};

const pick = (rng, list) => list[Math.floor(rng() * list.length)];

function part(geometry, material, castShadow = true) {
    const mesh = new THREE.Mesh(geometry, material);

    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;

    return mesh;
}

/* ---------- Instancing (miles de flores / pasto con muy pocas draw calls) ---------- */

function createBatch(scene, geometry, material, capacity, castShadow = false) {
    const mesh = new THREE.InstancedMesh(geometry, material, capacity);

    mesh.count = 0;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.setColorAt(0, new THREE.Color(1, 1, 1));

    scene.add(mesh);

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    return {
        add(x, y, z, { sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0, hex = 0xffffff } = {}) {
            if (mesh.count >= capacity) return;

            dummy.position.set(x, y, z);
            dummy.rotation.set(rx, ry, rz);
            dummy.scale.set(sx, sy, sz);
            dummy.updateMatrix();

            mesh.setMatrixAt(mesh.count, dummy.matrix);
            mesh.setColorAt(mesh.count, color.set(hex));
            mesh.count++;
        },

        done() {
            mesh.instanceMatrix.needsUpdate = true;

            if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
        }
    };
}

function createFlowerField(scene) {
    const stems = createBatch(scene, geo.reed, materials.darkGreen, 1500);
    const centers = createBatch(
        scene,
        new THREE.SphereGeometry(0.09, 8, 6),
        materials.yellow,
        1500
    );
    const petals = createBatch(
        scene,
        new THREE.SphereGeometry(0.105, 8, 6),
        materials.plain,
        7500
    );

    return {
        add(x, z, hex, scale = 1) {
            const height = 0.4 * scale;

            stems.add(x, 0, z, { sx: scale, sy: height, sz: scale });
            centers.add(x, height, z, { sx: scale, sy: scale, sz: scale });

            for (let i = 0; i < 5; i++) {
                const angle = (i / 5) * Math.PI * 2;

                petals.add(
                    x + Math.cos(angle) * 0.13 * scale,
                    height,
                    z + Math.sin(angle) * 0.13 * scale,
                    { sx: scale, sy: scale * 0.7, sz: scale, hex }
                );
            }
        },

        done() {
            stems.done();
            centers.done();
            petals.done();
        }
    };
}

function createTuftGeometry() {
    const positions = [];
    const blades = 7;

    for (let i = 0; i < blades; i++) {
        const angle = (i / blades) * Math.PI * 2 + i * 0.3;
        const height = 0.28 + (i % 3) * 0.1;
        const width = 0.045;
        const bx = Math.cos(angle) * 0.06;
        const bz = Math.sin(angle) * 0.06;
        const tx = bx + Math.cos(angle) * 0.12;
        const tz = bz + Math.sin(angle) * 0.12;
        const px = -Math.sin(angle) * width;
        const pz = Math.cos(angle) * width;

        positions.push(bx - px, 0, bz - pz, bx + px, 0, bz + pz, tx, height, tz);
    }

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.computeVertexNormals();

    return geometry;
}

/* ---------- Constructores de árboles, arbustos y rocas ---------- */

function buildRoundTree(size, rng) {
    const group = new THREE.Group();

    const trunk = part(geo.trunk, materials.trunk);

    trunk.scale.set(size, 2.1 * size, size);
    group.add(trunk);

    const crownMaterials = [
        materials.green,
        materials.lightGreen,
        materials.darkGreen,
        materials.leafy
    ];

    const main = part(geo.blob, pick(rng, crownMaterials));

    main.scale.set(1.35 * size, 1.15 * size, 1.35 * size);
    main.position.y = 2.7 * size;
    group.add(main);

    for (let i = 0; i < 3; i++) {
        const angle = rng() * Math.PI * 2;
        const blob = part(geo.blob, pick(rng, crownMaterials));
        const radius = (0.75 + rng() * 0.25) * size;

        blob.scale.setScalar(radius);
        blob.position.set(
            Math.cos(angle) * 0.85 * size,
            (2.3 + rng() * 0.6) * size,
            Math.sin(angle) * 0.85 * size
        );
        group.add(blob);
    }

    return { group, radius: 0.55 * size };
}

function buildPine(size, rng) {
    const group = new THREE.Group();

    const trunk = part(geo.trunk, materials.trunk);

    trunk.scale.set(0.8 * size, 1.5 * size, 0.8 * size);
    group.add(trunk);

    for (let i = 0; i < 4; i++) {
        const cone = part(geo.cone, i % 2 === 0 ? materials.pine : materials.pineLight);
        const radius = (1.5 - i * 0.28) * size;

        cone.scale.set(radius, 1.5 * size, radius);
        cone.position.y = (1.1 + i * 0.95) * size;
        cone.rotation.y = rng() * Math.PI;
        group.add(cone);
    }

    return { group, radius: 0.5 * size };
}

function buildCherry(size, rng) {
    const group = new THREE.Group();

    const trunk = part(geo.trunk, materials.cherryTrunk);

    trunk.scale.set(size * 1.1, 1.8 * size, size * 1.1);
    group.add(trunk);

    const main = part(geo.blob, materials.cherry);

    main.scale.set(1.3 * size, 1.05 * size, 1.3 * size);
    main.position.y = 2.4 * size;
    group.add(main);

    for (let i = 0; i < 4; i++) {
        const angle = (i / 4) * Math.PI * 2 + rng();
        const blob = part(geo.blob, i % 2 === 0 ? materials.cherryLight : materials.cherry);

        blob.scale.setScalar((0.7 + rng() * 0.2) * size);
        blob.position.set(
            Math.cos(angle) * 0.95 * size,
            (2.0 + rng() * 0.5) * size,
            Math.sin(angle) * 0.95 * size
        );
        group.add(blob);
    }

    // Pétalos caídos alrededor
    const petals = new THREE.Mesh(geo.petalDisc, materials.petals);

    petals.scale.set(1.9 * size, 1, 1.9 * size);
    petals.position.y = 0.02;
    petals.receiveShadow = true;
    group.add(petals);

    return { group, radius: 0.55 * size };
}

function buildBirch(size, rng) {
    const group = new THREE.Group();

    const trunk = part(geo.trunk, materials.birchTrunk);

    trunk.scale.set(0.7 * size, 3.2 * size, 0.7 * size);
    group.add(trunk);

    const lower = part(geo.blob, materials.leafy);

    lower.scale.set(0.95 * size, 1.3 * size, 0.95 * size);
    lower.position.y = 3.3 * size;
    group.add(lower);

    const upper = part(geo.blob, materials.lightGreen);

    upper.scale.set(0.65 * size, 0.9 * size, 0.65 * size);
    upper.position.set((rng() - 0.5) * 0.3, 4.4 * size, (rng() - 0.5) * 0.3);
    group.add(upper);

    return { group, radius: 0.4 * size };
}

const TREE_BUILDERS = {
    round: buildRoundTree,
    pine: buildPine,
    cherry: buildCherry,
    birch: buildBirch
};

function buildBush(size, variant, rng, dots, x, z) {
    const group = new THREE.Group();

    const colors = [materials.green, materials.lightGreen, materials.darkGreen];

    const main = part(geo.sphere, colors[variant % colors.length]);

    main.scale.set(
        size * (1.25 + (variant % 2) * 0.2),
        size * (0.75 + (variant % 3) * 0.12),
        size
    );
    main.position.y = size * 0.55;
    group.add(main);

    const leafCount = variant % 2 === 0 ? 4 : 3;

    for (let i = 0; i < leafCount; i++) {
        const angle = (i / leafCount) * Math.PI * 2;
        const leaf = part(geo.sphere, colors[(variant + i + 1) % colors.length]);

        leaf.scale.setScalar(size * 0.58);
        leaf.position.set(
            Math.cos(angle) * size * 0.62,
            size * 0.48,
            Math.sin(angle) * size * 0.62
        );
        group.add(leaf);
    }

    // Algunos arbustos florecen
    if (variant % 3 === 0 && dots) {
        const dotColor = pick(rng, [COLORS.pink, COLORS.white, COLORS.yellow, COLORS.purple]);

        for (let i = 0; i < 9; i++) {
            const angle = rng() * Math.PI * 2;
            const distance = size * (0.3 + rng() * 0.75);

            dots.add(
                x + Math.cos(angle) * distance,
                size * (0.7 + rng() * 0.55),
                z + Math.sin(angle) * distance,
                { hex: dotColor, sx: size, sy: size, sz: size }
            );
        }
    }

    return group;
}

function addButterfly(scene, centerX, centerZ, rng) {
    const group = new THREE.Group();

    const color = pick(rng, [0xf4a259, 0xf2e86d, 0x9ad1f5, 0xf29ac0, 0xffffff]);
    const wingMaterial = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });

    const left = new THREE.Mesh(geo.wing, wingMaterial);
    const right = new THREE.Mesh(geo.wing, wingMaterial);

    right.scale.x = -1;

    const body = new THREE.Mesh(geo.butterflyBody, new THREE.MeshBasicMaterial({ color: 0x33291f }));

    group.add(left, right, body);
    scene.add(group);

    const phase = rng() * 100;
    const radius = 1.2 + rng() * 2;
    const speed = 0.3 + rng() * 0.35;
    const baseY = 0.8 + rng() * 0.8;

    animate(body, time => {
        const a = time * speed + phase;

        group.position.set(
            centerX + Math.cos(a) * radius,
            baseY + Math.sin(time * 1.7 + phase) * 0.25,
            centerZ + Math.sin(a * 1.3) * radius
        );

        group.rotation.y = -a;

        const flap = Math.sin(time * 20 + phase) * 0.9;

        left.rotation.z = flap;
        right.rotation.z = -flap;
    });
}

export function createVegetation(scene, placement = createPlacement()) {
    const rng = createRandom(2024);
    const obstacles = [];

    const flowers = createFlowerField(scene);
    const dots = createBatch(scene, new THREE.SphereGeometry(0.07, 6, 5), materials.plain, 1200);
    const tufts = createBatch(scene, createTuftGeometry(), materials.tuft, 6000);

    const patchCenters = [];

    /* ----- Funciones de colocación ----- */

    function addTree(x, z, size, type) {
        const { group, radius } = TREE_BUILDERS[type](size, rng);

        group.position.set(x, 0, z);
        group.rotation.y = rng() * Math.PI * 2;
        scene.add(group);

        obstacles.push({ x, z, radius });
    }

    function tryTree(x, z, size, type) {
        const r = 1.25 * size;

        if (!placement.isFree(x, z, r)) return false;

        addTree(x, z, size, type);
        placement.reserve(x, z, r);

        return true;
    }

    function pickType(kind) {
        const roll = rng();

        if (kind === 'edge') {
            if (roll < 0.4) return 'pine';
            if (roll < 0.7) return 'round';
            if (roll < 0.9) return 'birch';
            return 'cherry';
        }

        if (roll < 0.4) return 'round';
        if (roll < 0.6) return 'pine';
        if (roll < 0.8) return 'cherry';
        return 'birch';
    }

    function addBush(x, z, size, variant) {
        const group = buildBush(size, variant, rng, dots, x, z);

        group.position.set(x, 0, z);
        group.rotation.y = variant * 0.7;
        scene.add(group);

        obstacles.push({ x, z, radius: size * 0.85 });
    }

    function tryBushCluster(cx, cz, count, baseSize, variantSeed) {
        for (let i = 0; i < count; i++) {
            const angle = (i / count) * Math.PI * 2 + rng();
            const distance = 0.8 + (i % 2) * 0.9 + rng() * 0.5;
            const size = baseSize + (i % 3) * 0.18;
            const x = cx + Math.cos(angle) * distance;
            const z = cz + Math.sin(angle) * distance;

            if (!placement.isFree(x, z, size * 0.9)) continue;

            addBush(x, z, size, variantSeed + i);
            placement.reserve(x, z, size * 1.1);
        }
    }

    function addRock(x, z, size, rotation, mossy) {
        const rock = part(geo.rock, mossy ? materials.mossRock : materials.rock);

        rock.scale.set(1.25 * size, (0.65 + (size % 0.4)) * size, 0.9 * size);
        rock.position.set(x, size * 0.35, z);
        rock.rotation.set(rotation * 0.3, rotation, rotation * 0.2);

        scene.add(rock);

        obstacles.push({ x, z, radius: size * 0.7 });
    }

    function tryRockCluster(cx, cz, count, baseSize) {
        for (let i = 0; i < count; i++) {
            const x = cx + (rng() - 0.5) * 1.8;
            const z = cz + (rng() - 0.5) * 1.8;
            const size = baseSize * (0.55 + rng() * 0.6);

            if (!placement.isFree(x, z, size * 0.8, { ponds: false })) continue;

            addRock(x, z, size, rng() * 6, rng() < 0.4);
            placement.reserve(x, z, size * 0.9);
        }
    }

    function addReeds(x, z, count = 6) {
        const group = new THREE.Group();

        for (let i = 0; i < count; i++) {
            const height = 0.8 + (i % 3) * 0.3 + rng() * 0.2;
            const angle = i * 2.1 + rng();
            const distance = 0.1 + rng() * 0.4;

            const reed = new THREE.Mesh(geo.reed, materials.darkGreen);

            reed.scale.set(1, height, 1);
            reed.position.set(Math.sin(angle) * distance, 0, Math.cos(angle) * distance);
            reed.rotation.z = (i % 2 === 0 ? 0.1 : -0.1) * (0.5 + rng());
            group.add(reed);

            // Algunas con espiga de totora
            if (i % 2 === 0) {
                const tip = new THREE.Mesh(geo.cattailTip, materials.cattail);

                tip.position.set(
                    reed.position.x + reed.rotation.z * -height * 0.5,
                    height + 0.05,
                    reed.position.z
                );
                group.add(tip);
            }
        }

        group.position.set(x, 0, z);
        scene.add(group);
    }

    function addFlowerPatch(x, z, count, palette, spread = 2, options = { reservedZones: false }) {
        let planted = 0;

        for (let i = 0; i < count; i++) {
            const angle = i * 2.399;
            const distance = 0.3 + Math.sqrt(i / count) * spread;
            const fx = x + Math.cos(angle) * distance;
            const fz = z + Math.sin(angle) * distance;

            if (!placement.isFree(fx, fz, 0.05, options)) continue;

            flowers.add(fx, fz, palette[i % palette.length], 0.75 + rng() * 0.35);
            planted++;
        }

        return planted;
    }

    function tryFlowerPatch(x, z, count, palette, spread) {
        if (!placement.isFree(x, z, spread * 0.85)) return false;

        addFlowerPatch(x, z, count, palette, spread);
        placement.reserve(x, z, spread * 0.9);
        patchCenters.push([x, z]);

        return true;
    }

    /* ----- 1. Línea densa de árboles en el borde del parque ----- */

    const edgeLines = [
        (s, d) => [s, -(EDGE - d)],
        (s, d) => [s, EDGE - d],
        (s, d) => [-(EDGE - d), s],
        (s, d) => [EDGE - d, s]
    ];

    edgeLines.forEach(toPosition => {
        for (let s = -59; s <= 59; s += 3.3) {
            const [x, z] = toPosition(s + (rng() - 0.5) * 1.6, 1.8 + rng() * 3.2);

            tryTree(x, z, 0.95 + rng() * 0.6, pickType('edge'));
        }

        for (let s = -56; s <= 56; s += 6.5) {
            if (rng() < 0.35) continue;

            const [x, z] = toPosition(s + (rng() - 0.5) * 3, 6.5 + rng() * 4);

            tryTree(x, z, 0.9 + rng() * 0.5, pickType('inner'));
        }
    });

    /* ----- 2. Orilla de los estanques: rocas, totoras e iris ----- */

    PONDS.forEach(pond => {
        const steps = 24;

        for (let i = 0; i < steps; i++) {
            const angle = (i / steps) * Math.PI * 2 + rng() * 0.12;

            if (angleDiff(angle, pond.dockAngle) < 0.42) continue;

            const factor = 1 + rng() * 0.1;
            const x = pond.x + Math.cos(angle) * pond.rx * factor;
            const z = pond.z + Math.sin(angle) * pond.rz * factor;

            if (!placement.isFree(x, z, 0.5, { ponds: false })) continue;

            const kind = i % 3;

            if (kind === 0) {
                tryRockCluster(x, z, 2 + Math.floor(rng() * 2), 0.8);
            } else if (kind === 1) {
                const rx = pond.x + Math.cos(angle) * pond.rx * 0.94;
                const rz = pond.z + Math.sin(angle) * pond.rz * 0.94;

                addReeds(rx, rz, 6);
                placement.reserve(x, z, 0.7);
            } else {
                const ox = pond.x + Math.cos(angle) * pond.rx * 1.18;
                const oz = pond.z + Math.sin(angle) * pond.rz * 1.18;

                addFlowerPatch(ox, oz, 6, [COLORS.purple, COLORS.yellow], 0.9, { ponds: false });
                placement.reserve(ox, oz, 0.9);
            }
        }
    });

    /* ----- 3. Grupos de arbustos del diseño original ----- */

    const bushGroups = [
        [-28, -18, 3], [-31, -23, 4], [-25, -27, 3],
        [28, 18, 3], [32, 23, 4], [25, 28, 3],
        [-30, 28, 3], [-35, 32, 4],
        [30, -28, 3], [35, -32, 4],
        [-48, 0, 4], [48, 0, 4],
        [-10, -45, 3], [10, -45, 3], [-10, 45, 3], [10, 45, 3],
        [-45, -35, 3], [45, 35, 3]
    ];

    bushGroups.forEach(([x, z, count], groupIndex) => {
        tryBushCluster(x, z, count + 1, 0.65, groupIndex);
    });

    /* ----- 4. Árboles ornamentales + bosquecillos ----- */

    const ornamentalTrees = [
        [-30, -8, 1.15], [30, 8, 1.15], [-30, 8, 1.05], [30, -8, 1.05],
        [-45, -30, 1.2], [45, 30, 1.2], [-45, 30, 0.9], [45, -30, 0.9],
        [-18, -43, 0.85], [18, -43, 0.85], [-18, 43, 0.85], [18, 43, 0.85]
    ];

    ornamentalTrees.forEach(([x, z, size], index) => {
        tryTree(x, z, size, index % 3 === 0 ? 'cherry' : 'round');
    });

    const groveSectors = [
        { minX: -26, maxX: -12, minZ: -30, maxZ: -12 },
        { minX: 12, maxX: 26, minZ: -30, maxZ: -12 },
        { minX: 12, maxX: 28, minZ: 8, maxZ: 24 },
        { minX: -26, maxX: -12, minZ: 12, maxZ: 28 },
        { minX: 46, maxX: 58, minZ: -26, maxZ: -4 },
        { minX: -58, maxX: -48, minZ: 6, maxZ: 26 },
        { minX: -58, maxX: -46, minZ: -34, maxZ: -26 },
        { minX: 26, maxX: 40, minZ: -26, maxZ: -12 }
    ];

    groveSectors.forEach(sector => {
        const center = placement.find(rng, { ...sector, r: 4 });

        if (!center) return;

        const count = 4 + Math.floor(rng() * 3);

        for (let i = 0; i < count; i++) {
            const angle = (i / count) * Math.PI * 2 + rng();
            const distance = 1.4 + rng() * 2.6;

            tryTree(
                center.x + Math.cos(angle) * distance,
                center.z + Math.sin(angle) * distance,
                0.85 + rng() * 0.5,
                pickType('inner')
            );
        }

        tryBushCluster(center.x, center.z, 3, 0.7, Math.floor(rng() * 10));
    });

    /* ----- 5. Macizos de flores alrededor de plazoletas ----- */

    PLAZAS.forEach((plaza, index) => {
        const palette = PALETTES[index % PALETTES.length];
        const central = plaza.kind === 'fountain';

        // Anillo de flores (en la plaza central queda dentro del seto)
        const rings = central ? [10, 10.55] : [plaza.radius + 0.9, plaza.radius + 1.5];

        rings.forEach(radius => {
            const count = Math.floor((Math.PI * 2 * radius) / 0.38);

            for (let i = 0; i < count; i++) {
                const angle = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.05;
                const x = plaza.x + Math.cos(angle) * radius;
                const z = plaza.z + Math.sin(angle) * radius;

                const segment = Math.floor((angle / (Math.PI * 2)) * 10);

                if (!placement.isFree(x, z, 0.05, {
                    plazas: false,
                    reservedZones: !central
                })) continue;

                flowers.add(x, z, palette[segment % palette.length], 0.75 + rng() * 0.35);
            }
        });

        // Rotondas: macizo circular completo
        if (plaza.kind === 'roundabout') {
            [0.5, 0.72, 0.92].forEach((factor, ringIndex) => {
                const radius = plaza.bed * factor;
                const count = Math.floor((Math.PI * 2 * radius) / 0.33);

                for (let i = 0; i < count; i++) {
                    const angle = (i / count) * Math.PI * 2 + ringIndex;

                    flowers.add(
                        plaza.x + Math.cos(angle) * radius,
                        plaza.z + Math.sin(angle) * radius,
                        palette[(i + ringIndex) % palette.length],
                        0.8 + rng() * 0.3
                    );
                }
            });
        }
    });

    /* ----- 6. Parcelas de flores ----- */

    [
        [-30, -30, 13, PALETTES[1], 2.5],
        [30, 30, 13, PALETTES[0], 2.5],
        [-44, 15, 10, PALETTES[2], 2],
        [44, -15, 10, PALETTES[7], 2],
        [-18, 38, 9, PALETTES[5], 1.8],
        [18, -38, 9, PALETTES[6], 1.8]
    ].forEach(([x, z, count, palette, spread]) => {
        tryFlowerPatch(x, z, count, palette, spread);
    });

    for (let i = 0; i < 14; i++) {
        const spot = placement.find(rng, { r: 2.6 });

        if (!spot) continue;

        tryFlowerPatch(spot.x, spot.z, 12 + Math.floor(rng() * 6), PALETTES[i % PALETTES.length], 2.2);
    }

    // Florcitas pegadas al borde de los caminos
    PATH_SAMPLES.forEach(({ width, samples }) => {
        for (let i = 4; i < samples.length - 4; i += 6 + Math.floor(rng() * 5)) {
            const sample = samples[i];
            const side = rng() < 0.5 ? -1 : 1;
            const offset = side * (width / 2 + 1.5 + rng() * 0.7);
            const x = sample.x + -sample.tz * offset;
            const z = sample.z + sample.tx * offset;

            tryFlowerPatch(x, z, 5, PALETTES[Math.floor(rng() * PALETTES.length)], 0.8);
        }
    });

    // Flores dentro del parque infantil (bordes internos de la cerca)
    for (let x = 33; x <= 52; x += 0.9) {
        [31.4, 52.6].forEach(z => {
            if (rng() < 0.55) {
                flowers.add(x, z + (rng() - 0.5) * 0.4, pick(rng, PALETTES[1]), 0.7 + rng() * 0.3);
            }
        });
    }

    for (let z = 33; z <= 52; z += 0.9) {
        if (rng() < 0.55) {
            flowers.add(51.8 + (rng() - 0.5) * 0.4, z, pick(rng, PALETTES[0]), 0.7 + rng() * 0.3);
        }
    }

    // Mariposas sobre algunas parcelas
    patchCenters.slice(0, 9).forEach(([x, z]) => {
        addButterfly(scene, x, z, rng);

        if (rng() < 0.5) addButterfly(scene, x, z, rng);
    });

    /* ----- 7. Relleno de huecos: nada queda vacío ----- */

    function fillGaps(threshold, step) {
        for (let gx = -58; gx <= 58; gx += step) {
            for (let gz = -58; gz <= 58; gz += step) {
                const x = gx + (rng() - 0.5) * step * 0.8;
                const z = gz + (rng() - 0.5) * step * 0.8;

                if (placement.gap(x, z) < threshold) continue;

                const roll = rng();

                if (roll < 0.38) {
                    tryTree(x, z, 0.9 + rng() * 0.45, pickType('inner'));
                } else if (roll < 0.6) {
                    tryBushCluster(x, z, 3, 0.62, Math.floor(rng() * 12));
                } else if (roll < 0.85) {
                    tryFlowerPatch(
                        x,
                        z,
                        10 + Math.floor(rng() * 6),
                        PALETTES[Math.floor(rng() * PALETTES.length)],
                        2
                    );
                } else {
                    tryRockCluster(x, z, 3, 0.8);
                    placement.reserve(x, z, 1.4);
                }
            }
        }
    }

    fillGaps(9, 5);
    fillGaps(7, 4);
    fillGaps(5.5, 3.5);

    /* ----- 8. Pasto en mechones por todo el suelo ----- */

    let planted = 0;
    let attempts = 0;

    while (planted < 3600 && attempts < 12000) {
        attempts++;

        const x = (rng() - 0.5) * 120;
        const z = (rng() - 0.5) * 120;

        if (!placement.isFree(x, z, 0.15)) continue;

        const scale = 0.8 + rng() * 1;

        tufts.add(x, 0, z, {
            ry: rng() * Math.PI * 2,
            sx: scale,
            sy: scale * (0.8 + rng() * 0.6),
            sz: scale,
            hex: pick(rng, TUFT_COLORS)
        });
        planted++;
    }

    PATH_SAMPLES.forEach(({ width, samples }) => {
        for (let i = 0; i < samples.length; i += 2) {
            const sample = samples[i];
            const side = rng() < 0.5 ? -1 : 1;
            const offset = side * (width / 2 + 0.35 + rng() * 0.7);
            const x = sample.x + -sample.tz * offset;
            const z = sample.z + sample.tx * offset;

            if (!placement.isFree(x, z, 0.1, { paths: false, plazas: true })) continue;

            const scale = 0.9 + rng() * 0.9;

            tufts.add(x, 0, z, {
                ry: rng() * Math.PI * 2,
                sx: scale,
                sy: scale,
                sz: scale,
                hex: pick(rng, TUFT_COLORS)
            });
        }
    });

    flowers.done();
    dots.done();
    tufts.done();

    console.log('VEGETACIÓN GENERADA:', obstacles.length, 'obstáculos,', planted, 'mechones de pasto');

    return obstacles;
}
