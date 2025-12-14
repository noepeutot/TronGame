import Game from '../Model/Game.js';
import Renderer from '../View/Renderer.js';
import PlayerController from './PlayerController.js';

/**
 * Contrôleur du jeu Tron côté client.
 * Gère la boucle de jeu, le rendu et les messages serveur.
 * 
 * Synchronisation : Le client a son propre timer pour la fluidité,
 * mais attend les messages TURN du serveur pour appliquer les virages.
 * Cela garantit que tous les clients et le serveur ont la même direction
 * pour chaque joueur au même moment.
 */
export default class GameController {
    /**
     * Crée le contrôleur de jeu.
     * @param {Object} gameView - Vue du jeu (contient le canvas et les méthodes d'affichage)
     * @param {WebSocket} websocket - Connexion WebSocket au serveur
     * @param {Object} endGameController - Contrôleur de l'écran de fin de jeu
    */
    constructor(gameView, websocket, endGameController) {
        this.gameView = gameView;
        this.ws = websocket;
        this.game = null;               // Instance du modèle Game
        this.renderer = null;           // Instance du Renderer
        this.playerController = null;   // Gestion des inputs clavier
        this.playerName = sessionStorage.getItem('playerName') || 'Joueur';
        this.isRunning = false;         // État de la boucle de jeu
        this.tickRate = 200;            // Intervalle entre ticks (ms)
        this.lastUpdateTime = 0;        // Timestamp du dernier update
        this.endGameController = endGameController; // Contrôleur de l'écran de fin de jeu

    }

    /**
     * Initialise la partie avec les données reçues du serveur.
     * Crée le modèle Game, configure le canvas et ajoute les joueurs.
     * @param {Object} gameData - Données de la partie
     * @param {number} gameData.gridSize - Taille de la grille
     * @param {number} gameData.tickRate - Intervalle entre ticks (ms)
     * @param {Array} gameData.players - Liste des joueurs
     */
    startFromServer(gameData) {
        this.tickRate = gameData.tickRate || 200;
        this.game = new Game(gameData.gridSize || 50);

        // Configurer le canvas (10 pixels par cellule)
        const cellSize = 10;
        this.gameView.canvas.width = gameData.gridSize * cellSize;
        this.gameView.canvas.height = gameData.gridSize * cellSize;
        this.renderer = new Renderer(this.gameView.canvas, cellSize);

        // Trouver et ajouter le joueur local
        const localPlayerData = gameData.players.find(p => p.pseudo === this.playerName);

        if (localPlayerData) {
            this.game.addLocalPlayer(
                localPlayerData.pseudo,
                localPlayerData.color,
                localPlayerData.position.x,
                localPlayerData.position.y,
                localPlayerData.direction
            );

            // Réinitialiser le score du joueur local
            const localPlayer = this.game.getLocalPlayer();
            localPlayer.score = 0;
            localPlayer.kills = 0;
            
            // Mettre à jour l'affichage du score immédiatement
            this.gameView.updateScore(0);

            // Créer le contrôleur d'inputs pour le joueur local
            // Note : Le PlayerController envoie CHANGE_DIRECTION au serveur,
            // mais n'applique PAS le virage localement. On attend TURN du serveur.
            this.playerController = new PlayerController(
                this.game.getLocalPlayer(),
                this.ws,
                this.tickRate
            );

            // Ajouter les joueurs distants (adversaires)
            gameData.players.forEach(p => {
                if (p.pseudo !== this.playerName) {
                    const remotePlayer = this.game.addRemotePlayer(p.pseudo, p.color, p.position.x, p.position.y, p.direction);
                    // Réinitialiser aussi les scores des joueurs distants
                    if (remotePlayer) {
                        remotePlayer.score = 0;
                        remotePlayer.kills = 0;
                    }
                }
            });
        }
    }

    /**
     * Démarre la boucle de jeu.
     */
    start() {
        this.game.start();
        this.isRunning = true;
        this.lastUpdateTime = Date.now();
        this.gameView.setPlayerName(this.playerName);
        this.gameLoop();
    }

    /**
     * Arrête le jeu et nettoie les ressources.
     */
    stop() {
        this.isRunning = false;
        this.game.stop();
        if (this.playerController) this.playerController.destroy();
    }

    /**
     * Boucle de jeu principale (appelée via requestAnimationFrame).
     * - Update la logique au tickRate (200ms par défaut)
     * - Rend le jeu à chaque frame pour la fluidité visuelle
     */
    gameLoop() {
        if (!this.isRunning) return;

        const now = Date.now();

        // Update la logique de jeu seulement si le tickRate est écoulé
        if (now - this.lastUpdateTime >= this.tickRate) {
            this.game.update();
            this.lastUpdateTime = now;
        }

        // Rendu à chaque frame pour fluidité visuelle
        this.renderer.draw(this.game);

        // Mise à jour du score affiché
        const localPlayer = this.game.getLocalPlayer();
        if (localPlayer) this.gameView.updateScore(localPlayer.score);

        // Boucle continue
        requestAnimationFrame(() => this.gameLoop());
    }

    /**
     * Route les messages du serveur vers les handlers appropriés.
     * @param {Object} msg - Message du serveur {type, data}
     */
    handleServerMessage(msg) {
        switch (msg.type) {
            case "TURN":
                // Le serveur confirme un virage - l'appliquer pour TOUS les joueurs
                // (y compris le joueur local qui a envoyé la demande)
                // C'est la clé de la synchronisation : tout le monde applique
                // le virage au même moment (à la latence réseau près)
                this.game.turnPlayer(msg.data.pseudo, msg.data.direction);
                break;

            case "COLLISION":
                // Le serveur signale une collision (source de vérité)
                const target = this.game.players.find(p => p.pseudo === msg.data.pseudo);
                if (target) target.alive = false;
                break;

            case "GAME_END":
                // Fin de partie
                this.stop();

                // Afficher le gagnant et le classement
                this.endGameController.show(msg.data); // console.log(msg.data);
                break;
        }
    }
}
