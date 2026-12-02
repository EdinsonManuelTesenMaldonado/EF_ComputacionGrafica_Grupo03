
export function createHUD(container) {
    const hud = document.createElement('div');

    hud.id = 'game-hud';

    hud.innerHTML = `
        <div class="hud-header">
            <div class="hud-title">♻ ECORUTA 3D</div>
            <div class="hud-subtitle">RESCATE DEL PARQUE</div>
        </div>

        <div class="hud-timer">
            <span class="hud-label">TIEMPO RESTANTE</span>
            <span id="hud-timer">01:30</span>
        </div>

        <div class="hud-score">
            <span class="hud-label">PUNTUACIÓN</span>
            <span id="hud-points">0</span>
            <span class="hud-target">/ 100 PTS</span>
        </div>

        <div class="hud-progress-container">
            <div id="hud-progress"></div>
        </div>

        <div class="hud-details">
            <span>RESIDUOS RECOGIDOS</span>
            <span id="hud-collected">0 / 10</span>
        </div>

        <div id="hud-message">
            ¡Recoge los residuos del parque!
        </div>
    `;

    container.appendChild(hud);

    return {
        update(state, remainingTime = 90) {
            hud.querySelector('#hud-points').textContent = state.score;

            hud.querySelector('#hud-collected').textContent =
                `${state.collected} / ${state.totalCollectibles}`;

            hud.querySelector('#hud-progress').style.width =
                `${state.progress}%`;

            const seconds = Math.ceil(remainingTime);
            const minutes = Math.floor(seconds / 60);
            const remainingSeconds = seconds % 60;

            const timerElement = hud.querySelector('#hud-timer');

            timerElement.textContent =
                `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`;

            timerElement.classList.toggle(
                'hud-timer-warning',
                seconds <= 20
            );

            hud.querySelector('#hud-message').textContent =
                state.finished
                    ? state.result === 'victory'
                        ? '¡MISIÓN COMPLETADA!'
                        : '¡SE ACABÓ EL TIEMPO!'
                    : `¡Te quedan ${state.remaining} residuos!`;
        }
    };
}
