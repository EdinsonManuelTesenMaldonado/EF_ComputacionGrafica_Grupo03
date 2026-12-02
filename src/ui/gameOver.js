
export function createGameOver(container) {
    const overlay = document.createElement('div');

    overlay.id = 'game-over';
    overlay.style.display = 'none';

    overlay.innerHTML = `
        <div class="game-over-panel">
            <div id="game-over-icon">♻️</div>

            <h1 id="game-over-title">PARQUE LIMPIO</h1>

            <p id="game-over-description">
                Has completado la misión.
            </p>

            <div class="game-over-score">
                <span>PUNTUACIÓN FINAL</span>
                <strong id="game-over-points">100</strong>
                <small>PTS</small>
            </div>

            <button id="game-over-restart">
                VOLVER A JUGAR
            </button>
        </div>
    `;

    container.appendChild(overlay);

    const restartButton = overlay.querySelector('#game-over-restart');

    restartButton.addEventListener('click', () => {
        window.location.reload();
    });

    return {
        show(state) {
            const victory = state.result === 'victory';

            overlay.querySelector('#game-over-icon').textContent =
                victory ? '🏆' : '⏱️';

            overlay.querySelector('#game-over-title').textContent =
                victory ? '¡PARQUE LIMPIO!' : 'TIEMPO AGOTADO';

            overlay.querySelector('#game-over-description').textContent =
                victory
                    ? '¡Excelente trabajo! Has recogido todos los residuos.'
                    : 'No lograste completar la misión. ¡Inténtalo nuevamente!';

            overlay.querySelector('#game-over-points').textContent =
                state.score;

            overlay.style.display = 'flex';
        }
    };
}
