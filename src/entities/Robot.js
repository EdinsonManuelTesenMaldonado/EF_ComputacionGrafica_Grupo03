
import * as THREE from 'three';
import { loadModel } from '../loaders/modelLoader.js';

export class Robot {
    constructor(scene) {
        this.scene = scene;
        this.model = null;
        this.mixer = null;
        this.actions = {};
        this.currentAction = null;
        this.loaded = false;

        this.speed = 5;
        this.runSpeed = 8;
    }

    load() {
        return new Promise((resolve, reject) => {
            console.log('Cargando robot...');

            loadModel(
                '/models/robot.glb',
                (model, animations) => {
                    this.model = model;

                    model.position.set(0, 0, 5);
                    model.rotation.set(0, 0, 0);
                    model.scale.setScalar(0.5);

                    model.traverse((object) => {
                        if (object.isMesh) {
                            object.castShadow = true;
                            object.receiveShadow = true;
                            object.frustumCulled = false;
                        }
                    });

                    this.scene.add(model);

                    this.mixer = new THREE.AnimationMixer(model);

                    animations.forEach((clip) => {
                        const name = clip.name.toLowerCase();
                        this.actions[name] = this.mixer.clipAction(clip);
                    });

                    this.loaded = true;

                    console.log('===== ROBOT CARGADO =====');
                    console.log('POSICIÓN:', model.position.toArray());
                    console.log('ESCALA:', model.scale.toArray());
                    console.log('ANIMACIONES:', Object.keys(this.actions));

                    const bounds = new THREE.Box3().setFromObject(model);
                    const size = new THREE.Vector3();
                    bounds.getSize(size);

                    console.log('DIMENSIONES:', size.toArray());

                    this.playAnimation('idle');

                    resolve(this);
                },
                (error) => {
                    console.error('ERROR AL CARGAR ROBOT:', error);
                    reject(error);
                }
            );
        });
    }

    playAnimation(name) {
        if (!this.loaded || !this.mixer) return;

        let action = this.actions[name.toLowerCase()];

        if (!action && name.toLowerCase() === 'running') {
            action = this.actions.walking;
        }

        if (!action) {
            action = this.actions.idle;
        }

        if (!action || action === this.currentAction) return;

        if (this.currentAction) {
            this.currentAction.fadeOut(0.2);
        }

        action.reset();
        action.fadeIn(0.2);
        action.play();

        this.currentAction = action;
    }

    update(delta) {
        if (!this.loaded || !this.mixer) return;

        this.mixer.update(delta);
    }

    get position() {
        return this.model ? this.model.position : null;
    }

    get object() {
        return this.model;
    }
}
