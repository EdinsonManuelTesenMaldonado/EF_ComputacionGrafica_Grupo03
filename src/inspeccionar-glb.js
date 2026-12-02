
import fs from 'node:fs';
import path from 'node:path';

const CARPETA_MODELOS = path.resolve('public/models');

function obtenerArchivos(carpeta) {
    return fs.readdirSync(carpeta, { withFileTypes: true })
        .flatMap((entrada) => {
            const ruta = path.join(carpeta, entrada.name);

            if (entrada.isDirectory()) {
                return obtenerArchivos(ruta);
            }

            return entrada.name.toLowerCase().endsWith('.glb')
                ? [ruta]
                : [];
        });
}

function inspeccionarGLB(archivo) {
    const buffer = fs.readFileSync(archivo);

    if (buffer.length < 20) {
        throw new Error('Archivo demasiado pequeño');
    }

    const magic = buffer.toString('ascii', 0, 4);
    const version = buffer.readUInt32LE(4);
    const longitud = buffer.readUInt32LE(8);

    if (magic !== 'glTF' || version !== 2 || longitud !== buffer.length) {
        throw new Error('Cabecera GLB inválida');
    }

    let offset = 12;
    let gltf = null;

    while (offset < buffer.length) {
        const longitudChunk = buffer.readUInt32LE(offset);
        const tipoChunk = buffer.readUInt32LE(offset + 4);

        const contenido = buffer.subarray(
            offset + 8,
            offset + 8 + longitudChunk
        );

        if (tipoChunk === 0x4E4F534A) {
            gltf = JSON.parse(contenido.toString('utf8'));
            break;
        }

        offset += 8 + longitudChunk;
    }

    if (!gltf) {
        throw new Error('No se encontró el contenido JSON');
    }

    const accesoresPosicion = [];

    gltf.meshes?.forEach((mesh) => {
        mesh.primitives?.forEach((primitive) => {
            const indice = primitive.attributes?.POSITION;

            if (indice === undefined) return;

            const accessor = gltf.accessors?.[indice];

            if (accessor) {
                accesoresPosicion.push({
                    min: accessor.min,
                    max: accessor.max
                });
            }
        });
    });

    const dimensiones = [0, 0, 0];

    accesoresPosicion.forEach(({ min, max }) => {
        if (!min || !max) return;

        for (let i = 0; i < 3; i++) {
            dimensiones[i] = Math.max(
                dimensiones[i],
                max[i] - min[i]
            );
        }
    });

    const animaciones = gltf.animations?.map((animation) => animation.name || 'Sin nombre') || [];

    return {
        archivo: path.relative(CARPETA_MODELOS, archivo),
        pesoKB: (buffer.length / 1024).toFixed(2),
        version,
        nodos: gltf.nodes?.length || 0,
        mallas: gltf.meshes?.length || 0,
        materiales: gltf.materials?.length || 0,
        texturas: gltf.textures?.length || 0,
        animaciones,
        skins: gltf.skins?.length || 0,
        dimensiones: dimensiones.map((valor) => valor.toFixed(2)),
        primitivas: gltf.meshes?.reduce(
            (total, mesh) => total + (mesh.primitives?.length || 0),
            0
        )
    };
}

if (!fs.existsSync(CARPETA_MODELOS)) {
    console.error('No existe la carpeta public/models');
    process.exit(1);
}

const archivos = obtenerArchivos(CARPETA_MODELOS);

console.log('\n========================================');
console.log('       INSPECCIÓN DE MODELOS GLB');
console.log('========================================');
console.log(`Modelos encontrados: ${archivos.length}\n`);

const resultados = [];

for (const archivo of archivos) {
    try {
        const resultado = inspeccionarGLB(archivo);
        resultados.push(resultado);

        console.log(`\n========== ${resultado.archivo} ==========`);
        console.log(`Peso: ${resultado.pesoKB} KB`);
        console.log(`Nodos: ${resultado.nodos}`);
        console.log(`Mallas: ${resultado.mallas}`);
        console.log(`Primitivas: ${resultado.primitivas}`);
        console.log(`Materiales: ${resultado.materiales}`);
        console.log(`Texturas: ${resultado.texturas}`);
        console.log(`Skins: ${resultado.skins}`);
        console.log(`Dimensiones locales: ${resultado.dimensiones.join(' x ')}`);
        console.log(`Animaciones: ${resultado.animaciones.length ? resultado.animaciones.join(', ') : 'Ninguna'}`);
    } catch (error) {
        console.error(`\nERROR: ${path.basename(archivo)}`);
        console.error(error.message);
    }
}

console.log('\n========================================');
console.log('             RESUMEN FINAL');
console.log('========================================');
console.log(`Total encontrados: ${archivos.length}`);
console.log(`Inspeccionados correctamente: ${resultados.length}`);
console.log(`Errores: ${archivos.length - resultados.length}`);

const totalKB = resultados.reduce(
    (total, modelo) => total + Number(modelo.pesoKB),
    0
);

console.log(`Peso total: ${(totalKB / 1024).toFixed(2)} MB`);

console.log('\n===== MODELOS CON ANIMACIONES =====');

resultados
    .filter((modelo) => modelo.animaciones.length > 0)
    .forEach((modelo) => {
        console.log(`${modelo.archivo}: ${modelo.animaciones.join(', ')}`);
    });

console.log('\n===== FIN DE INSPECCIÓN =====');
