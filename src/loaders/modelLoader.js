
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader();

export function loadModel(path, onSuccess, onError) {
    loader.load(
        path,
        (gltf) => {
            const model = gltf.scene;

            model.traverse((object) => {
                if (object.isMesh) {
                    object.castShadow = true;
                    object.receiveShadow = true;
                }
            });

            onSuccess(model, gltf.animations);
        },
        undefined,
        (error) => {
            console.error(`Error al cargar el modelo: ${path}`, error);

            if (onError) {
                onError(error);
            }
        }
    );
}
