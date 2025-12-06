import Player from './Player.js';

/**
 * Classe représentant le modèle du jeu Tron.
 */
export default class Game {
    constructor(width, height) {
        this.width = width;
        this.height = height;
        this.players = [];
        this.running = false;
        this.localPlayerPseudo = null;
    }

    start() {
        this.running = true;
    }

    stop() {
        this.running = false;
    }

    getLocalPlayer() {
        return this.players.find(p => p.isLocal);
    }

    addLocalPlayer(pseudo, color, startX, startY, direction) {
        const player = new Player(pseudo, startX, startY, color, direction);
        player.isLocal = true;
        this.localPlayerPseudo = pseudo;
        this.players.push(player);
        console.log(pseudo + " ajouté - couleur " + color);
        return player;
    }

    addRemotePlayer(pseudo, color, startX, startY, direction) {
        const player = new Player(pseudo, startX, startY, color, direction);
        player.isLocal = false;
        this.players.push(player);
        console.log(pseudo + " ajouté - couleur " + color);
        return player;
    }

    update() {
        const localPlayer = this.getLocalPlayer();
        for (const player of this.players) {
            // Ne déplacer que les joueurs vivants
            if (player.alive) {
                player.move();
            }
            // Mettre à jour le score uniquement si le joueur local est vivant
            if (localPlayer && localPlayer.alive) {
                localPlayer.updateScore();
            }
        }
    }

    turnRemotePlayer(pseudo, direction) {
        let target = this.players.find(p => p.pseudo === pseudo);
        if (target) {
            target.setDirection(direction);
        }
    }

    dieRemotePlayer(pseudo) {
        let target = this.players.find(p => p.pseudo === pseudo);
        if (target) {
            target.die();
        }
    }


}