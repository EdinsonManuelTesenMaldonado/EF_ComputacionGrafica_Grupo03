import * as THREE from 'three';

/*
 * LAYOUT COMPARTIDO DEL PARQUE
 * Un solo lugar con caminos, estanques, plazoletas y un "registro de ocupación"
 * para que ningún módulo coloque cosas encima de otras ni deje huecos enormes.
 */

export const EDGE = 62;

export function createRandom(seed = 1) {
    let a = seed | 0;

    return function random() {
        a = (a + 0x6D2B79F5) | 0;
        let t = Math.imul(a ^ (a >>> 15), 1 | a);
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

// Anima un mesh usando onBeforeRender (no necesita bucle de update externo)
export function animate(mesh, update) {
    mesh.frustumCulled = false;
    mesh.onBeforeRender = () => update(performance.now() / 1000);
}

export function angleDiff(a, b) {
    return Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
}

export const PATHS = [
    {
        width: 5.5,
        points: [
            [0, -60], [-1, -45], [0, -30], [1, -15], [0, 0],
            [-1, 15], [0, 30], [1, 45], [0, 60]
        ]
    },
    {
        width: 4.8,
        points: [
            [-60, 0], [-45, 1], [-30, 0], [-15, -1], [0, 0],
            [15, 1], [30, 0], [45, -1], [60, 0]
        ]
    },
    {
        width: 3.8,
        points: [[0, -30], [-12, -32], [-24, -36], [-34, -40], [-43, -44]]
    },
    {
        width: 3.8,
        points: [[0, -30], [12, -32], [24, -36], [34, -40], [43, -44]]
    },
    {
        width: 3.8,
        points: [[0, 30], [-12, 32], [-24, 36], [-34, 40], [-43, 44]]
    },
    {
        // Ahora llega hasta la entrada del parque infantil
        width: 3.8,
        points: [[0, 30], [12, 32], [24, 36], [28, 40], [31.5, 42]]
    }
];

export const STRUCTURES = {
    gazebo: { x: -40, z: -42 },
    pergola: { x: 40, z: -42 },
    fountain: { x: -45, z: 43 },
    playground: { x: 40, z: 42 },
    swing: { x: 45, z: 47 },
    furniture: { x: 45, z: -34 }
};

export const PONDS = [
    { x: -39, z: -20, scale: 1.05, dockAngle: 0.5 },
    { x: 39, z: 20, scale: 0.9, dockAngle: Math.PI + 0.6 }
].map(pond => ({
    ...pond,
    rx: 8.8 * pond.scale,
    rz: 7.6 * pond.scale
}));

export const PLAZAS = [
    { x: 0, z: 0, radius: 9, kind: 'fountain' },
    { x: 0, z: -30, radius: 5, kind: 'roundabout', bed: 1.6 },
    { x: 0, z: 30, radius: 5, kind: 'roundabout', bed: 1.6 },
    { x: -30, z: 0, radius: 4.5, kind: 'roundabout', bed: 1.4 },
    { x: 30, z: 0, radius: 4.5, kind: 'roundabout', bed: 1.4 },
    { x: STRUCTURES.gazebo.x, z: STRUCTURES.gazebo.z, radius: 6.5, kind: 'plain' },
    { x: STRUCTURES.pergola.x, z: STRUCTURES.pergola.z, radius: 6.5, kind: 'plain' },
    { x: STRUCTURES.fountain.x, z: STRUCTURES.fountain.z, radius: 6.5, kind: 'plain' }
];

export const PLAYGROUND = { minX: 30.2, maxX: 54.2, minZ: 28.8, maxZ: 55.2 };

export function buildCurve(points) {
    return new THREE.CatmullRomCurve3(
        points.map(([x, z]) => new THREE.Vector3(x, 0, z)),
        false,
        'centripetal'
    );
}

// Muestras de cada camino (posición + tangente) para colocar cosas a lo largo
export const PATH_SAMPLES = PATHS.map(path => {
    const curve = buildCurve(path.points);
    const count = Math.max(8, Math.ceil(curve.getLength() / 1.2));
    const samples = [];

    for (let i = 0; i <= count; i++) {
        const u = i / count;
        const p = curve.getPointAt(u);
        const t = curve.getTangentAt(u);
        samples.push({ x: p.x, z: p.z, tx: t.x, tz: t.z, u });
    }

    return { width: path.width, samples };
});

function distToSegment(px, pz, ax, az, bx, bz) {
    const dx = bx - ax;
    const dz = bz - az;
    const lengthSq = dx * dx + dz * dz;

    let t = lengthSq === 0 ? 0 : ((px - ax) * dx + (pz - az) * dz) / lengthSq;
    t = Math.max(0, Math.min(1, t));

    return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

// Distancia libre hasta el borde del camino más cercano (negativo = encima)
export function pathClearance(x, z) {
    let best = Infinity;

    for (const { width, samples } of PATH_SAMPLES) {
        for (let i = 0; i < samples.length - 1; i++) {
            const a = samples[i];
            const b = samples[i + 1];
            const d = distToSegment(x, z, a.x, a.z, b.x, b.z) - width / 2;

            if (d < best) best = d;
        }
    }

    return best;
}

export function inPlaza(x, z, margin = 0) {
    return PLAZAS.some(
        plaza => Math.hypot(x - plaza.x, z - plaza.z) < plaza.radius + margin
    );
}

export function createPlacement() {
    const reserved = [];

    const anchors = [
        ...PLAZAS.map(p => ({ x: p.x, z: p.z, r: p.radius })),
        ...PONDS.map(p => ({ x: p.x, z: p.z, r: Math.max(p.rx, p.rz) * 0.9 }))
    ];

    const api = {
        reserved,

        isFree(x, z, r = 0.5, options = {}) {
            const {
                paths = true,
                ponds = true,
                plazas = true,
                playground = true,
                reservedZones = true
            } = options;

            if (Math.abs(x) > EDGE - r || Math.abs(z) > EDGE - r) {
                return false;
            }

            if (paths && pathClearance(x, z) < r + 0.5) return false;

            if (ponds) {
                for (const pond of PONDS) {
                    const nx = (x - pond.x) / (pond.rx + r);
                    const nz = (z - pond.z) / (pond.rz + r);

                    if (nx * nx + nz * nz < 1) return false;
                }
            }

            if (plazas && inPlaza(x, z, r + 0.3)) return false;

            if (
                playground &&
                x > PLAYGROUND.minX - r && x < PLAYGROUND.maxX + r &&
                z > PLAYGROUND.minZ - r && z < PLAYGROUND.maxZ + r
            ) {
                return false;
            }

            if (reservedZones) {
                for (const zone of reserved) {
                    if (Math.hypot(x - zone.x, z - zone.z) < zone.r + r) {
                        return false;
                    }
                }
            }

            return true;
        },

        reserve(x, z, r) {
            reserved.push({ x, z, r });
        },

        // Distancia hasta lo decorado más cercano (para detectar "huecos")
        gap(x, z) {
            let best = Infinity;

            for (const zone of reserved) {
                best = Math.min(best, Math.hypot(x - zone.x, z - zone.z) - zone.r);
            }

            for (const anchor of anchors) {
                best = Math.min(best, Math.hypot(x - anchor.x, z - anchor.z) - anchor.r);
            }

            return best;
        },

        find(rng, {
            minX = -EDGE, maxX = EDGE, minZ = -EDGE, maxZ = EDGE,
            r = 1, tries = 80, options
        } = {}) {
            for (let i = 0; i < tries; i++) {
                const x = minX + rng() * (maxX - minX);
                const z = minZ + rng() * (maxZ - minZ);

                if (api.isFree(x, z, r, options)) return { x, z };
            }

            return null;
        }
    };

    return api;
}