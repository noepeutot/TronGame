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
        
        // Éléments de rematch
        this.rematchStatus = document.getElementById("rematch-status");
        this.rematchTimer = document.getElementById("rematch-timer");
        this.rematchInfo = document.getElementById("rematch-info");
        this.rematchPlayersList = document.getElementById("rematch-players-list");
        
        this.timerInterval = null;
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
                <td data-label="Rang">${p.rank}</td>
                <td data-label="Pseudo">${p.pseudo}</td>
                <td data-label="Score">${p.score}</td>
                <td data-label="Kill(s)">${p.kills}</td>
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

    /**
     * Affiche le statut du rematch avec timer.
     * @param {number} endTime - Timestamp de fin du rematch
     */
    showRematchTimer(endTime) {
        this.rematchStatus.classList.remove("hidden");
        
        // Arrêter l'ancien timer s'il existe
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
        }

        // Mettre à jour le timer toutes les 100ms
        this.timerInterval = setInterval(() => {
            const remaining = Math.max(0, endTime - Date.now());
            const seconds = (remaining / 1000).toFixed(1);
            
            if (remaining > 0) {
                this.rematchTimer.textContent = `Temps restant pour le rematch : ${seconds}s`;
            } else {
                this.rematchTimer.textContent = "Analyse des réponses...";
                clearInterval(this.timerInterval);
                this.timerInterval = null;
            }
        }, 100);
    }

    /**
     * Affiche le message d'attente du rematch.
     */
    showRematchWaiting() {
        this.rematchStatus.classList.remove("hidden");
        this.rematchInfo.textContent = "En attente des autres joueurs...";
        this.rematchPlayersList.innerHTML = "";
    }

    /**
     * Met à jour le statut du rematch.
     * @param {number} ready - Nombre de joueurs prêts
     * @param {number} total - Nombre total de joueurs
     * @param {Array} players - Liste des joueurs avec leur statut
     */
    updateRematchStatus(ready, total, players) {
        this.rematchStatus.classList.remove("hidden");
        this.rematchInfo.textContent = `Joueurs prêts : ${ready}/${total}`;
        
        // Afficher la liste des joueurs
        this.rematchPlayersList.innerHTML = players.map(p => 
            `<div class="rematch-player ${p.ready ? 'ready' : 'waiting'}">
                ${p.pseudo} ${p.ready ? '✓' : '...'}
            </div>`
        ).join('');
    }

    /**
     * Affiche le message de rematch annulé.
     */
    showRematchCancelled() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
        this.rematchStatus.classList.remove("hidden");
        this.rematchTimer.textContent = "";
        this.rematchInfo.textContent = "Rematch incomplet. Vous allez être placé en file d'attente...";
        this.rematchPlayersList.innerHTML = "";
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
        this.rematchStatus.classList.remove("hidden");
        this.rematchTimer.textContent = "";
        this.rematchInfo.textContent = `Erreur : ${message}`;
        this.rematchInfo.style.color = "red";
        this.rematchPlayersList.innerHTML = "";
    }

    /**
     * Cache le statut du rematch.
     */
    hideRematchStatus() {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
        this.rematchStatus.classList.add("hidden");
        this.rematchTimer.textContent = "";
        this.rematchInfo.textContent = "";
        this.rematchInfo.style.color = "";
        this.rematchPlayersList.innerHTML = "";
    }
}
