
import * as THREE from 'three';

export function createObstacles(scene) {
    const obstacles = [];

    const positions = [
        [-9, -9],
        [-9, 0],
        [-9, 9],
        [9, -9],
        [9, 0],
        [9, 9],
        [-5, 14],
        [5, 14]
    ];

    positions.forEach(([x, z]) => {
        const tree = new THREE.Group();

        const trunk = new THREE.Mesh(
            new THREE.CylinderGeometry(0.3, 0.4, 2, 8),
            new THREE.MeshStandardMaterial({
                color: 0x79502b
            })
        );

        trunk.position.y = 1;
        trunk.castShadow = true;

        const leaves = new THREE.Mesh(
            new THREE.ConeGeometry(1.5, 3.5, 8),
            new THREE.MeshStandardMaterial({
                color: 0x237a38
            })
        );

        leaves.position.y = 3.5;
        leaves.castShadow = true;

        tree.add(trunk, leaves);
        tree.position.set(x, 0, z);

        scene.add(tree);

        obstacles.push({
            x,
            z,
            radius: 1.8
        });
    });

    return obstacles;
}
