import fs from 'node:fs';
import path from 'node:path';

const archivo = path.resolve('public/models/robot.glb');

if (!fs.existsSync(archivo)) {
    console.error('No se encontró:', archivo);
    process.exit(1);
}

const buffer = fs.readFileSync(archivo);

const magic = buffer.toString('ascii', 0, 4);
const version = buffer.readUInt32LE(4);
const longitud = buffer.readUInt32LE(8);
const longitudJSON = buffer.readUInt32LE(12);

if (magic !== 'glTF') {
    throw new Error('El archivo no es un GLB válido.');
}

const json = JSON.parse(
    buffer.subarray(20, 20 + longitudJSON).toString('utf8')
);

console.log('\n===== CABECERA GLB =====');
console.log({ magic, version, longitud });

console.log('\n===== NODOS =====');
json.nodes?.forEach((node, index) => {
    console.log({
        index,
        nombre: node.name,
        mesh: node.mesh,
        skin: node.skin,
        escala: node.scale,
        posicion: node.translation
    });
});

console.log('\n===== MALLAS =====');
json.meshes?.forEach((mesh, index) => {
    console.log({
        index,
        nombre: mesh.name,
        primitivas: mesh.primitives?.length,
        detalles: mesh.primitives?.map(p => ({
            atributos: p.attributes,
            indices: p.indices,
            material: p.material
        }))
    });
});

console.log('\n===== SKINS =====');
console.log(json.skins);

console.log('\n===== ESCENAS =====');
console.log(json.scenes);

console.log('\n===== FIN =====');
