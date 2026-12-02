import * as THREE from 'three';
import {
    PATHS,
    PATH_SAMPLES,
    PONDS,
    PLAZAS,
    PLAYGROUND,
    buildCurve,
    createRandom,
    inPlaza,
    angleDiff,
    animate
} from './layout.js';

// Evita parpadeos (z-fighting) entre capas planas del suelo
function layer(material, level) {
    material.polygonOffset = true;
    material.polygonOffsetFactor = -level;
    material.polygonOffsetUnits = -level;
    return material;
}

function createSpeckleTexture({ base, colors, count, repeat, rng }) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;

    const context = canvas.getContext('2d');

    context.fillStyle = base;
    context.fillRect(0, 0, 512, 512);

    for (let i = 0; i < count; i++) {
        context.fillStyle = colors[Math.floor(rng() * colors.length)];
        context.beginPath();
        context.arc(rng() * 512, rng() * 512, rng() * 2 + 0.5, 0, Math.PI * 2);
        context.fill();
    }

    const texture = new THREE.CanvasTexture(canvas);

    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(repeat[0], repeat[1]);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;

    return texture;
}

function createStoneTexture(rng) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;

    const context = canvas.getContext('2d');

    context.fillStyle = '#8f8a7b';
    context.fillRect(0, 0, 512, 512);

    const tiles = 8;
    const size = 512 / tiles;

    for (let row = 0; row < tiles; row++) {
        for (let col = 0; col < tiles; col++) {
            const v = 168 + Math.floor(rng() * 34);

            context.fillStyle = `rgb(${v}, ${v - 6}, ${v - 18})`;
            context.fillRect(col * size + 2, row * size + 2, size - 4, size - 4);
        }
    }

    for (let i = 0; i < 3000; i++) {
        context.fillStyle = rng() > 0.5
            ? 'rgba(0, 0, 0, 0.06)'
            : 'rgba(255, 255, 255, 0.08)';

        context.beginPath();
        context.arc(rng() * 512, rng() * 512, rng() * 1.6 + 0.4, 0, Math.PI * 2);
        context.fill();
    }

    const texture = new THREE.CanvasTexture(context.canvas);

    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;

    return texture;
}

function createSoftCircleTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;

    const context = canvas.getContext('2d');
    const gradient = context.createRadialGradient(64, 64, 4, 64, 64, 64);

    gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
    gradient.addColorStop(0.55, 'rgba(255, 255, 255, 0.6)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

    context.fillStyle = gradient;
    context.fillRect(0, 0, 128, 128);

    return new THREE.CanvasTexture(canvas);
}

function createPath(points, width, material, scene) {
    const curve = buildCurve(points);

    const segments = Math.max(120, points.length * 35);
    const vertices = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i <= segments; i++) {
        const u = i / segments;
        const point = curve.getPoint(u);
        const tangent = curve.getTangent(u).normalize();

        const perpendicular = new THREE.Vector3(-tangent.z, 0, tangent.x);

        const left = point.clone().addScaledVector(perpendicular, width / 2);
        const right = point.clone().addScaledVector(perpendicular, -width / 2);

        vertices.push(left.x, 0, left.z, right.x, 0, right.z);
        uvs.push(0, u, 1, u);

        if (i < segments) {
            const index = i * 2;

            indices.push(index, index + 1, index + 2, index + 1, index + 3, index + 2);
        }
    }

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    const path = new THREE.Mesh(geometry, material);

    path.position.y = 0.035;
    path.receiveShadow = true;

    scene.add(path);
}

function createFarGround(scene) {
    // Evita ver el vacío del mundo detrás de los árboles del borde
    const far = new THREE.Mesh(
        new THREE.PlaneGeometry(700, 700),
        new THREE.MeshStandardMaterial({ color: 0x5f8f45, roughness: 1 })
    );

    far.rotation.x = -Math.PI / 2;
    far.position.y = -0.06;
    far.receiveShadow = true;

    scene.add(far);
}

function createGrassPatches(scene, rng) {
    const texture = createSoftCircleTexture();

    const tones = [
        { color: 0x9fc95f, opacity: 0.38 },
        { color: 0x3f7f3a, opacity: 0.30 },
        { color: 0xb9bd62, opacity: 0.26 }
    ];

    const materials = tones.map(tone =>
        layer(
            new THREE.MeshBasicMaterial({
                color: tone.color,
                map: texture,
                transparent: true,
                opacity: tone.opacity,
                depthWrite: false
            }),
            1
        )
    );

    const geometry = new THREE.PlaneGeometry(1, 1);

    geometry.rotateX(-Math.PI / 2);

    for (let i = 0; i < 70; i++) {
        const patch = new THREE.Mesh(geometry, materials[i % materials.length]);

        patch.position.set(
            (rng() - 0.5) * 118,
            0.012,
            (rng() - 0.5) * 118
        );

        patch.scale.set(6 + rng() * 12, 1, 6 + rng() * 12);
        patch.rotation.y = rng() * Math.PI;

        scene.add(patch);
    }
}

function createPlazas(scene, rng) {
    const baseStone = createStoneTexture(rng);

    const curbMaterial = layer(
        new THREE.MeshStandardMaterial({ color: 0x8f8a7c, roughness: 1 }),
        5
    );

    const insetMaterial = layer(
        new THREE.MeshStandardMaterial({ color: 0x77715f, roughness: 1 }),
        4
    );

    PLAZAS.forEach(plaza => {
        const texture = baseStone.clone();

        texture.needsUpdate = true;
        texture.repeat.set(plaza.radius / 3.6, plaza.radius / 3.6);

        const floorGeometry = new THREE.CircleGeometry(plaza.radius, 64);

        floorGeometry.rotateX(-Math.PI / 2);

        const floor = new THREE.Mesh(
            floorGeometry,
            layer(
                new THREE.MeshStandardMaterial({ map: texture, roughness: 1 }),
                3
            )
        );

        floor.position.set(plaza.x, 0.05, plaza.z);
        floor.receiveShadow = true;
        scene.add(floor);

        const inset = new THREE.RingGeometry(plaza.radius - 1.3, plaza.radius - 1.1, 64);

        inset.rotateX(-Math.PI / 2);

        const insetMesh = new THREE.Mesh(inset, insetMaterial);

        insetMesh.position.set(plaza.x, 0.055, plaza.z);
        insetMesh.receiveShadow = true;
        scene.add(insetMesh);

        const curb = new THREE.RingGeometry(plaza.radius, plaza.radius + 0.5, 64);

        curb.rotateX(-Math.PI / 2);

        const curbMesh = new THREE.Mesh(curb, curbMaterial);

        curbMesh.position.set(plaza.x, 0.06, plaza.z);
        curbMesh.receiveShadow = true;
        scene.add(curbMesh);
    });
}

function createPlaygroundGround(scene, rng) {
    const width = PLAYGROUND.maxX - PLAYGROUND.minX;
    const depth = PLAYGROUND.maxZ - PLAYGROUND.minZ;

    const texture = createSpeckleTexture({
        base: '#dcc796',
        colors: ['rgba(180, 150, 95, 0.15)', 'rgba(250, 235, 190, 0.2)'],
        count: 6000,
        repeat: [width / 4, depth / 4],
        rng
    });

    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(width, depth),
        layer(new THREE.MeshStandardMaterial({ map: texture, roughness: 1 }), 2)
    );

    ground.rotation.x = -Math.PI / 2;
    ground.position.set(
        (PLAYGROUND.minX + PLAYGROUND.maxX) / 2,
        0.04,
        (PLAYGROUND.minZ + PLAYGROUND.maxZ) / 2
    );
    ground.receiveShadow = true;

    scene.add(ground);
}

// Piedritas a ambos lados de los caminos para dar borde y definición
function createPathEdging(scene, rng) {
    const entries = [];

    PATH_SAMPLES.forEach(({ width, samples }) => {
        samples.forEach(sample => {
            if (inPlaza(sample.x, sample.z, 0.8)) return;

            [-1, 1].forEach(side => {
                if (rng() < 0.18) return;

                const offset = side * (width / 2 + 0.02 + rng() * 0.2);

                entries.push({
                    x: sample.x + -sample.tz * offset + (rng() - 0.5) * 0.3,
                    z: sample.z + sample.tx * offset + (rng() - 0.5) * 0.3,
                    sx: 0.8 + rng() * 1.1,
                    sy: 0.5 + rng() * 0.5,
                    sz: 0.8 + rng() * 1.1,
                    ry: rng() * Math.PI,
                    shade: 0.55 + rng() * 0.35
                });
            });
        });
    });

    const mesh = new THREE.InstancedMesh(
        new THREE.DodecahedronGeometry(0.13, 0),
        new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }),
        entries.length
    );

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    entries.forEach((entry, index) => {
        dummy.position.set(entry.x, 0.06, entry.z);
        dummy.rotation.set(0, entry.ry, 0);
        dummy.scale.set(entry.sx, entry.sy, entry.sz);
        dummy.updateMatrix();

        mesh.setMatrixAt(index, dummy.matrix);
        mesh.setColorAt(index, color.setRGB(entry.shade, entry.shade * 0.97, entry.shade * 0.88));
    });

    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;

    scene.add(mesh);
}

function createPond(scene, pond, index) {
    const { x, z, scale } = pond;
    const rng = createRandom(900 + index);

    const shoreShape = new THREE.Shape();

    shoreShape.moveTo(-8, -1);
    shoreShape.bezierCurveTo(-9, 3, -5, 7, -1, 7.5);
    shoreShape.bezierCurveTo(4, 9, 9, 5, 8, 1);
    shoreShape.bezierCurveTo(8, -3, 5, -7, 0, -7);
    shoreShape.bezierCurveTo(-4, -8, -7, -5, -8, -1);

    const waterShape = new THREE.Shape();

    waterShape.moveTo(-7, -1);
    waterShape.bezierCurveTo(-8, 3, -4.5, 6, -1, 6.5);
    waterShape.bezierCurveTo(3.5, 8, 7.5, 4.5, 7, 1);
    waterShape.bezierCurveTo(7, -3, 4, -6, 0, -6);
    waterShape.bezierCurveTo(-3.5, -7, -6, -4, -7, -1);

    const shoreGeometry = new THREE.ShapeGeometry(shoreShape);

    shoreGeometry.rotateX(-Math.PI / 2);
    shoreGeometry.scale(scale, scale, scale);

    const shore = new THREE.Mesh(
        shoreGeometry,
        new THREE.MeshStandardMaterial({ color: 0xc5b184, roughness: 1 })
    );

    shore.position.set(x, 0.025, z);
    shore.receiveShadow = true;
    scene.add(shore);

    const waterGeometry = new THREE.ShapeGeometry(waterShape);

    waterGeometry.rotateX(-Math.PI / 2);
    waterGeometry.scale(scale, scale, scale);

    const water = new THREE.Mesh(
        waterGeometry,
        new THREE.MeshStandardMaterial({
            color: 0x4cabc0,
            roughness: 0.22,
            metalness: 0.12,
            transparent: true,
            opacity: 0.88
        })
    );

    water.position.set(x, 0.07, z);
    water.receiveShadow = true;
    scene.add(water);

    const reflection = new THREE.Mesh(
        new THREE.CircleGeometry(1.4 * scale, 32),
        new THREE.MeshBasicMaterial({ color: 0xa8e2e6, transparent: true, opacity: 0.24 })
    );

    reflection.rotation.x = -Math.PI / 2;
    reflection.position.set(x - 2 * scale, 0.085, z - 1.5 * scale);
    scene.add(reflection);

    // Nenúfares con flores de loto
    const padGeometry = new THREE.CircleGeometry(1, 14, 0, Math.PI * 1.86);

    padGeometry.rotateX(-Math.PI / 2);

    const padMaterial = new THREE.MeshStandardMaterial({
        color: 0x3e8f48,
        roughness: 0.8,
        side: THREE.DoubleSide
    });

    const lotusGeometry = new THREE.SphereGeometry(0.1, 8, 6);
    const lotusMaterial = new THREE.MeshStandardMaterial({ color: 0xf29ac0, roughness: 0.7 });
    const lotusCenter = new THREE.MeshStandardMaterial({ color: 0xf2d95c, roughness: 0.7 });

    const padCount = Math.round(11 * scale);

    for (let i = 0; i < padCount; i++) {
        const angle = rng() * Math.PI * 2;
        const distance = Math.sqrt(rng()) * 0.7;

        if (distance > 0.3 && angleDiff(angle, pond.dockAngle) < 0.45) continue;

        const px = x + Math.cos(angle) * pond.rx * distance;
        const pz = z + Math.sin(angle) * pond.rz * distance;
        const radius = 0.35 + rng() * 0.35;

        const pad = new THREE.Mesh(padGeometry, padMaterial);

        pad.scale.set(radius, 1, radius);
        pad.position.set(px, 0.095, pz);
        pad.rotation.y = rng() * Math.PI * 2;
        pad.receiveShadow = true;
        scene.add(pad);

        if (rng() < 0.4) {
            const lotus = new THREE.Group();

            for (let p = 0; p < 6; p++) {
                const petalAngle = (p / 6) * Math.PI * 2;
                const petal = new THREE.Mesh(lotusGeometry, lotusMaterial);

                petal.scale.set(1, 0.55, 1.5);
                petal.position.set(Math.cos(petalAngle) * 0.1, 0.12, Math.sin(petalAngle) * 0.1);
                petal.rotation.y = -petalAngle;
                lotus.add(petal);
            }

            const center = new THREE.Mesh(lotusGeometry, lotusCenter);

            center.scale.setScalar(0.7);
            center.position.y = 0.12;
            lotus.add(center);

            lotus.position.set(px, 0.09, pz);
            scene.add(lotus);
        }
    }

    // Ondas suaves en el agua
    for (let i = 0; i < 3; i++) {
        const ringGeometry = new THREE.RingGeometry(0.9, 1, 40);

        ringGeometry.rotateX(-Math.PI / 2);

        const ring = new THREE.Mesh(
            ringGeometry,
            new THREE.MeshBasicMaterial({
                color: 0xffffff,
                transparent: true,
                opacity: 0,
                depthWrite: false
            })
        );

        const angle = rng() * Math.PI * 2;
        const distance = 0.15 + rng() * 0.35;

        ring.position.set(
            x + Math.cos(angle) * pond.rx * distance,
            0.1,
            z + Math.sin(angle) * pond.rz * distance
        );

        const offset = rng();

        animate(ring, time => {
            const phase = (time * 0.22 + offset) % 1;

            ring.scale.setScalar(0.3 + phase * 2.4 * scale);
            ring.material.opacity = (1 - phase) * 0.38;
        });

        scene.add(ring);
    }
}

export function createTerrain(scene) {
    const rng = createRandom(4242);
    const terrainSize = 128;

    createFarGround(scene);

    const grass = new THREE.Mesh(
        new THREE.PlaneGeometry(terrainSize, terrainSize),
        new THREE.MeshStandardMaterial({
            map: createSpeckleTexture({
                base: '#78a94f',
                colors: [
                    'rgba(42, 104, 43, 0.15)',
                    'rgba(180, 211, 112, 0.16)',
                    'rgba(220, 235, 155, 0.10)',
                    'rgba(65, 130, 48, 0.14)'
                ],
                count: 18000,
                repeat: [16, 16],
                rng
            }),
            roughness: 1
        })
    );

    grass.rotation.x = -Math.PI / 2;
    grass.receiveShadow = true;

    scene.add(grass);

    createGrassPatches(scene, rng);

    const pathMaterial = layer(
        new THREE.MeshStandardMaterial({
            map: createSpeckleTexture({
                base: '#c5a878',
                colors: ['rgba(105, 77, 43, 0.13)', 'rgba(245, 222, 165, 0.18)'],
                count: 12000,
                repeat: [2, 12],
                rng
            }),
            roughness: 1,
            side: THREE.DoubleSide
        }),
        2
    );

    PATHS.forEach(path => {
        createPath(path.points, path.width, pathMaterial, scene);
    });

    createPlaygroundGround(scene, rng);
    createPlazas(scene, rng);

    PONDS.forEach((pond, index) => createPond(scene, pond, index));

    createPathEdging(scene, rng);
}
