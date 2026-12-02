
import * as THREE from 'three';

export class Collectible {
    constructor(scene, position, type, index) {
        this.scene = scene;
        this.type = type;
        this.collected = false;
        this.time = index * 0.7;

        this.object = new THREE.Group();
        this.object.position.set(position[0], 0.35, position[1]);

        const materials = {
            bottle: new THREE.MeshStandardMaterial({
                color: 0x38bdf8,
                roughness: 0.35,
                metalness: 0.1
            }),
            can: new THREE.MeshStandardMaterial({
                color: 0xe5e7eb,
                roughness: 0.3,
                metalness: 0.7
            }),
            paper: new THREE.MeshStandardMaterial({
                color: 0xfacc15,
                roughness: 0.9
            })
        };

        const capMaterial = new THREE.MeshStandardMaterial({
            color: 0x166534
        });

        if (type === 'bottle') {
            const body = new THREE.Mesh(
                new THREE.CylinderGeometry(0.15, 0.18, 0.55, 12),
                materials.bottle
            );

            body.position.y = 0.28;

            const neck = new THREE.Mesh(
                new THREE.CylinderGeometry(0.07, 0.1, 0.16, 12),
                materials.bottle
            );

            neck.position.y = 0.64;

            const cap = new THREE.Mesh(
                new THREE.CylinderGeometry(0.075, 0.075, 0.07, 12),
                capMaterial
            );

            cap.position.y = 0.755;

            this.object.add(body, neck, cap);
        }

        if (type === 'can') {
            const can = new THREE.Mesh(
                new THREE.CylinderGeometry(0.19, 0.19, 0.55, 16),
                materials.can
            );

            can.position.y = 0.28;
            this.object.add(can);
        }

        if (type === 'paper') {
            const paper = new THREE.Mesh(
                new THREE.BoxGeometry(0.42, 0.07, 0.32),
                materials.paper
            );

            paper.position.y = 0.08;
            paper.rotation.y = 0.5;

            this.object.add(paper);
        }

        this.object.rotation.y = index * 0.8;

        this.object.traverse((child) => {
            if (child.isMesh) {
                child.castShadow = true;
                child.receiveShadow = true;
            }
        });

        this.scene.add(this.object);
    }

    update(delta) {
        if (this.collected) return;

        this.time += delta;

        this.object.rotation.y += delta * 0.8;
        this.object.position.y = 0.35 + Math.sin(this.time * 2) * 0.08;
    }

    remove() {
        this.collected = true;
        this.scene.remove(this.object);

        this.object.traverse((child) => {
            if (child.isMesh) {
                child.geometry.dispose();
                child.material.dispose();
            }
        });
    }
}
