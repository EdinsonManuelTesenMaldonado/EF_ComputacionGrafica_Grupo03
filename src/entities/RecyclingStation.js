
import * as THREE from 'three';
import { loadModel } from '../loaders/modelLoader.js';

export class RecyclingStation {
    constructor(scene, position = [0, -14]) {
        this.scene = scene;
        this.position = new THREE.Vector3(position[0], 0, position[1]);

        this.group = new THREE.Group();
        this.group.position.copy(this.position);

        this.scene.add(this.group);

        this.model = null;
        this.loaded = false;
        this.nearby = false;

        this.interactionRadius = 3.5;

        this.load();
    }

    load() {
        loadModel(
            '/models/structures/recycling_station.glb',
            (model) => {
                this.model = model;

                const bounds = new THREE.Box3().setFromObject(model);
                const size = new THREE.Vector3();
                const center = new THREE.Vector3();

                bounds.getSize(size);
                bounds.getCenter(center);

                const maxDimension = Math.max(size.x, size.y, size.z);

                if (maxDimension <= 0) {
                    console.error('La estación tiene dimensiones inválidas.');
                    return;
                }

                const targetSize = 4.5;
                const scale = targetSize / maxDimension;

                model.scale.setScalar(scale);

                model.position.set(
                    -center.x * scale,
                    -bounds.min.y * scale,
                    -center.z * scale
                );

                model.traverse((child) => {
                    if (child.isMesh) {
                        child.castShadow = true;
                        child.receiveShadow = true;
                    }
                });

                this.group.add(model);
                this.loaded = true;

                console.log('ESTACIÓN DE RECICLAJE CARGADA');
                console.log('ESCALA:', scale);
                console.log('DIMENSIONES ORIGINALES:', size.toArray());
            },
            (error) => {
                console.error('ERROR AL CARGAR LA ESTACIÓN:', error);
            }
        );
    }

    update(robotPosition) {
        if (!robotPosition) {
            this.nearby = false;
            return;
        }

        const dx = robotPosition.x - this.position.x;
        const dz = robotPosition.z - this.position.z;

        this.nearby =
            Math.hypot(dx, dz) <= this.interactionRadius;
    }

    interact(gameState) {
        if (!this.nearby) return false;

        if (gameState.collected < gameState.totalCollectibles) {
            return false;
        }

        if (gameState.finished) return false;

        gameState.finish('victory');

        console.log('ENTREGA COMPLETADA');
        console.log('VICTORIA: PARQUE LIMPIO');

        return true;
    }

    getMessage(gameState) {
        if (gameState.finished) return '';

        if (gameState.collected >= gameState.totalCollectibles) {
            return this.nearby
                ? '¡Presiona E para entregar los residuos!'
                : '¡Todos los residuos recogidos! Dirígete a la estación.';
        }

        if (this.nearby) {
            return `Estación de reciclaje: faltan ${gameState.remaining} residuos.`;
        }

        return `¡Te quedan ${gameState.remaining} residuos!`;
    }
}
