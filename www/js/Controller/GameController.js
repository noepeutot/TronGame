import Game from '../Model/Game.js';
import Renderer from '../View/Renderer.js';
import PlayerController from './PlayerController.js';

/**
 * Contrôleur principal pour la gestion du jeu Tron.
 */
export default class GameController {
    constructor(gameView, websocket) {
        this.gameView = gameView;
        this.ws = websocket;

        // Modèles
        this.game = null;
        this.renderer = null;
        this.playerController = null;

        // État
        this.playerName = sessionStorage.getItem('playerName') || 'Joueur';
        this.isRunning = false;

        // Timing pour synchroniser avec le serveur
        this.tickRate = 1000; // 1000ms = 1 tick/seconde (doit correspondre au serveur)
        this.lastUpdateTime = 0;
    }

    /**
     * Initialise une partie à partir des données du serveur
     */
    startFromServer(gameData) {
        console.log("Démarrage de la partie", gameData);

        // Récupérer le tickRate du serveur
        this.tickRate = gameData.tickRate || 100; // Utiliser le tickRate du serveur, défaut à 100ms

        // Créer le jeu
        this.game = new Game(gameData.gridSize || 60, gameData.gridSize || 60);

        // Ajuster la taille du canvas en fonction de la grille du serveur
        const cellSize = 10; // Taille d'une cellule en pixels
        const canvasSize = gameData.gridSize * cellSize;
        this.gameView.canvas.width = canvasSize;
        this.gameView.canvas.height = canvasSize;

        this.renderer = new Renderer(this.gameView.canvas, cellSize);

        // Trouver le joueur local
        const localPlayerData = gameData.players.find(p => p.pseudo === this.playerName);

        if (localPlayerData) {
            // Ajouter le joueur local
            this.game.addLocalPlayer(
                localPlayerData.pseudo,
                localPlayerData.color,
                localPlayerData.position.x,
                localPlayerData.position.y,
                localPlayerData.direction
            );

            // Créer le contrôleur pour gérer les inputs
            this.playerController = new PlayerController(
                this.game.getLocalPlayer(),
                this.ws,
                this.tickRate // Passer le tickRate pour limiter la fréquence des changements
            );

            // Ajouter les autres joueurs
            gameData.players.forEach(p => {
                if (p.pseudo !== this.playerName) {
                    this.game.addRemotePlayer(
                        p.pseudo,
                        p.color,
                        p.position.x,
                        p.position.y,
                        p.direction
                    );
                }
            });
        }

        // Ne pas démarrer immédiatement - attendre que AppController démarre après le countdown
        // Le démarrage sera déclenché par AppController via start()
    }

    /**
     * Démarre la boucle de jeu
     */
    start() {
        this.game.start();
        this.isRunning = true;
        this.lastUpdateTime = Date.now(); // Initialiser le temps
        this.gameView.setPlayerName(this.playerName);
        this.gameLoop();
    }

    /**
     * Arrête le jeu
     */
    stop() {
        this.isRunning = false;
        this.game.stop();

        if (this.playerController) {
            this.playerController.destroy();
        }
    }

    /**
     * Boucle de jeu principale
     */
    gameLoop() {
        if (!this.isRunning) return;

        const currentTime = Date.now();

        // Mettre à jour le jeu seulement si le tickRate est écoulé
        if (currentTime - this.lastUpdateTime >= this.tickRate) {
            this.game.update();
            this.lastUpdateTime = currentTime;
        }

        // Toujours dessiner pour avoir unrendu fluide
        this.renderer.draw(this.game);

        const localPlayer = this.game.getLocalPlayer();
        if (localPlayer) {
            this.gameView.updateScore(localPlayer.score);
        }

        requestAnimationFrame(() => this.gameLoop());
    }

    /**
     * Traite les messages du serveur liés au jeu
     */
    handleServerMessage(msg) {
        console.log("GameController - Message reçu:", msg.type);

        switch (msg.type) {
            case "TURN":
                // Un autre joueur change de direction
                if (msg.data.pseudo !== this.playerName) {
                    this.game.turnRemotePlayer(msg.data.pseudo, msg.data.direction);
                }
                break;

            case "COLLISION":
                // Un joueur est mort
                const pseudo = msg.data.pseudo;
                const target = this.game.players.find(p => p.pseudo === pseudo);

                if (target) {
                    // IMPORTANT: Marquer le joueur comme mort IMMÉDIATEMENT
                    // pour empêcher game.update() de le faire bouger au prochain tick
                    target.alive = false;

                    if (pseudo === this.game.localPlayerPseudo) {
                        target.die();
                        console.log("Vous êtes mort!");
                    } else {
                        this.game.dieRemotePlayer(pseudo);
                        console.log(target.pseudo + ' est mort');
                    }

                    // Afficher la raison
                    const reasons = {
                        "WALL": "collision avec un mur",
                        "SELF": "collision avec sa propre trace",
                        "DISCONNECT": "déconnexion"
                    };
                    console.log('→ ' + reasons[msg.data.byWho] || 'tué par ' + msg.data.byWho);
                }
                break;

            case "GAME_END":
                // Partie terminée
                console.log("Partie terminée!", msg.data.ranking);
                this.stop();

                // Afficher le classement
                msg.data.ranking.forEach((player, index) => {
                    const medal = index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : "";
                    console.log(medal + ' ' + player.rank + '. ' + player.pseudo + ' - ' + player.score + ' points');
                });
                break;

            default:
                console.log("Message non géré par GameController:", msg.type);
                break;
        }
    }
}
