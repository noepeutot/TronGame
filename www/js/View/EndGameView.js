/**
 * Vue de l'écran de fin de partie.
 */
export default class EndGameView {
    constructor() {
        this.container = document.getElementById("end-screen");
        this.winnerTitle = document.getElementById("winner-title");
        this.winnerName = document.getElementById("winner-name");
        this.tableWrapper = document.getElementById("end-ranking-wrapper");
        this.tbody = document.getElementById("end-ranking-body");
        this.soloScore = document.getElementById("solo-score");
        this.buttonReplay = document.getElementById("btn-replay");
        this.buttonMenu = document.getElementById("btn-menu");
    }

    /**
     * Affiche l'écran de fin selon le mode.
     * @param {Object} data - Données {ranking, duration}
     * @param {string} mode - Mode de jeu (SOLO, TWO_PLAYERS, FOUR_PLAYERS)
     */
    show(data, mode) {
        this.container.classList.remove("hidden");
        this.container.classList.add("active");

        if (mode === "SOLO") {
            this.winnerTitle.classList.add("hidden");
            this.tableWrapper.classList.add("hidden");
            this.soloScore.textContent = `Score final : ${data.ranking[0].score} pts`;
            this.soloScore.classList.remove("hidden");
            return;
        }

        // Multijoueur
        this.soloScore.classList.add("hidden");
        this.winnerTitle.classList.remove("hidden");
        this.tableWrapper.classList.remove("hidden");

        const winner = data.ranking.find(p => p.winner);
        this.winnerName.textContent = winner ? winner.pseudo : "Aucun";

        this.tbody.innerHTML = "";
        data.ranking.forEach(p => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td>${p.rank}</td>
                <td>${p.pseudo}</td>
                <td>${p.score}</td>
                <td>${p.kills}</td>
            `;
            this.tbody.appendChild(tr);
        });
    }

    /**
     * Cache l'écran de fin.
     */
    hide() {
        this.container.classList.add("hidden");
        this.container.classList.remove("active");
    }

    /**
     * Lie les boutons aux callbacks.
     * @param {Function} onReplay - Callback "Rejouer"
     * @param {Function} onMenu - Callback "Retour menu"
     */
    bindButtons(onReplay, onMenu) {
        this.buttonReplay.addEventListener("click", onReplay);
        this.buttonMenu.addEventListener("click", onMenu);
    }
}
