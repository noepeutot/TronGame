import LobbyView from "../View/LobbyView.js";
import LobbyWaitingView from "../View/LobbyWaitingView.js";
import AppController from "./AppController.js";

/**
 * Contrôleur pour la gestion des lobbies.
 * Gère l'affichage, la création et la jonction aux lobbies.
 */
export default class LobbyController {
    constructor() {
        this.view = new LobbyView();
        this.waitingView = new LobbyWaitingView();

        this.currentLobbyCode = null;
        this.isHost = false;

        this.setupEventHandlers();
    }

    /**
     * Récupère l'instance du contrôleur principal.
     * @returns {AppController} Instance singleton d'AppController
     */
    get appController() {
        return AppController.getInstance();
    }

    /**
     * Configure les gestionnaires d'événements de la vue.
     */
    setupEventHandlers() {
        // Vue liste des lobbies
        this.view.onCreateLobbyClick(() => this.handleCreateLobby());
        this.view.onBackClick(() => this.handleBack());
        this.view.onRefreshClick(() => this.requestLobbyList());
        this.view.onJoinLobbyClick((data) => this.handleJoinLobby(data.lobbyCode, data.codeEntered));

        // Vue attente lobby
        this.waitingView.onStartGameClick(() => this.handleStartGame());
        this.waitingView.onLeaveLobbyClick(() => this.handleLeaveLobby());
        this.waitingView.onMaxPlayersChange((maxPlayers) => this.handleMaxPlayersChange(maxPlayers));
        this.waitingView.onKickPlayerClick((pseudo) => this.handleKickPlayer(pseudo));
        this.waitingView.onPrivacyChange((isPrivate) => this.handlePrivacyChange(isPrivate));
    }

    /**
     * Affiche la vue des lobbies et demande la liste au serveur.
     */
    show() {
        this.view.show();
        this.requestLobbyList();
    }

    /**
     * Cache toutes les vues du lobby.
     */
    hide() {
        this.view.hide();
        this.waitingView.hide();
    }

    /**
     * Affiche la vue d'attente du lobby.
     * @param {string} lobbyCode - Code du lobby
     * @param {boolean} isHost - True si le joueur est l'hôte
     */
    showWaitingRoom(lobbyCode, isHost = false) {
        this.currentLobbyCode = lobbyCode;
        this.isHost = isHost;

        this.view.hide();
        this.waitingView.setLobbyCode(lobbyCode);
        this.waitingView.setIsHost(isHost);
        this.waitingView.show();
    }

    /**
     * Met à jour le statut d'hôte (quand l'hôte change).
     * @param {boolean} isHost - True si le joueur est maintenant l'hôte
     */
    setIsHost(isHost) {
        this.isHost = isHost;
        this.waitingView.setIsHost(isHost);
    }

    /**
     * Met à jour les données du lobby (joueurs).
     * @param {Object} lobbyData - {lobbyCode, players, host, maxPlayers, isPrivate}
     */
    updateLobbyData(lobbyData) {
        this.waitingView.updatePlayerList(lobbyData.players, lobbyData.host, lobbyData.maxPlayers);
        this.waitingView.setPrivacy(lobbyData.isPrivate || false);

        // Activer le bouton start seulement si l'hôte ET le lobby est plein
        if (this.isHost) {
            const isFull = lobbyData.players.length === lobbyData.maxPlayers;
            this.waitingView.setStartGameEnabled(isFull);
        }
    }

    /**
     * Gère le changement de privacy par l'hôte.
     * @param {boolean} isPrivate - True si privé
     */
    handlePrivacyChange(isPrivate) {
        if (this.currentLobbyCode && this.isHost) {
            this.appController.sendMessage({
                type: "UPDATE_LOBBY",
                lobbyCode: this.currentLobbyCode,
                isPrivate
            });
        }
    }

    /**
     * Demande la liste des lobbies au serveur.
     */
    requestLobbyList() {
        this.appController.sendMessage({ type: "GET_LOBBIES" });
    }

    /**
     * Met à jour la liste des lobbies affichés.
     * @param {Array} lobbies - Liste des lobbies
     */
    updateLobbyList(lobbies) {
        this.view.updateLobbyList(lobbies);
    }

    /**
     * Gère la création d'un nouveau lobby.
     */
    handleCreateLobby() {
        this.appController.sendMessage({ type: "CREATE_LOBBY" });
    }

    /**
     * Gère le changement du nombre de joueurs par l'hôte.
     * @param {number} maxPlayers - Nouveau nombre max de joueurs
     */
    handleMaxPlayersChange(maxPlayers) {
        if (this.currentLobbyCode && this.isHost) {
            this.appController.sendMessage({
                type: "UPDATE_LOBBY",
                lobbyCode: this.currentLobbyCode,
                maxPlayers
            });
        }
    }

    /**
     * Gère le kick d'un joueur par l'hôte.
     * @param {string} pseudo - Pseudo du joueur à virer
     */
    handleKickPlayer(pseudo) {
        if (this.currentLobbyCode && this.isHost) {
            this.appController.sendMessage({
                type: "KICK_PLAYER",
                lobbyCode: this.currentLobbyCode,
                pseudo
            });
        }
    }

    /**
     * Gère la demande de rejoindre un lobby.
     * @param {string} lobbyCode - Code du lobby à rejoindre
     * @param {boolean} codeEntered - True si le code a été saisi manuellement
     */
    handleJoinLobby(lobbyCode, codeEntered = false) {
        this.appController.sendMessage({ type: "JOIN_LOBBY", lobbyCode, codeEntered });
    }

    /**
     * Gère le démarrage de la partie par l'hôte.
     */
    handleStartGame() {
        if (this.currentLobbyCode && this.isHost) {
            this.appController.sendMessage({
                type: "START_LOBBY_GAME",
                lobbyCode: this.currentLobbyCode
            });
        }
    }

    /**
     * Gère la sortie du lobby.
     */
    handleLeaveLobby() {
        if (this.currentLobbyCode) {
            this.appController.sendMessage({
                type: "LEAVE_LOBBY",
                lobbyCode: this.currentLobbyCode
            });
        }
        this.currentLobbyCode = null;
        this.isHost = false;
        this.appController.showLobby();
    }

    /**
     * Retourne à l'accueil.
     */
    handleBack() {
        this.appController.showHome();
    }

    /**
     * Affiche un message d'erreur.
     * @param {string} message - Message à afficher
     */
    showError(message) {
        this.view.showMessage(message, true);
    }

    /**
     * Affiche un message de succès.
     * @param {string} message - Message à afficher
     */
    showSuccess(message) {
        this.view.showMessage(message, false);
    }
}
