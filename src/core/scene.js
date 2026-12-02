
import * as THREE from 'three';

export function createScene() {
    const scene = new THREE.Scene();

    const environmentColor = 0x829b68;

    scene.background = new THREE.Color(environmentColor);
    scene.fog = new THREE.Fog(environmentColor, 65, 150);

    return scene;
}
