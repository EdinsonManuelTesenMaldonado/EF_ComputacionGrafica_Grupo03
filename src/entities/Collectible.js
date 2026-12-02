
import * as THREE from 'three';
import { loadModel } from '../loaders/modelLoader.js';

const MODEL_PATHS = {
    bottle: '/models/collectibles/bottle.glb',
    can: '/models/collectibles/can.glb',
    paper: '/models/collectibles/paper.glb'
};

const MODEL_SIZES = {
    bottle: 0.9,
    can: 0.75,
    paper: 0.65
};

const modelCache = new Map();

function getModel(type) {
    if (modelCache.has(type)) {
        return modelCache.get(type);
    }

    const promise = new Promise((resolve, reject) => {
        const path = MODEL_PATHS[type];

        if (!path) {
            reject(new Error(`Tipo de residuo desconocido: ${type}`));
            return;
        }

        loadModel(
            path,
            (model) => resolve(model),
            (error) => reject(error)
        );
    });

    modelCache.set(type, promise);

    return promise;
}

function prepareModel(model, type) {
    const instance = model.clone(true);

    instance.traverse((child) => {
        if (!child.isMesh) return;

        if (Array.isArray(child.material)) {
            child.material = child.material.map(material => material.clone());
        } else {
            child.material = child.material.clone();
        }

        child.castShadow = true;
        child.receiveShadow = true;
    });

    const bounds = new THREE.Box3().setFromObject(instance);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();

    bounds.getSize(size);
    bounds.getCenter(center);

    const maxDimension = Math.max(size.x, size.y, size.z);

    if (maxDimension <= 0) {
        throw new Error(`El modelo ${type} tiene dimensiones inválidas`);
    }

    const targetSize = MODEL_SIZES[type];
    const scale = targetSize / maxDimension;

    instance.scale.multiplyScalar(scale);

    instance.position.set(
        -center.x * scale,
        -bounds.min.y * scale,
        -center.z * scale
    );

    return instance;
}

function createArrowMaterial() {
    const canvas = document.createElement('canvas');

    canvas.width = 256;
    canvas.height = 256;

    const context = canvas.getContext('2d');

    context.clearRect(0, 0, 256, 256);

    context.beginPath();
    context.moveTo(105, 24);
    context.lineTo(151, 24);
    context.lineTo(151, 126);
    context.lineTo(218, 126);
    context.lineTo(128, 232);
    context.lineTo(38, 126);
    context.lineTo(105, 126);
    context.closePath();

    context.shadowColor = '#ff0000';
    context.shadowBlur = 25;
    context.fillStyle = '#ff2020';
    context.fill();

    context.shadowBlur = 0;
    context.lineJoin = 'round';
    context.lineWidth = 12;
    context.strokeStyle = '#ffffff';
    context.stroke();

    context.fillStyle = '#ff2020';
    context.fill();

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;

    return new THREE.SpriteMaterial({
        map: texture,
        transparent: true,
        opacity: 1,
        depthTest: false,
        depthWrite: false
    });
}

export class Collectible {
    constructor(scene, position, type, index) {
        this.scene = scene;
        this.type = type;
        this.collected = false;
        this.time = index * 0.7;
        this.baseHeight = 0.35;
        this.model = null;
        this.marker = null;

        this.object = new THREE.Group();

        this.object.position.set(
            position[0],
            this.baseHeight,
            position[1]
        );

        this.object.rotation.y = index * 0.8;

        this.scene.add(this.object);

        this.createMarker();

        this.load();
    }

    createMarker() {
        const material = createArrowMaterial();

        this.marker = new THREE.Sprite(material);

        this.marker.position.set(0, 1.45, 0);
        this.marker.scale.set(0.95, 0.95, 1);
        this.marker.renderOrder = 10;

        this.object.add(this.marker);
    }

    async load() {
        try {
            const originalModel = await getModel(this.type);

            if (this.collected) return;

            this.model = prepareModel(originalModel, this.type);

            this.object.add(this.model);

        } catch (error) {
            console.error(
                `No se pudo cargar el residuo ${this.type}:`,
                error
            );
        }
    }

    update(delta) {
        if (this.collected) return;

        this.time += delta;

        this.object.rotation.y += delta * 0.8;

        this.object.position.y =
            this.baseHeight + Math.sin(this.time * 2) * 0.08;

        if (this.marker) {
            this.marker.position.y =
                1.45 + Math.sin(this.time * 3) * 0.12;

            this.marker.material.opacity =
                0.85 + Math.sin(this.time * 4) * 0.15;
        }
    }

    remove() {
        if (this.collected) return;

        this.collected = true;

        this.scene.remove(this.object);

        if (this.marker) {
            this.marker.material.map.dispose();
            this.marker.material.dispose();
            this.marker = null;
        }

        this.object.traverse((child) => {
            if (!child.isMesh) return;

            if (Array.isArray(child.material)) {
                child.material.forEach(material => material.dispose());
            } else if (child.material) {
                child.material.dispose();
            }
        });

        this.object.clear();
        this.model = null;
    }
}
