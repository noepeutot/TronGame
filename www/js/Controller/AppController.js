import HomeView from '../View/HomeView.js';
import LobbyView from '../View/LobbyView.js';
import GameView from '../View/GameView.js';
import LeaderboardView from '../View/LeaderboardView.js';
import LoginView from '../View/LoginView.js';
import RegisterView from '../View/RegisterView.js';
import StartView from '../View/StartView.js';

import GameController from './GameController.js';
import LoginController from './LoginController.js';
import RegisterController from './RegisterController.js';
import StartController from './StartController.js';

/**
 * Contrôleur principal de l'application.
 */
export default class AppController {
    constructor() {
        // Vues
        this.homeView = new HomeView();
        this.lobbyView = new LobbyView();
        this.gameView = new GameView();
        this.leaderboardView = new LeaderboardView();
        this.loginView = new LoginView();
        this.registerView = new RegisterView();
        this.startView = new StartView();

        // Controllers pour les vues de connexion
        this.loginController = new LoginController(this);
        this.registerController = new RegisterController(this);
        this.startController = new StartController(this);

        // Contrôleur de jeu
        this.gameController = null;

        // WebSocket
        this.ws = null;

        // État
        this.playerName = null;
        this.lobbyState = {
            maxPlayers: 1,
            players: [],
            countdown: null
        };

        // Classement
        this.leaderboard = [
            { rank: 1, pseudo: "Alpha", score: 150, winrate: "80%" },
            { rank: 2, pseudo: "Bravo", score: 120, winrate: "60%" },
            { rank: 3, pseudo: "Charlie", score: 90, winrate: "50%" },
            { rank: 4, pseudo: "Delta", score: 89, winrate: "49%" },
            { rank: 5, pseudo: "Echo", score: 75, winrate: "40%" }
        ];
        this.currentPage = 1;
        this.rowsPerPage = 10;

        this.init();
    }

    init() {
        console.log("Initialisation de l'application...");

        // Configurer les gestionnaires d'événements pour les vues principales
        this.homeView.onPlayClick(() => this.handlePlayClick());
        this.homeView.onLeaderboardClick(() => this.handleLeaderboardClick());
        this.leaderboardView.onBackClick(() => this.showHome());

        // Initialiser la WebSocket dès le départ
        this.setupWebSocket();

        // Toujours afficher le login au démarrage (sessionStorage effacé ci-dessus)
        this.showLogin();
    }

    /**
     * Configure la connexion WebSocket.
     */
    setupWebSocket() {
        this.ws = new WebSocket("ws://localhost:9898");

        this.ws.onopen = () => {
            console.log("Connecté au serveur WebSocket !");
        };

        this.ws.onmessage = (e) => {
            console.log("Message reçu:", e.data);
            try {
                const msg = JSON.parse(e.data);
                this.handleServerMessage(msg);
            } catch (err) {
                console.warn("Message non JSON:", e.data);
            }
        };

        this.ws.onclose = () => {
            console.log("WebSocket fermé");
            sessionStorage.removeItem('playerName');
        };

        this.ws.onerror = (err) => {
            console.error("Erreur WebSocket:", err);
        };
    }

    /**
     * Traite les messages reçus du serveur WebSocket.
     * @param {*} msg du serveur
     */
    handleServerMessage(msg) {
        switch (msg.type) {
            case 'LOGIN_SUCCESS':
                console.log("Authentification réussie !");
                // Le LoginController gère déjà cette réponse via son callback
                if (this.loginCallback) {
                    this.loginCallback(msg);
                }
                break;
            case 'LOGIN_ERROR':
                console.warn("Erreur d'authentification :", msg.data.message);
                // Le LoginController gère déjà cette réponse via son callback
                if (this.loginCallback) {
                    this.loginCallback(msg);
                }
                break;
            // Fin TODO.    
            case 'JOIN_QUEUE_SUCCESS':
                console.log("Rejoint la file d'attente");
                this.showLobby();
                this.updateLobby(msg.data);
                break;

            case 'QUEUE_UPDATE':
                this.updateLobby(msg.data);
                break;

            case 'GAME_STARTING':
                this.showGameCountdown(msg.data);
                break;

            case 'LEADERBOARD_SUCCESS':
                this.leaderboard = msg.data.players;
                this.displayLeaderboard();
                break;

            default:
                // Transmettre au GameController si en jeu
                if (this.gameController) {
                    this.gameController.handleServerMessage(msg);
                }
                break;
        }
    }

    /**
     * Cache toutes les vues.
     */
    hideAllViews() {
        this.homeView.hide();
        this.lobbyView.hide();
        this.gameView.hide();
        this.leaderboardView.hide();
        this.loginView.hide();
        this.registerView.hide();
        this.startView.hide();
    }

    /**
     * Affiche la vue de login.
     */
    showLogin() {
        this.hideAllViews();
        this.loginController.show();
    }

    /**
     * Affiche la vue d'inscription.
     */
    showRegister() {
        this.hideAllViews();
        this.registerController.show();
    }

    /**
     * Affiche la vue du menu start.
     */
    showStart() {
        this.hideAllViews();
        this.startController.show();
    }

    /**
     * Affiche la vue d'accueil.
     */
    showHome() {
        // Mettre à jour le pseudo si disponible
        if (this.playerName) {
            this.homeView.setPlayerName(this.playerName);
        }
        this.hideAllViews();
        this.homeView.show();
    }

    /**
     * Affiche la vue du salon d'attente.
     */
    showLobby() {
        this.hideAllViews();
        this.lobbyView.show();
        this.lobbyView.updatePlayerCount(this.lobbyState.players.length, this.lobbyState.maxPlayers);
        this.lobbyView.updatePlayersList(this.lobbyState.players);

        const remaining = this.lobbyState.maxPlayers - this.lobbyState.players.length;
        if (remaining > 0) {
            this.lobbyView.updateStatus('En attente de ' + remaining + ' joueur' + (remaining > 1 ? 's' : '') + '...');
        }
    }

    /**
     * Affiche la vue du jeu.
     */
    showGame() {
        this.hideAllViews();
        this.gameView.show();
        this.gameView.setPlayerName(this.playerName);
    }

    /**
     * Affiche la vue du classement.
     */
    showLeaderboard() {
        this.hideAllViews();
        this.leaderboardView.show();
        this.displayLeaderboard();
    }

    /**
     * Gère le clic sur le bouton "Jouer".
     */
    handlePlayClick() {
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            console.log("Envoi de JOIN_QUEUE...");
            this.ws.send(JSON.stringify({ type: 'JOIN_QUEUE' }));
        } else {
            console.warn("WebSocket non connecté");
        }
    }

    /**
     * Gère le clic sur le bouton "Classement".
     */
    handleLeaderboardClick() {
        // Demander le classement au serveur
        if (this.ws && this.ws.readyState === WebSocket.OPEN) {
            this.ws.send(JSON.stringify({ type: 'LEADERBOARD' }));
        }
        this.showLeaderboard();
    }

    /**
     * Permet de mettre à jour la vue du salon d'attente.
     * @param {*} data Données de mise à jour du salon d'attente
     */
    updateLobby(data) {
        // Utiliser la liste des joueurs envoyée par le serveur
        const playersList = data.players || [];

        // Mettre à jour le compteur avec le nombre TOTAL de joueurs (pas la position du joueur)
        this.lobbyView.updatePlayerCount(playersList.length, data.playersNeeded);
        this.lobbyView.updatePlayersList(playersList);

        // Afficher le statut
        const remaining = data.playersNeeded - playersList.length;
        if (remaining > 0) {
            this.lobbyView.updateStatus('En attente de ' + remaining + ' joueur' + (remaining > 1 ? 's' : '') + '...');
        } else {
            this.lobbyView.updateStatus('La partie va bientôt commencer !');
        }
    }

    /**
     * Affiche le compte à rebours avant le démarrage de la partie
     * @param {*} data Données de la partie
     */
    showGameCountdown(data) {
        // Changer vers la vue du jeu immédiatement
        this.showGame();

        // Créer et initialiser le contrôleur de jeu
        this.gameController = new GameController(this.gameView, this.ws);
        this.gameController.startFromServer(data);

        // Le jeu démarrera après le countdown du serveur (via GAME_START ou automatiquement)
        // Attendre le délai du countdown avant de start
        setTimeout(() => {
            this.gameController.start();
        }, (data.countdown || 3) * 1000);
    }

    /**
     * Démarre une partie avec les données reçues du serveur.
     * @param {*} data Données de la partie
     */
    startGame(data) {
        this.showGame();

        // Créer et initialiser le contrôleur de jeu
        this.gameController = new GameController(this.gameView, this.ws);
        this.gameController.startFromServer(data);

        // Démarrer le jeu après l'initialisation
        // (le compte à rebours est déjà géré par showGameCountdown)
        this.gameController.start();
    }

    /**
     * Affiche le classement des joueurs.
     */
    displayLeaderboard() {
        // Afficher le rang du joueur
        const playerRank = this.leaderboard.find(p => p.pseudo === this.playerName);
        this.leaderboardView.displayPlayerRank(playerRank);

        // Afficher le classement paginé
        this.displayPaginatedLeaderboard();
    }

    /**
     * Affiche le classement paginé.
     */
    displayPaginatedLeaderboard() {
        const start = (this.currentPage - 1) * this.rowsPerPage;
        const pageData = this.leaderboard.slice(start, start + this.rowsPerPage);

        this.leaderboardView.displayLeaderboard(pageData);

        const totalPages = Math.ceil(this.leaderboard.length / this.rowsPerPage);
        this.leaderboardView.displayPagination(
            this.currentPage,
            totalPages,
            () => {
                this.currentPage--;
                this.displayPaginatedLeaderboard();
            },
            () => {
                this.currentPage++;
                this.displayPaginatedLeaderboard();
            }
        );
    }
}
