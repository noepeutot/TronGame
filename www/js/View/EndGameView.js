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

        // Éléments de rematch
        this.rematchTimer = document.getElementById("rematch-timer");
        this.rematchPlayers = document.getElementById("rematch-players");
        this.rematchInfo = document.getElementById("rematch-info");

        this.timerInterval = null;
        this.playersData = []; // Stockage des joueurs pour mise à jour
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
        this.soloScore.textContent = "Score final : " + data.ranking[0].score + " pts";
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

        // Afficher le gagnant avec sa couleur
        const winner = data.ranking.find(p => p.winner);
        if (winner) {
            this.winnerName.textContent = winner.pseudo;
            this.winnerName.style.color = winner.color;
        } else {
            this.winnerName.textContent = "Aucun";
            this.winnerName.style.color = "";
        }

        // Afficher le classement avec les couleurs
        this.rankingBody.innerHTML = "";
        data.ranking.forEach(p => {
            const tr = document.createElement("tr");
            tr.innerHTML =
                '<td data-label="Rang">' + p.rank + '</td>' +
                '<td data-label="Pseudo" style="color: ' + p.color + '; font-weight: bold;">' + p.pseudo + '</td>' +
                '<td data-label="Score">' + p.score + '</td>' +
                '<td data-label="Kill(s)">' + p.kills + '</td>';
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

    /**
     * Démarre et affiche le timer de rematch.
     * @param {number} endTime - Timestamp de fin du rematch
     */
    showRematchTimer(endTime) {
        this.rematchTimer.classList.remove("hidden");

        // Arrêter l'ancien timer s'il existe
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
        }

        // Mettre à jour le timer toutes les 100ms
        this.timerInterval = setInterval(() => {
            const remaining = Math.max(0, endTime - Date.now());
            const seconds = Math.ceil(remaining / 1000);

            if (remaining > 0) {
                this.rematchTimer.textContent = "⏱ " + seconds + "s";
            } else {
                // Temps écoulé : cacher timer et boxes
                clearInterval(this.timerInterval);
                this.timerInterval = null;
                this.hideRematchStatus();
            }
        }, 100);
    }

    /**
     * Affiche le message d'attente du rematch.
     */
    showRematchWaiting() {
        this.rematchInfo.classList.remove("hidden");
        this.rematchInfo.textContent = "En attente...";
    }

    /**
     * Met à jour les boxes des joueurs.
     * @param {number} ready - Nombre de joueurs prêts
     * @param {number} total - Nombre total de joueurs
     * @param {Array} players - Liste des joueurs [{pseudo, ready, left}]
     */
    updateRematchStatus(ready, total, players) {
        this.rematchPlayers.classList.remove("hidden");
        this.playersData = players;

        // Générer les boxes : vide si en attente, ✓ si accepté, ✗ si quitté
        this.rematchPlayers.innerHTML = players.map(p => {
            let icon = ""; // Pas encore répondu = vide
            let statusClass = "waiting";

            if (p.ready) {
                icon = "✓";
                statusClass = "ready";
            } else if (p.left) {
                icon = "✗";
                statusClass = "left";
            }

            return '<div class="rematch-box ' + statusClass + '" title="' + p.pseudo + '">' +
                '<span class="rematch-icon">' + icon + '</span>' +
                '<span class="rematch-pseudo">' + p.pseudo + '</span>' +
                '</div>';
        }).join('');
    }

    /**
     * Affiche le message de rematch annulé.
     */
    showRematchCancelled() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
        this.rematchTimer.classList.add("hidden");
        this.rematchInfo.classList.remove("hidden");
        this.rematchInfo.textContent = "Rematch incomplet. Placement en file d'attente...";
    }

    /**
     * Affiche une erreur de rematch.
     * @param {string} message - Message d'erreur
     */
    showRematchError(message) {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
        this.rematchTimer.classList.add("hidden");
        this.rematchInfo.classList.remove("hidden");
        this.rematchInfo.textContent = message;
        this.rematchInfo.classList.add("error");
    }

    /**
     * Cache tous les éléments de rematch.
     */
    hideRematchStatus() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
        this.rematchTimer.classList.add("hidden");
        this.rematchTimer.textContent = "";
        this.rematchPlayers.classList.add("hidden");
        this.rematchPlayers.innerHTML = "";
        this.rematchInfo.classList.add("hidden");
        this.rematchInfo.textContent = "";
        this.rematchInfo.classList.remove("error");
    }
}
