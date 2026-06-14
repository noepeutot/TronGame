import HomeView from "../View/HomeView.js";
import GameView from "../View/GameView.js";
import LeaderboardView from "../View/LeaderboardView.js";
import LoginView from "../View/LoginView.js";
import RegisterView from "../View/RegisterView.js";
import StartView from "../View/StartView.js";

import GameController from "./GameController.js";
import LoginController from "./LoginController.js";
import RegisterController from "./RegisterController.js";
import StartController from "./StartController.js";
import LeaderboardController from "./LeaderboardController.js";
import QueueController from "./QueueController.js";
import LobbyController from "./LobbyController.js";
import EndGameController from "./EndGameController.js";

/**
 * Contrôleur principal de l'application Tron.
 * Orchestration de toutes les vues et gestion de la WebSocket.
 * Implémenté en singleton pour un accès global.
 */
export default class AppController {
    /**
     * Récupère l'instance unique d'AppController.
     * @returns {AppController} Instance singleton
     */
    static getInstance() {
        if (!AppController.instance) {
            AppController.instance = new AppController();
        }
        return AppController.instance;
    }

    constructor() {
        // Instanciation de toutes les vues
        this.homeView = new HomeView();
        this.gameView = new GameView();
        this.leaderboardView = new LeaderboardView();
        this.loginView = new LoginView();
        this.registerView = new RegisterView();
        this.startView = new StartView();
        // Instanciation des contrôleurs de vues
        this.loginController = new LoginController();
        this.registerController = new RegisterController();
        this.startController = new StartController();
        this.leaderboardController = new LeaderboardController();
        this.queueController = new QueueController();
        this.lobbyController = new LobbyController();
        this.endGameController = new EndGameController();

        this.gameMode = null;           // Mode de jeu sélectionné
        this.currentGameId = null;      // ID de la partie en cours/terminée

        this.gameController = null;  // Créé quand une partie démarre
        this.ws = null;              // Connexion WebSocket
        this.playerName = null;      // Pseudo du joueur connecté
        this.pendingGameMode = null; // Mode en attente de confirmation

        this.init();
    }

    /**
     * Initialise l'application : events handlers et WebSocket.
     */
    init() {
        // Configurer les handlers des boutons de la page d'accueil
        this.homeView.onFindGameClick(() => this.showStart());
        this.homeView.onFindLobbyClick(() => this.showLobby());
        this.homeView.onLeaderboardClick(() => this.handleLeaderboardClick());
        this.leaderboardView.onBackClick(() => this.showHome());

        // Connexion au serveur
        this.setupWebSocket();

        // Afficher l'écran de login au démarrage
        this.showLogin();
    }

    /**
     * Configure la connexion WebSocket au serveur.
     */
    setupWebSocket() {

        // ======================================
        // Modifier selon l'IP locale de votre PC pour tester
        // Exemple : this.ws = new WebSocket("ws://192.168.1.186:8080");
        this.ws = new WebSocket("ws://10.100.69.55:8080");
        // ======================================

        this.ws.onopen = () => console.log("[WS] Connecté au serveur");
        this.ws.onmessage = (e) => {
            try {
                this.handleServerMessage(JSON.parse(e.data));
            } catch {
                console.log("[WS] message non JSON:", e.data);
            }
        };
        this.ws.onclose = () => sessionStorage.removeItem("playerName");
    }

    /**
     * Route les messages du serveur vers les handlers appropriés.
     * @param {Object} msg - Message du serveur {type, data}
     */
    handleServerMessage(msg) {
        switch (msg.type) {
            // Réponses d'authentification
            case "LOGIN_SUCCESS":
                this.playerName = sessionStorage.getItem("playerName");
                this.loginController.view.clearInputs();
                this.showHome();  // Aller à l'accueil
                break;
            case "LOGIN_ERROR":
                this.loginController.view.showMessage(msg.data.message);
                break;
            case "REGISTER_SUCCESS":
                this.registerController.view.clearInputs();
                this.showLogin();  // Retour au login
                break;
            case "REGISTER_ERROR":
                this.registerController.view.showMessage(msg.data.message);
                break;

            // File d'attente et partie
            case "JOIN_QUEUE_SUCCESS":
                if (this.pendingGameMode !== "SOLO") {
                    this.showQueue();  // Afficher la queue
                }
                this.pendingGameMode = null;
                break;
            case "JOIN_QUEUE_ERROR":
                console.error("[Queue] Erreur:", msg.data.message);
                alert(msg.data.message);  // Afficher l'erreur à l'utilisateur
                this.showHome();

                break;

            case "GAME_STARTING":
                this.showGameCountdown(msg.data);  // Lancer la partie
                break;

            // Leaderboard
            case "LEADERBOARD_SUCCESS":
                // Passer le gameMode reçu au contrôleur
                this.leaderboardController.updateLeaderboard(msg.data.players, msg.data.gameMode);
                break;

            // Historique des parties
            case "PLAYER_HISTORY":
                this.leaderboardController.updateHistory(msg.data);
                break;
            case "PLAYER_HISTORY_ERROR":
                console.error("Erreur historique:", msg.data.message);
                this.leaderboardController.updateHistory([]);
                break;

            // Lobby
            case "LOBBIES_LIST":
                this.lobbyController.updateLobbyList(msg.data.lobbies);
                break;
            case "CREATE_LOBBY_SUCCESS":
                console.log("[Lobby] Créé avec le code:", msg.data.lobbyCode);
                this.hideAllViews();
                this.lobbyController.showWaitingRoom(msg.data.lobbyCode, true);  // true = hôte
                break;
            case "CREATE_LOBBY_ERROR":
                this.lobbyController.showError(msg.data.message);
                break;
            case "JOIN_LOBBY_SUCCESS":
                console.log("[Lobby] Rejoint le lobby:", msg.data.lobbyCode);
                this.hideAllViews();
                this.lobbyController.showWaitingRoom(msg.data.lobbyCode, false);  // false = pas hôte
                break;
            case "JOIN_LOBBY_ERROR":
                this.lobbyController.showError(msg.data.message);
                break;
            case "LOBBY_UPDATE":
                // Mise à jour des joueurs dans le lobby
                this.lobbyController.updateLobbyData(msg.data);
                break;
            case "LOBBY_CLOSED":
                // Le lobby a été fermé (hôte parti)
                alert(msg.data.message || "Le lobby a été fermé.");
                this.showLobby();
                break;
            case "KICKED_FROM_LOBBY":
                // Le joueur a été viré du lobby
                alert(msg.data.message || "Vous avez été viré du lobby.");
                this.showLobby();
                break;
            case "LOBBY_REQUIRES_CODE":
                // Le lobby est devenu privé, demander le code
                const code = prompt(msg.data.message || "Ce lobby est privé. Entrez le code :");
                if (code && code.trim()) {
                    this.sendMessage({
                        type: "JOIN_LOBBY",
                        lobbyCode: code.trim().toUpperCase(),
                        codeEntered: true
                    });
                }
                break;
            case "HOST_CHANGED":
                // L'hôte a changé
                console.log("[Lobby] Nouvel hôte:", msg.data.newHost);
                this.lobbyController.setIsHost(msg.data.isHost);
                break;

            // Système de rematch
            case "REMATCH_TIMER":
                this.endGameController.startRematchTimer(msg.data);
                break;
            case "REMATCH_STATUS":
                this.endGameController.updateRematchStatus(msg.data);
                break;
            case "REMATCH_INCOMPLETE":
                this.endGameController.handleRematchCancelled();
                break;
            case "REMATCH_ERROR":
                this.endGameController.showRematchError(msg.data.message);
                break;

            // Messages de jeu
            case "TICK":
                this.gameController.handleTick(msg);
                break;
            case "GAME_END":
                this.gameController.handleGameEnd(msg);
                break;
        }
    }

    /**
     * Navigation utilitaire : cache toutes les vues puis affiche celle demandée.
     * @param {string} viewName - Nom de la vue (home, game, lobby, etc.)
     */
    navigate(viewName) {
        this.hideAllViews();
        this[viewName + "View"]?.show();
    }

    /**
     * Cache toutes les vues de l'application.
     */
    hideAllViews() {
        [this.homeView, this.queueController.view, this.gameView, this.leaderboardView,
        this.loginView, this.registerView, this.startView, this.lobbyController.view,
        this.lobbyController.waitingView, this.endGameController.view].forEach(v => v.hide());
    }

    // --- Méthodes de navigation vers les différentes vues ---

    /** Affiche l'écran de connexion. */
    showLogin() { this.hideAllViews(); this.loginController.show(); }

    /** Affiche l'écran d'inscription. */
    showRegister() { this.hideAllViews(); this.registerController.show(); }

    /** Affiche l'écran de sélection du mode de jeu. */
    showStart() { this.hideAllViews(); this.startController.show(); }

    /** Affiche l'écran d'accueil avec le nom du joueur. */
    showHome() { this.homeView.setPlayerName(this.playerName); this.navigate("home"); }
    showQueue() { this.hideAllViews(); this.queueController.show(); }
    showLobby() { this.hideAllViews(); this.lobbyController.show(); }
    showLeaderboard() {
        this.hideAllViews();
        // Réinitialiser l'historique pour forcer le rechargement
        this.leaderboardController.resetHistory();
        this.leaderboardController.show();
        this.leaderboardController.displayLeaderboard();
    }

    /**
     * Gère le clic sur le bouton classement.
     * Demande le leaderboard pour le mode par défaut.
     */
    handleLeaderboardClick() {
        const mode = this.leaderboardController.getSelectedMode();
        this.requestLeaderboard(mode);
        this.showLeaderboard();
    }

    /**
     * Demande le leaderboard pour un mode de jeu spécifique.
     * @param {string} gameMode - Mode de jeu (SOLO, TWO_PLAYERS, FOUR_PLAYERS)
     */
    requestLeaderboard(gameMode) {
        this.sendMessage({ type: "LEADERBOARD", gameMode });
    }

    /**
     * Demande l'historique des parties du joueur connecté.
     */
    requestPlayerHistory() {
        this.sendMessage({ type: "PLAYER_HISTORY", pseudo: this.playerName });
    }

    /**
     * Quitte la file d'attente et retourne à l'accueil.
     */
    handleLeaveQueue() {
        this.sendMessage({ type: "LEAVE_QUEUE" });
        this.showHome();
    }

    /**
     * Affiche le countdown et démarre la partie.
     * Appelé quand le serveur envoie GAME_STARTING.
     * @param {Object} data - Données de la partie (players, gridSize, startDelay, gameId)
     */
    showGameCountdown(data) {
        // Stocker le gameId et gameMode pour le rematch
        this.currentGameId = data.gameId;
        if (data.gameMode) {
            this.setGameMode(data.gameMode);
        }

        this.navigate("game");
        this.gameView.reset();  // Réinitialiser complètement la vue du jeu
        this.gameView.setPlayerName(this.playerName);

        // Créer le contrôleur de jeu et l'initialiser
        this.gameController = new GameController(
            this.gameView,
            this.ws,
            this.endGameController
        );
        this.gameController.startFromServer(data);

        // Forcer le score à 0 après l'initialisation
        this.gameView.updateScore(0);

        // Calculer le startTime local basé sur le délai envoyé par le serveur
        const delay = data.startDelay || 3000;
        const localStartTime = Date.now() + delay;

        // Afficher le countdown visuel
        this.displayCountdown(localStartTime);

        // Démarrer le jeu au moment exact
        setTimeout(() => this.gameController.start(), delay);
    }

    /**
     * Affiche un compte à rebours animé.
     * @param {number} startTime - Timestamp local de démarrage
     */
    displayCountdown(startTime) {
        const overlay = document.getElementById("countdown-overlay");
        const numberEl = document.getElementById("countdown-number");
        overlay.classList.remove("hidden");

        const update = () => {
            const remaining = startTime - Date.now();
            if (remaining > 0) {
                numberEl.textContent = (remaining / 1000).toFixed(2);
                setTimeout(update, 50);  // Update toutes les 50ms
            } else {
                numberEl.textContent = "GO!";
                setTimeout(() => overlay.classList.add("hidden"), 500);
            }
        };
        update();
    }

    /**
     * Définit le mode de jeu actuel.
     * @param {string} mode - Mode de jeu (SOLO, TWO_PLAYERS, FOUR_PLAYERS)
     */
    setGameMode(mode) {
        this.gameMode = mode;
    }

    /**
     * Retourne le mode de jeu actuel.
     * @returns {string|null} Mode de jeu ou null si non défini
     */
    getGameMode() {
        return this.gameMode;
    }

    /**
     * Réinitialise le mode de jeu à null.
     */
    resetGameMode() {
        this.gameMode = null;
    }

    /**
     * Retourne l'ID de la partie actuelle.
     * @returns {string|null} ID de la partie ou null
     */
    getCurrentGameId() {
        return this.currentGameId;
    }

    /**
     * Réinitialise l'ID de la partie.
     */
    resetGameId() {
        this.currentGameId = null;
    }

    /**
     * Nettoie le contrôleur de jeu et cache toutes les vues.
     */
    cleanGame() {
        if (this.gameController) {
            this.gameController = null;
        }
        this.hideAllViews();
    }

    /**
     * Retourne à l'écran d'accueil.
     */
    goToHome() {
        this.hideAllViews();
        this.homeView.setPlayerName(this.playerName);
        this.homeView.show();
        this.resetGameId();
    }

    /**
     * Envoie un message au serveur via WebSocket.
     * @param {Object} message - Message à envoyer
     */
    sendMessage(message) {
        if (this.ws?.readyState === WebSocket.OPEN) {
            if (message.type === "JOIN_QUEUE") {
                this.pendingGameMode = message.gameMode;
            }
            this.ws.send(JSON.stringify(message));
        }
    }
}
