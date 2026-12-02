
import fs from 'node:fs';
import path from 'node:path';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const archivo = path.resolve('public/models/robot.glb');

if (!fs.existsSync(archivo)) {
    console.error('No se encontró el archivo:', archivo);
    process.exit(1);
}

const buffer = fs.readFileSync(archivo);

const magic = buffer.toString('ascii', 0, 4);
const version = buffer.readUInt32LE(4);
const longitud = buffer.readUInt32LE(8);
const longitudJSON = buffer.readUInt32LE(12);
const tipoJSON = buffer.readUInt32LE(16);

console.log('===== CABECERA GLB =====');
console.log({
    magic,
    version,
    longitud,
    longitudJSON,
    tipoJSON
});

if (magic !== 'glTF') {
    throw new Error('El archivo no tiene una cabecera GLB válida.');
}

const contenidoJSON = buffer
    .subarray(20, 20 + longitudJSON)
    .toString('utf8');

const gltf = JSON.parse(contenidoJSON);

console.log('===== NODOS =====');

gltf.nodes?.forEach((node, index) => {
    console.log({
        index,
        nombre: node.name,
        mesh: node.mesh,
        skin: node.skin,
        escala: node.scale,
        posicion: node.translation,
        rotacion: node.rotation
    });
});

console.log('===== MALLAS =====');

gltf.meshes?.forEach((mesh, index) => {
    console.log({
        index,
        nombre: mesh.name,
        primitivas: mesh.primitives?.length,
        detalles: mesh.primitives?.map(primitive => ({
            modo: primitive.mode,
            atributos: primitive.attributes,
            indices: primitive.indices,
            material: primitive.material
        }))
    });
});

console.log('===== SKINS =====');
console.log(gltf.skins);

console.log('===== ESCENAS =====');
console.log(gltf.scenes);

console.log('===== FIN DE INSPECCIÓN =====');
