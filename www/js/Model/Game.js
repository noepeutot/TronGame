import Player from './Player.js';

export default class Game {
    constructor(width, height) {
        this.width = width;
        this.height = height;
        this.players = [];
        this.running = false;
        this.localPlayerId = null;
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

    addLocalPlayer(idPlayer, name, color, startX, startY) {
        const player = new Player(idPlayer, name, startX, startY, color);
        player.isLocal = true;
        this.localPlayerId = String(idPlayer);
        this.players.push(player);
        console.log(name + " ajouté - couleur " + color);
        return player;
    }

    addRemotePlayer(idPlayer, name, color, startX, startY) {
        const player = new Player(idPlayer, name, startX, startY, color);
        player.isLocal = false;
        this.players.push(player);
        console.log(name + " ajouté - couleur " + color);
        return player;
    }

    update() {
        const localPlayer = this.getLocalPlayer();
        for (const player of this.players) {
            player.move();
            localPlayer.updateScore();
        }
    }

    turnRemotePlayer(idPlayer, direction) {
        let target = this.players.find(p => String(p.id) === idPlayer);
        if (target) {
            target.setDirection(direction);
        }
    }

    dieRemotePlayer(idPlayer) {
        let target = this.players.find(p => String(p.id) === idPlayer);
        if (target) {
            target.die();
        }
    }



}