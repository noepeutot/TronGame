import Player from './Player.js';

export default class Game {
    constructor(width, height) {
        this.width = width;
        this.height = height;
        this.players = [];
        this.running = false;
    }

    addPlayer(name, color, startX, startY) {
        const player = new Player(name, startX, startY, color);
        this.players.push(player);
    }

    start() {
        this.running = true;
    }

    update() {
        for (const player of this.players) {
            player.move();
            player.updateScore();
            if (this.checkCollision(player)) {
                player.alive = false;
            }
        }
    }

    checkCollision(player) {
        // Détection des bords
        if (
            player.x < 0 || player.y < 0 ||
            player.x >= this.width || player.y >= this.height
        ) return true;

        // Détection des collisions avec sa propre trace
        for (const pos of player.trail) {
            if (player.x === pos.x && player.y === pos.y) {
                return true;
            }
        }
    }
}