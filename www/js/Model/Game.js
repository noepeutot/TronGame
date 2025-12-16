import Player from './Player.js';

/**
 * Modèle du jeu Tron côté client.
 * Le client ne simule rien : il reçoit l'état du serveur et l'affiche.
 */
export default class Game {
    /**
     * Crée une nouvelle instance du jeu.
     * @param {number} gridSize - Taille de la grille (ex: 50 = grille 50x50)
     */
    constructor(gridSize) {
        this.gridSize = gridSize;
        this.players = [];
        this.running = false;
        this.localPlayerPseudo = null;
    }

    /**
     * Démarre la partie.
     */
    start() {
        this.running = true;
    }

    stop(){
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

    /**
     * Arrête la partie.
     */
    stop() {
        this.running = false;
    }

    /**
     * Retourne le joueur contrôlé par ce client.
     * @returns {Player|undefined} Le joueur local
     */
    getLocalPlayer() {
        return this.players.find(p => p.isLocal);
    }

    /**
     * Ajoute le joueur local à la partie.
     * @param {string} pseudo - Pseudo du joueur
     * @param {string} color - Couleur hexadécimale (#RRGGBB)
     * @param {number} x - Position X initiale
     * @param {number} y - Position Y initiale
     * @param {string} direction - Direction initiale (UP, DOWN, LEFT, RIGHT)
     * @returns {Player} Le joueur créé
     */
    addLocalPlayer(pseudo, color, x, y, direction) {
        const player = new Player(pseudo, x, y, color, direction);
        player.isLocal = true;
        player.index = this.players.length;
        this.localPlayerPseudo = pseudo;
        this.players.push(player);
        return player;
    }

    /**
     * Ajoute un joueur distant (adversaire) à la partie.
     * @param {string} pseudo - Pseudo du joueur
     * @param {string} color - Couleur hexadécimale (#RRGGBB)
     * @param {number} x - Position X initiale
     * @param {number} y - Position Y initiale
     * @param {string} direction - Direction initiale (UP, DOWN, LEFT, RIGHT)
     * @returns {Player} Le joueur créé
     */
    addRemotePlayer(pseudo, color, x, y, direction) {
        const player = new Player(pseudo, x, y, color, direction);
        player.isLocal = false;
        player.index = this.players.length;
        this.players.push(player);
        return player;
    }

    

}
