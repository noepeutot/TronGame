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
        this.view.onJoinLobbyClick((lobbyCode) => this.handleJoinLobby(lobbyCode));

        // Vue attente lobby
        this.waitingView.onStartGameClick(() => this.handleStartGame());
        this.waitingView.onLeaveLobbyClick(() => this.handleLeaveLobby());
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
     * Met à jour les données du lobby (joueurs).
     * @param {Object} lobbyData - {lobbyCode, players, host}
     */
    updateLobbyData(lobbyData) {
        this.waitingView.updatePlayerList(lobbyData.players, lobbyData.host);

        // Activer le bouton start si l'hôte et au moins 2 joueurs
        if (this.isHost) {
            this.waitingView.setStartGameEnabled(lobbyData.players.length >= 2);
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
     * Gère la demande de rejoindre un lobby.
     * @param {string} lobbyCode - Code du lobby à rejoindre
     */
    handleJoinLobby(lobbyCode) {
        this.appController.sendMessage({ type: "JOIN_LOBBY", lobbyCode });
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
