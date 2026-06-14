/**
 * Vue des lobbies.
 * Affiche la liste des lobbies disponibles et permet d'en créer/rejoindre.
 */
export default class LobbyView {
    constructor() {
        this.container = document.getElementById('view-lobby');
        this.lobbyList = document.getElementById('lobbyList');
        this.noLobbiesMessage = document.getElementById('noLobbiesMessage');
        this.btnCreateLobby = document.getElementById('btnCreateLobby');
        this.btnRefresh = document.getElementById('btnRefreshLobbies');
        this.btnBack = document.getElementById('btnBackFromLobby');
        this.messageEl = document.getElementById('lobbyMessage');
    }

    /**
     * Affiche la vue des lobbies.
     */
    show() {
        this.container.classList.remove('hidden');
        this.container.classList.add('active');
    }

    /**
     * Cache la vue des lobbies.
     */
    hide() {
        this.container.classList.add('hidden');
        this.container.classList.remove('active');
    }

    /**
     * Met à jour la liste des lobbies affichés.
     * @param {Array} lobbies - Liste des lobbies [{lobbyCode, playerCount, maxPlayers, host}]
     */
    updateLobbyList(lobbies) {
        // Vider la liste actuelle (sauf le message "aucun lobby")
        const items = this.lobbyList.querySelectorAll('.lobby-item');
        items.forEach(item => item.remove());

        // Afficher/masquer le message "aucun lobby"
        this.noLobbiesMessage.classList.toggle('hidden', lobbies.length > 0);

        lobbies.forEach(lobby => {
            const lobbyItem = this.createLobbyItem(lobby);
            this.lobbyList.appendChild(lobbyItem);
        });
    }

    /**
     * Crée un élément HTML pour un lobby.
     * @param {Object} lobby - Données du lobby
     * @returns {HTMLElement} Élément du lobby
     */
    createLobbyItem(lobby) {
        const item = document.createElement('div');
        item.className = 'lobby-item';
        item.dataset.lobbyCode = lobby.lobbyCode;

        // Afficher le statut du lobby (icône selon privé/public)
        const statusIcon = lobby.isPrivate ? '🔒 Privé' : '🌐 Public';

        item.innerHTML =
            '<div class="lobby-info">' +
            '<span class="lobby-code">' + statusIcon + '</span>' +
            '<span class="lobby-host">Hôte: ' + lobby.host + '</span>' +
            '</div>' +
            '<div class="lobby-players">' +
            '<span class="lobby-player-count">' + lobby.playerCount + '/' + lobby.maxPlayers + '</span>' +
            '</div>' +
            '<button class="btn-join-lobby btn-secondary">Rejoindre</button>';

        return item;
    }

    /**
     * Affiche un message (erreur ou succès).
     * @param {string} message - Message à afficher
     * @param {boolean} isError - True si c'est une erreur
     */
    showMessage(message, isError = true) {
        this.messageEl.textContent = message;
        this.messageEl.classList.toggle('success', !isError);
    }

    /**
     * Efface le message affiché.
     */
    clearMessage() {
        this.messageEl.textContent = '';
    }

    /**
     * Définit le gestionnaire pour le clic sur "Créer un lobby".
     * @param {Function} callback - Fonction à appeler
     */
    onCreateLobbyClick(callback) {
        this.btnCreateLobby.addEventListener('click', callback);
    }

    /**
     * Définit le gestionnaire pour le clic sur "Retour".
     * @param {Function} callback - Fonction à appeler
     */
    onBackClick(callback) {
        this.btnBack.addEventListener('click', callback);
    }

    /**
     * Définit le gestionnaire pour le clic sur "Actualiser".
     * @param {Function} callback - Fonction à appeler
     */
    onRefreshClick(callback) {
        this.btnRefresh.addEventListener('click', callback);
    }

    /**
     * Définit le gestionnaire pour le clic sur "Rejoindre" un lobby.
     * Le serveur vérifie si le lobby est privé et demande le code si nécessaire.
     * @param {Function} callback - Fonction recevant {lobbyCode, codeEntered}
     */
    onJoinLobbyClick(callback) {
        this.lobbyList.addEventListener('click', (e) => {
            if (e.target.classList.contains('btn-join-lobby')) {
                const lobbyItem = e.target.closest('.lobby-item');
                if (lobbyItem) {
                    callback({ lobbyCode: lobbyItem.dataset.lobbyCode, codeEntered: false });
                }
            }
        });
    }
}
