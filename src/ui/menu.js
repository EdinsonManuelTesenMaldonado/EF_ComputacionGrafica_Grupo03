
export function createMenu(container, onStart) {
    const menu = document.createElement('div');

    menu.id = 'start-menu';

    menu.innerHTML = `
        <div class="start-menu-panel">
            <div class="start-menu-main">
                <div class="start-menu-brand">
                    <span class="start-menu-brand-icon">♻</span>
                    ECORUTA 3D
                </div>

                <div class="start-menu-eyebrow">
                    MISIÓN DE RECUPERACIÓN AMBIENTAL
                </div>

                <h1>
                    RESCATE<br>
                    <span>DEL PARQUE</span>
                </h1>

                <p class="start-menu-description">
                    El parque necesita tu ayuda. Recorre sus senderos,
                    recoge los residuos y devuelve el espacio a la naturaleza.
                </p>

                <div class="start-menu-objective">
                    <div class="objective-icon">🎯</div>
                    <div>
                        <strong>OBJETIVO PRINCIPAL</strong>
                        <span>Recoge los 10 residuos y completa la misión.</span>
                    </div>
                </div>

                <button id="start-game-button" type="button">
                    INICIAR MISIÓN
                    <span>▶</span>
                </button>

                <div class="start-menu-footer">
                    UNA PEQUEÑA ACCIÓN PUEDE CAMBIAR TODO EL PARQUE
                </div>
            </div>

            <div class="start-menu-side">
                <div class="start-menu-stats">
                    <div class="start-stat">
                        <span class="start-stat-icon">⏱</span>
                        <strong>90</strong>
                        <small>SEGUNDOS</small>
                    </div>

                    <div class="start-stat">
                        <span class="start-stat-icon">♻</span>
                        <strong>10</strong>
                        <small>RESIDUOS</small>
                    </div>

                    <div class="start-stat">
                        <span class="start-stat-icon">★</span>
                        <strong>100</strong>
                        <small>PUNTOS</small>
                    </div>
                </div>

                <div class="start-menu-controls">
                    <div class="controls-title">
                        <span>⌨</span>
                        CONTROLES
                    </div>

                    <div class="keyboard-layout">
                        <span class="key key-empty"></span>
                        <span class="key">W</span>
                        <span class="key key-empty"></span>

                        <span class="key">A</span>
                        <span class="key">S</span>
                        <span class="key">D</span>
                    </div>

                    <p class="control-description">
                        Mover al robot
                    </p>

                    <div class="control-row">
                        <span class="key key-wide">↑ ↓ ← →</span>
                        <span>Movimiento alternativo</span>
                    </div>

                    <div class="control-row">
                        <span class="key key-wide">SHIFT</span>
                        <span>Correr más rápido</span>
                    </div>
                </div>

                <div class="start-menu-tip">
                    <span>💡</span>
                    <p>
                        Explora el parque y evita los obstáculos.
                        Cada residuo recogido vale 10 puntos.
                    </p>
                </div>
            </div>
        </div>

        <div class="start-menu-bottom">
            <span>ECORUTA 3D</span>
            <span>PROYECTO DE COMPUTACIÓN GRÁFICA Y VISUAL</span>
            <span>WEBGL · THREE.JS</span>
        </div>
    `;

    container.appendChild(menu);

    const button = menu.querySelector('#start-game-button');

    let started = false;

    button.addEventListener('click', () => {
        if (started) return;

        started = true;
        button.disabled = true;

        menu.classList.add('start-menu-exit');
        menu.remove();

        onStart();
    });

    return {
        remove() {
            menu.remove();
        }
    };
}
