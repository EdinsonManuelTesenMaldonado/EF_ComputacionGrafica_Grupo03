
import '../styles/style.css';

import { createScene } from './core/scene.js';
import { createCamera, updateCamera } from './core/camera.js';
import { createRenderer } from './core/renderer.js';
import { addLights } from './core/lights.js';

import { createEnvironment } from './world/environment.js';
import { Robot } from './entities/Robot.js';
import { RecyclingStation } from './entities/RecyclingStation.js';

import { CollisionSystem } from './systems/CollisionSystem.js';
import { GameState } from './systems/GameState.js';
import { TimerSystem } from './systems/TimerSystem.js';
import { CollectionSystem } from './systems/CollectionSystem.js';

import { createHUD } from './ui/hud.js';
import { createGameOver } from './ui/gameOver.js';
import { createMenu } from './ui/menu.js';

async function initializeGame() {
    const container = document.getElementById('game-container');

    if (!container) {
        throw new Error('No se encontró #game-container');
    }

    const scene = createScene();
    const camera = createCamera();
    const renderer = createRenderer(container);

    addLights(scene);

    const obstacles = createEnvironment(scene);

    const collisionSystem = new CollisionSystem(
    obstacles,
    58,
    0.35
);

    const robot = new Robot(scene);

    await robot.load();

    const gameState = new GameState(10, 10);
    const timer = new TimerSystem(90);

    const hud = createHUD(container);
    const gameOver = createGameOver(container);

    const collectionSystem = new CollectionSystem(
        scene,
        robot,
        gameState,
        hud,
        timer
    );

    const recyclingStation = new RecyclingStation(
        scene,
        [0, -14]
    );

    hud.update(gameState, timer.remaining);

    const keys = {};

    window.addEventListener('keydown', (event) => {
        keys[event.key.toLowerCase()] = true;
    });

    window.addEventListener('keyup', (event) => {
        keys[event.key.toLowerCase()] = false;
    });

    window.addEventListener('blur', () => {
        Object.keys(keys).forEach(key => {
            keys[key] = false;
        });
    });

    const speed = 5;
    const runSpeed = 8;

    let currentMovementAnimation = 'idle';
let previousTime = 0;
let lastDisplayedTime = 90;
let gameOverShown = false;
let gameStarted = false;

createMenu(container, () => {
    gameStarted = true;
    previousTime = performance.now();

    Object.keys(keys).forEach(key => {
        keys[key] = false;
    });

    console.log('MISIÓN INICIADA');
});

    function animate(time) {
        requestAnimationFrame(animate);

        const delta = previousTime
            ? Math.min((time - previousTime) / 1000, 0.05)
            : 0;

        previousTime = time;
if (!gameStarted) {
    robot.update(delta);
    updateCamera(camera, robot.object, delta);
    renderer.render(scene, camera);
    return;
}
        if (!gameState.finished) {
            timer.update(delta);

            if (timer.finished) {
                gameState.finish('defeat');
            }
        }

        if (!gameState.finished) {
            let x = 0;
            let z = 0;

            if (keys['w'] || keys['arrowup']) z -= 1;
            if (keys['s'] || keys['arrowdown']) z += 1;
            if (keys['a'] || keys['arrowleft']) x -= 1;
            if (keys['d'] || keys['arrowright']) x += 1;

            if (x !== 0 || z !== 0) {
                const length = Math.hypot(x, z);

                x /= length;
                z /= length;

                const running = Boolean(keys['shift']);

                const movementSpeed = running
                    ? runSpeed
                    : speed;

                const moveX = x * movementSpeed * delta;
                const moveZ = z * movementSpeed * delta;

                const position = robot.position;

                const nextX = position.x + moveX;
                const nextZ = position.z + moveZ;

                if (!collisionSystem.isBlocked(nextX, nextZ)) {
                    position.x = nextX;
                    position.z = nextZ;
                } else {
                    if (!collisionSystem.isBlocked(nextX, position.z)) {
                        position.x = nextX;
                    }

                    if (!collisionSystem.isBlocked(position.x, nextZ)) {
                        position.z = nextZ;
                    }
                }

                robot.object.rotation.y = Math.atan2(x, z);

                const nextAnimation = running
                    ? 'running'
                    : 'walking';

                if (currentMovementAnimation !== nextAnimation) {
                    robot.playAnimation(nextAnimation);
                    currentMovementAnimation = nextAnimation;
                }
            } else {
                if (currentMovementAnimation !== 'idle') {
                    robot.playAnimation('idle');
                    currentMovementAnimation = 'idle';
                }
            }

            collectionSystem.update(delta);

            recyclingStation.update(robot.position);

            if (keys['e']) {
                recyclingStation.interact(gameState);
                keys['e'] = false;
            }

        } else if (currentMovementAnimation !== 'idle') {
            robot.playAnimation('idle');
            currentMovementAnimation = 'idle';
        }

        robot.update(delta);

        updateCamera(camera, robot.object, delta);

        hud.update(
            gameState,
            timer.remaining,
            recyclingStation.nearby
        );

        renderer.render(scene, camera);

        const displayedTime = Math.ceil(timer.remaining);

        if (displayedTime !== lastDisplayedTime) {
            lastDisplayedTime = displayedTime;
        }

        if (gameState.finished && !gameOverShown) {
            gameOverShown = true;

            hud.update(gameState, timer.remaining);

            gameOver.show(gameState);

            console.log(
                gameState.result === 'victory'
                    ? 'VICTORIA: PARQUE LIMPIO'
                    : 'DERROTA: TIEMPO AGOTADO'
            );

            console.log(`PUNTUACIÓN FINAL: ${gameState.score}`);
        }
    }

    requestAnimationFrame(animate);

    window.addEventListener('resize', () => {
        camera.aspect = container.clientWidth / container.clientHeight;
        camera.updateProjectionMatrix();

        renderer.setSize(
            container.clientWidth,
            container.clientHeight
        );
    });

    console.log('ECORUTA 3D INICIADO');
    console.log('CONTROLES: WASD / FLECHAS');
    console.log('SHIFT: CORRER');
    console.log('E: ENTREGAR RESIDUOS');
    console.log('COLISIONES: ACTIVADAS');
    console.log('RECOLECCIÓN: ACTIVADA');
    console.log('TEMPORIZADOR: 90 SEGUNDOS');
    console.log('ESTACIÓN DE RECICLAJE: ACTIVADA');
    console.log('CÁMARA: ISOMÉTRICA');
}

initializeGame().catch(error => {
    console.error('ERROR AL INICIAR ECORUTA 3D:', error);
});
