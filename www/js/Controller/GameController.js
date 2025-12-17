import Game from '../Model/Game.js';
import Renderer from '../View/Renderer.js';
import PlayerController from './PlayerController.js';

/**
 * Contrôleur principal du jeu Tron côté client.
 * Reçoit l'état du serveur via WebSocket et met à jour l'affichage.
 */
export default class GameController {
    /**
     * Crée le contrôleur de jeu.
     * @param {Object} gameView - Vue du jeu (contient le canvas et l'UI)
     * @param {WebSocket} websocket - Connexion WebSocket au serveur
     * @param {Object} endGameController - Contrôleur de l'écran de fin de jeu
    */
    constructor(gameView, websocket, endGameController) {
        this.gameView = gameView;
        this.ws = websocket;
        this.game = null;
        this.renderer = null;
        this.playerController = null;
        this.playerName = sessionStorage.getItem('playerName') || 'Joueur';
        this.isRunning = false;
        this.endGameController = endGameController;
        this.bonus = null; // Position du bonus actuel
    }

    /**
     * Initialise la partie avec les données reçues du serveur.
     * @param {Object} gameData - Données de la partie
     * @param {number} gameData.gridSize - Taille de la grille
     * @param {Array} gameData.players - Liste des joueurs avec positions
     */
    startFromServer(gameData) {
        this.game = new Game(gameData.gridSize || 50);

        // Configurer le canvas (10 pixels par cellule)
        const cellSize = 10;
        this.gameView.canvas.width = gameData.gridSize * cellSize;
        this.gameView.canvas.height = gameData.gridSize * cellSize;
        this.renderer = new Renderer(this.gameView.canvas, cellSize);

        // Trouver et ajouter le joueur local
        const localData = gameData.players.find(p => p.pseudo === this.playerName);
        if (localData) {
            this.game.addLocalPlayer(
                localData.pseudo, localData.color,
                localData.position.x, localData.position.y, localData.direction
            );

            // Créer le contrôleur d'inputs clavier
            this.playerController = new PlayerController(this.game.getLocalPlayer(), this.ws);

            // Ajouter les adversaires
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
     * Démarre la boucle de rendu.
     */
    start() {
        this.game.start();
        this.isRunning = true;
        this.gameView.setPlayerName(this.playerName);
        this.renderLoop();
    }

    /**
     * Arrête le jeu et libère les ressources.
     */
    stop() {
        this.isRunning = false;
        this.game.stop();
        if (this.playerController) this.playerController.destroy();
    }

    /**
     * Boucle de rendu (appelée via requestAnimationFrame).
     * Dessine l'état actuel du jeu à chaque frame.
     */
    renderLoop() {
        if (!this.isRunning) return;
        this.renderer.draw(this.game, this.bonus);
        const localPlayer = this.game.getLocalPlayer();
        if (localPlayer) this.gameView.updateScore(localPlayer.score);
        requestAnimationFrame(() => this.renderLoop());
    }

    /**
     * Traite un message de tick reçu du serveur.
     * @param {Object} msg - Message du serveur {type, data}
     */
    handleTick(msg) {
        this.bonus = msg.data.bonus || null; // Mettre à jour la position du bonus
        this.applyServerState(msg.data.players, msg.data.events || []);
    }

    /**
     * Traite un message de fin de jeu reçu du serveur.
     * @param {Object} msg - Message du serveur {type, data}
     */
    handleGameEnd(msg) {
        this.stop();
        // Cacher la vue de jeu avant d'afficher l'écran de fin
        this.gameView.hide();
        // Afficher le gagnant et le classement
        this.endGameController.show(msg.data);
    }

    /**
     * Applique l'état reçu du serveur à tous les joueurs.
     * @param {Array} serverPlayers - État des joueurs depuis le serveur
     * @param {Array} events - Événements du tick (kills, etc.)
     */
    applyServerState(serverPlayers, events = []) {
        for (const sp of serverPlayers) {
            const player = this.game.players.find(p => p.pseudo === sp.pseudo);
            if (!player) continue;

            // Ajouter la position actuelle à la trace avant de bouger
            if (player.alive && (player.x !== sp.x || player.y !== sp.y)) {
                player.trail.push({ x: player.x, y: player.y });
            }

            // Mettre à jour l'état du joueur
            player.x = sp.x;
            player.y = sp.y;
            player.direction = sp.direction;
            player.alive = sp.alive;
            player.score = sp.score;
            player.invincible = sp.invincible || false; // Synchroniser l'invincibilité
        }

        // Ajouter les messages du kill feed
        for (const event of events) {
            if (event.type === "kill" && event.parts) {
                this.game.addKillFeed(event.parts);
            }
        }
    }
}
