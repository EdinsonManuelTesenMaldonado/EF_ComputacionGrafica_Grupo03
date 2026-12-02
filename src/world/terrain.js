
import * as THREE from 'three';

export function createTerrain(scene) {
    const groundGeometry = new THREE.PlaneGeometry(36, 36);

    const groundMaterial = new THREE.MeshStandardMaterial({
        color: 0x65a34f,
        roughness: 1
    });

    const ground = new THREE.Mesh(
        groundGeometry,
        groundMaterial
    );

    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const pathGeometry = new THREE.PlaneGeometry(5, 36);

    const pathMaterial = new THREE.MeshStandardMaterial({
        color: 0xc9ad79,
        roughness: 1
    });

    const path = new THREE.Mesh(
        pathGeometry,
        pathMaterial
    );

    path.rotation.x = -Math.PI / 2;
    path.position.y = 0.02;
    path.receiveShadow = true;
    scene.add(path);

    const grid = new THREE.GridHelper(
        36,
        36,
        0x557744,
        0x557744
    );

    grid.position.y = 0.03;
    grid.material.transparent = true;
    grid.material.opacity = 0.12;

    scene.add(grid);
}
