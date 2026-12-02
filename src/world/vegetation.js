
import * as THREE from 'three';

export function createVegetation(scene) {
    const positions = [
        [-14, -13],
        [-13, 5],
        [14, 12],
        [13, -5],
        [-14, 13],
        [14, -13]
    ];

    positions.forEach(([x, z]) => {
        const grass = new THREE.Group();

        for (let i = 0; i < 3; i++) {
            const blade = new THREE.Mesh(
                new THREE.ConeGeometry(0.12, 0.8, 4),
                new THREE.MeshStandardMaterial({
                    color: 0x398b35
                })
            );

            blade.position.set(
                (Math.random() - 0.5) * 0.35,
                0.35,
                (Math.random() - 0.5) * 0.35
            );

            blade.rotation.z = (Math.random() - 0.5) * 0.4;
            grass.add(blade);
        }

        grass.position.set(x, 0, z);
        scene.add(grass);
    });
}
