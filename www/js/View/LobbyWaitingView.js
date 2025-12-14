/**
 * Vue d'attente du lobby.
 * Affiche le code du lobby, la liste des joueurs et les boutons d'action.
 */
export default class LobbyWaitingView {
    constructor() {
        this.container = document.getElementById('view-lobby-waiting');
        this.lobbyCodeSection = document.getElementById('lobbyCodeSection');
        this.lobbyCodeDisplay = document.getElementById('lobbyCodeDisplay');
        this.playerCountDisplay = document.getElementById('lobbyPlayerCount');
        this.maxPlayersDisplay = document.getElementById('lobbyMaxPlayersDisplay');
        this.playerList = document.getElementById('lobbyPlayerList');
        this.btnStartGame = document.getElementById('btnStartLobbyGame');
        this.btnLeaveLobby = document.getElementById('btnLeaveLobby');
        this.messageEl = document.getElementById('lobbyWaitingMessage');

        // Sélecteur nombre de joueurs (hôte uniquement)
        this.selectMaxPlayers = document.getElementById('lobbyMaxPlayersSelect');

        // Toggle privé (hôte uniquement)
        this.privacyToggle = document.getElementById('lobbyPrivacyToggle');
        this.privateCheckbox = document.getElementById('lobbyPrivateCheckbox');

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
     * @param {number} maxPlayers - Nombre maximum de joueurs
     */
    updatePlayerList(players, host, maxPlayers = 4) {
        this.playerList.innerHTML = '';
        this.playerCountDisplay.textContent = players.length;
        this.maxPlayersDisplay.textContent = maxPlayers;

        // Mettre à jour le sélecteur si l'hôte
        if (this.selectMaxPlayers) {
            this.selectMaxPlayers.value = maxPlayers;
            // Désactiver l'option 2 joueurs si 3+ joueurs présents
            const option2Players = this.selectMaxPlayers.querySelector('option[value="2"]');
            if (option2Players) {
                option2Players.disabled = players.length > 2;
            }
        }

        players.forEach(pseudo => {
            const playerEl = document.createElement('div');
            playerEl.className = 'lobby-player-item';

            const isPlayerHost = pseudo === host;
            playerEl.innerHTML = `
                <span class="lobby-player-name">${pseudo}</span>
                ${isPlayerHost ? '<span class="lobby-host-badge">👑 Hôte</span>' : ''}
                ${this.isHost && !isPlayerHost ? `<button class="btn-kick" data-pseudo="${pseudo}">Virer</button>` : ''}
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
        // Afficher/masquer les contrôles de l'hôte
        this.btnStartGame.classList.toggle('hidden', !isHost);
        this.selectMaxPlayers.classList.toggle('hidden', !isHost);
        this.privacyToggle.classList.toggle('hidden', !isHost);
    }

    /**
     * Met à jour l'affichage de la privacy du lobby.
     * @param {boolean} isPrivate - True si privé
     */
    setPrivacy(isPrivate) {
        this.privateCheckbox.checked = isPrivate;
        // Afficher le code si privé
        this.lobbyCodeSection.classList.toggle('hidden', !isPrivate);
    }

    /**
     * Définit le gestionnaire pour le changement de privacy.
     * @param {Function} callback - Fonction recevant le nouveau état (isPrivate)
     */
    onPrivacyChange(callback) {
        this.privateCheckbox.addEventListener('change', () => {
            callback(this.privateCheckbox.checked);
        });
    }

    /**
     * Récupère le nombre de joueurs sélectionné.
     * @returns {number} Nombre de joueurs (2 ou 4)
     */
    getSelectedMaxPlayers() {
        return parseInt(this.selectMaxPlayers.value, 10);
    }

    /**
     * Définit le gestionnaire pour le changement de maxPlayers.
     * @param {Function} callback - Fonction recevant le nouveau maxPlayers
     */
    onMaxPlayersChange(callback) {
        this.selectMaxPlayers.addEventListener('change', () => {
            callback(this.getSelectedMaxPlayers());
        });
    }

    /**
     * Définit le gestionnaire pour le clic sur "Virer" un joueur.
     * @param {Function} callback - Fonction recevant le pseudo du joueur à virer
     */
    onKickPlayerClick(callback) {
        this.playerList.addEventListener('click', (e) => {
            if (e.target.classList.contains('btn-kick')) {
                const pseudo = e.target.dataset.pseudo;
                if (pseudo) callback(pseudo);
            }
        });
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
