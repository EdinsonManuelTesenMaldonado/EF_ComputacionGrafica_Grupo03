
import * as THREE from 'three';

export function addLights(scene) {
    const hemisphere = new THREE.HemisphereLight(
        0xffffff,
        0x557744,
        2
    );

    scene.add(hemisphere);

    const sunlight = new THREE.DirectionalLight(
        0xffffff,
        2.5
    );

    sunlight.position.set(12, 20, 10);
    sunlight.castShadow = true;

    sunlight.shadow.mapSize.set(2048, 2048);
    sunlight.shadow.camera.left = -25;
    sunlight.shadow.camera.right = 25;
    sunlight.shadow.camera.top = 25;
    sunlight.shadow.camera.bottom = -25;

    scene.add(sunlight);
}
