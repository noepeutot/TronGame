/**
 * Classe représentant la vue de la salle d'attente.
 */
export default class LobbyView {
    constructor() {
        this.container = document.getElementById('view-lobby');
        this.lobbyInfo = document.getElementById('lobby-info');
        this.playersList = document.getElementById('players-list');
        this.lobbyStatus = document.getElementById('lobby-status');
    }

    /**
     * Affiche la vue du salon d'attente.
     */
    show() {
        this.container.classList.remove('hidden');
        this.container.classList.add('active');
    }

    /**
     * Cache la vue du salon d'attente.
     */
    hide() {
        this.container.classList.add('hidden');
        this.container.classList.remove('active');
    }

    /**
     * Met à jour le nombre de joueurs connectés dans le salon.
     * @param {number} current Nombre actuel de joueurs connectés
     * @param {number} max Nombre maximum de joueurs autorisés
     */
    updatePlayerCount(current, max) {
        this.lobbyInfo.textContent = `Joueurs connectés : ${current} / ${max}`;
    }

    /**
     * Met à jour la liste des joueurs dans le salon.
     * @param {Array} players Liste des joueurs
     */
    updatePlayersList(players) {
        this.playersList.innerHTML = '';
        players.forEach(player => {
            const li = document.createElement('li');
            li.textContent = player.pseudo || player.name;
            this.playersList.appendChild(li);
        });
    }

    /**
     * Met à jour le statut du salon d'attente.
     * @param {string} message Message de statut
     */
    updateStatus(message) {
        this.lobbyStatus.textContent = message;
    }
}
