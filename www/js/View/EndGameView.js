/**
 * Vue de l'écran de fin de partie.
 * Gère l'affichage du résultat (solo ou multijoueur).
 */
export default class EndGameView {
    constructor() {
        this.container = document.getElementById("view-end-game");
        this.winnerTitle = document.getElementById("winner-title");
        this.winnerName = document.getElementById("winner-name");
        this.rankingWrapper = document.getElementById("end-ranking-wrapper");
        this.rankingBody = document.getElementById("end-ranking-body");
        this.soloScore = document.getElementById("solo-score");
        this.btnReplay = document.getElementById("btn-replay");
        this.btnMenu = document.getElementById("btn-menu");
    }

    /**
     * Affiche la vue de fin de partie.
     */
    show(data, mode) {
        this.container.classList.remove("hidden");
        this.container.classList.add("active");

        if (mode === "SOLO") {
            this.showSoloResult(data);
        } else {
            this.showMultiplayerResult(data);
        }
    }

    /**
     * Cache la vue de fin de partie.
     */
    hide() {
        this.container.classList.add("hidden");
        this.container.classList.remove("active");
    }

    /**
     * Affiche le résultat pour le mode Solo.
     * @param {Object} data - Données de fin de partie
     */
    showSoloResult(data) {
        this.winnerTitle.classList.add("hidden");
        this.rankingWrapper.classList.add("hidden");
        this.soloScore.textContent = `Score final : ${data.ranking[0].score} pts`;
        this.soloScore.classList.remove("hidden");
    }

    /**
     * Affiche le résultat pour le mode Multijoueur.
     * @param {Object} data - Données de fin de partie
     */
    showMultiplayerResult(data) {
        this.soloScore.classList.add("hidden");
        this.winnerTitle.classList.remove("hidden");
        this.rankingWrapper.classList.remove("hidden");

        // Afficher le gagnant
        const winner = data.ranking.find(p => p.winner);
        this.winnerName.textContent = winner ? winner.pseudo : "Aucun";

        // Afficher le classement
        this.rankingBody.innerHTML = "";
        data.ranking.forEach(p => {
            const tr = document.createElement("tr");
            tr.innerHTML = `
                <td>${p.rank}</td>
                <td>${p.pseudo}</td>
                <td>${p.score}</td>
                <td>${p.kills}</td>
            `;
            this.rankingBody.appendChild(tr);
        });
    }

    /**
     * Définit le gestionnaire d'événement pour le clic sur "Rejouer".
     * @param {Function} callback - Fonction à appeler lors du clic
     */
    onReplayClick(callback) {
        this.btnReplay.addEventListener("click", callback);
    }

    /**
     * Définit le gestionnaire d'événement pour le clic sur "Retour au menu".
     * @param {Function} callback - Fonction à appeler lors du clic
     */
    onMenuClick(callback) {
        this.btnMenu.addEventListener("click", callback);
    }
}
