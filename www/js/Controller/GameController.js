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
        this.playerName = localStorage.getItem('playerName') || 'Joueur';
        this.isRunning = false;
    }

    /**
     * Initialise une partie à partir des données du serveur
     */
    startFromServer(gameData) {
        console.log("Démarrage de la partie", gameData);
        
        // Créer le jeu
        this.game = new Game(gameData.gridSize || 60, gameData.gridSize || 60);
        this.renderer = new Renderer(this.gameView.canvas, 10);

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
                this.ws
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

        // Démarrer après le countdown
        setTimeout(() => {
            this.start();
        }, (gameData.countdown || 3) * 1000);
    }

    /**
     * Démarre la boucle de jeu
     */
    start() {
        this.game.start();
        this.isRunning = true;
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

        this.game.update();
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
                    if (pseudo === this.game.localPlayerPseudo) {
                        target.die();
                        console.log("Vous êtes mort!");
                    } else {
                        this.game.dieRemotePlayer(pseudo);
                        console.log(`${target.pseudo} est mort`);
                    }

                    // Afficher la raison
                    const reasons = {
                        "WALL": "collision avec un mur",
                        "SELF": "collision avec sa propre trace",
                        "DISCONNECT": "déconnexion"
                    };
                    console.log(`→ ${reasons[msg.data.byWho] || `tué par ${msg.data.byWho}`}`);
                }
                break;

            case "GAME_END":
                // Partie terminée
                console.log("Partie terminée!", msg.data.ranking);
                this.stop();
                
                // Afficher le classement
                msg.data.ranking.forEach((player, index) => {
                    const medal = index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : "";
                    console.log(`${medal} ${player.rank}. ${player.pseudo} - ${player.score} points`);
                });
                break;

            default:
                console.log("Message non géré par GameController:", msg.type);
                break;
        }
    }
}
