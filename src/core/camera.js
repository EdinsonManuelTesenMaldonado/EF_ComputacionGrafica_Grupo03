
import * as THREE from 'three';

const CAMERA_DISTANCE = 15;
const CAMERA_HEIGHT = 13;
const CAMERA_SMOOTHING = 5;
const LOOK_HEIGHT = 1.2;

export function createCamera() {
    const camera = new THREE.PerspectiveCamera(
        55,
        window.innerWidth / window.innerHeight,
        0.1,
        1000
    );

    camera.position.set(0, CAMERA_HEIGHT, 5 + CAMERA_DISTANCE);

    camera.lookAt(0, LOOK_HEIGHT, 5);

    return camera;
}

export function updateCamera(camera, target, delta) {
    if (!target) return;

    const smoothing = 1 - Math.exp(-CAMERA_SMOOTHING * delta);

    const desiredPosition = new THREE.Vector3(
        target.position.x,
        target.position.y + CAMERA_HEIGHT,
        target.position.z + CAMERA_DISTANCE
    );

    camera.position.lerp(desiredPosition, smoothing);

    camera.lookAt(
        target.position.x,
        target.position.y + LOOK_HEIGHT,
        target.position.z
    );
}
