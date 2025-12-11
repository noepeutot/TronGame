/**
 * Vue d'attente du lobby.
 * Affiche le code du lobby, la liste des joueurs et les boutons d'action.
 */
export default class LobbyWaitingView {
    constructor() {
        this.container = document.getElementById('view-lobby-waiting');
        this.lobbyCodeDisplay = document.getElementById('lobbyCodeDisplay');
        this.playerCountDisplay = document.getElementById('lobbyPlayerCount');
        this.playerList = document.getElementById('lobbyPlayerList');
        this.btnStartGame = document.getElementById('btnStartLobbyGame');
        this.btnLeaveLobby = document.getElementById('btnLeaveLobby');
        this.messageEl = document.getElementById('lobbyWaitingMessage');

        this.isHost = false;
    }

    /**
     * Affiche la vue d'attente du lobby.
     */
    show() {
        this.container.classList.remove('hidden');
        this.container.classList.add('active');
    }

    /**
     * Cache la vue d'attente du lobby.
     */
    hide() {
        this.container.classList.add('hidden');
        this.container.classList.remove('active');
    }

    /**
     * Définit le code du lobby affiché.
     * @param {string} code - Code du lobby
     */
    setLobbyCode(code) {
        this.lobbyCodeDisplay.textContent = code;
    }

    /**
     * Met à jour la liste des joueurs.
     * @param {Array} players - Liste des pseudos des joueurs
     * @param {string} host - Pseudo de l'hôte
     */
    updatePlayerList(players, host) {
        this.playerList.innerHTML = '';
        this.playerCountDisplay.textContent = players.length;

        players.forEach(pseudo => {
            const playerEl = document.createElement('div');
            playerEl.className = 'lobby-player-item';

            const isPlayerHost = pseudo === host;
            playerEl.innerHTML = `
                <span class="lobby-player-name">${pseudo}</span>
                ${isPlayerHost ? '<span class="lobby-host-badge">👑 Hôte</span>' : ''}
            `;

            this.playerList.appendChild(playerEl);
        });
    }

    /**
     * Définit si le joueur courant est l'hôte.
     * @param {boolean} isHost - True si hôte
     */
    setIsHost(isHost) {
        this.isHost = isHost;
        this.btnStartGame.style.display = isHost ? 'block' : 'none';
    }

    /**
     * Active ou désactive le bouton de lancement.
     * @param {boolean} enabled - True pour activer
     */
    setStartGameEnabled(enabled) {
        this.btnStartGame.disabled = !enabled;
    }

    /**
     * Affiche un message.
     * @param {string} message - Message à afficher
     * @param {boolean} isError - True si erreur
     */
    showMessage(message, isError = true) {
        this.messageEl.textContent = message;
        this.messageEl.classList.toggle('success', !isError);
    }

    /**
     * Efface le message.
     */
    clearMessage() {
        this.messageEl.textContent = '';
    }

    /**
     * Définit le gestionnaire pour le clic sur "Lancer la partie".
     * @param {Function} callback - Fonction à appeler
     */
    onStartGameClick(callback) {
        this.btnStartGame.addEventListener('click', callback);
    }

    /**
     * Définit le gestionnaire pour le clic sur "Quitter le lobby".
     * @param {Function} callback - Fonction à appeler
     */
    onLeaveLobbyClick(callback) {
        this.btnLeaveLobby.addEventListener('click', callback);
    }
}
