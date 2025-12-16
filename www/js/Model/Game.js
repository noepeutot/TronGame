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
        this.killFeed = [];  // Historique des éliminations récentes
    }

    /**
     * Démarre la partie.
     */
    start() {
        this.running = true;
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

    /**
     * Ajoute un message au kill feed.
     * @param {Array} parts - Segments colorés [{text, color}, ...]
     */
    addKillFeed(parts) {
        this.killFeed.unshift({ ts: Date.now(), parts });
        if (this.killFeed.length > 6) this.killFeed.pop();
    }

    /**
     * Nettoie les entrées expirées du kill feed (plus de 3 secondes).
     */
    cleanupKillFeed() {
        const now = Date.now();
        this.killFeed = this.killFeed.filter(e => now - e.ts <= 3000);
    }
}
