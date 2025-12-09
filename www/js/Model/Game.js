import Player from './Player.js';

/**
 * Modèle du jeu Tron côté client.
 * Gère la logique de jeu avec détection de collision locale.
 * Le client simule le jeu en parallèle du serveur pour un affichage fluide.
 */
export default class Game {
    /**
     * Crée une nouvelle instance du jeu.
     * @param {number} gridSize - Taille de la grille (ex: 50 = grille 50x50)
     */
    constructor(gridSize) {
        this.gridSize = gridSize;
        this.players = [];              // Liste des joueurs (Player[])
        this.running = false;           // État de la partie
        this.localPlayerPseudo = null;  // Pseudo du joueur local
        this.startTime = null;          // Timestamp de début de partie
        this.grid = this.createGrid();  // Grille de collision 2D
    }

    /**
     * Crée une grille de collision 2D vide.
     * Valeurs: 0 = vide, 1-4 = trace du joueur (index + 1)
     * @returns {number[][]} Grille 2D initialisée à 0
     */
    createGrid() {
        return Array.from({ length: this.gridSize }, () =>
            Array(this.gridSize).fill(0)
        );
    }

    /**
     * Démarre la partie et initialise la grille avec les positions de départ.
     */
    start() {
        this.running = true;
        this.startTime = Date.now();

        // Marquer les positions initiales dans la grille
        this.players.forEach((player, index) => {
            if (player.alive) {
                this.grid[player.y][player.x] = index + 1;
            }
        });
    }

    /**
     * Arrête la partie.
     */
    stop() {
        this.running = false;
    }

    /**
     * Retourne le joueur local (celui contrôlé par ce client).
     * @returns {Player|undefined} Le joueur local (isLocal = true)
     */
    getLocalPlayer() {
        return this.players.find(p => p.isLocal);
    }

    /**
     * Ajoute le joueur local à la partie.
     * @param {string} pseudo - Pseudo du joueur
     * @param {string} color - Couleur hexadécimale
     * @param {number} x - Position X de départ
     * @param {number} y - Position Y de départ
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
     * @param {string} color - Couleur hexadécimale
     * @param {number} x - Position X de départ
     * @param {number} y - Position Y de départ
     * @param {string} direction - Direction initiale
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
     * Met à jour le jeu à chaque tick.
     * Vérifie les collisions AVANT de bouger pour éviter les décalages visuels.
     */
    update() {
        for (const player of this.players) {
            if (!player.alive) continue;

            // Calculer la prochaine position selon la direction
            const newPos = this.getNextPosition(player);

            // Collision avec les murs (hors de la grille)
            if (newPos.x < 0 || newPos.x >= this.gridSize ||
                newPos.y < 0 || newPos.y >= this.gridSize) {
                player.alive = false;
                continue;
            }

            // Collision avec une trace (case déjà occupée)
            if (this.grid[newPos.y][newPos.x] !== 0) {
                player.alive = false;
                continue;
            }

            // Pas de collision : marquer la position actuelle et avancer
            this.grid[player.y][player.x] = player.index + 1;
            player.move();
        }

        // Calcul du score du joueur local
        // Formule : (Temps survie × 10) + (Kills × 100)
        // Note: le bonus gagnant (+200) est ajouté par le serveur à la fin
        const localPlayer = this.getLocalPlayer();
        if (localPlayer?.alive && this.startTime) {
            const survivalTime = Math.floor((Date.now() - this.startTime) / 1000);
            localPlayer.score = (survivalTime * 10) + (localPlayer.kills * 100);
        }
    }

    /**
     * Calcule la prochaine position d'un joueur selon sa direction.
     * @param {Player} player - Le joueur
     * @returns {{x: number, y: number}} Nouvelle position
     */
    getNextPosition(player) {
        const pos = { x: player.x, y: player.y };
        switch (player.direction) {
            case 'UP': pos.y -= 1; break;
            case 'DOWN': pos.y += 1; break;
            case 'LEFT': pos.x -= 1; break;
            case 'RIGHT': pos.x += 1; break;
        }
        return pos;
    }

    /**
     * Change la direction d'un joueur (appelé lors de la réception de TURN).
     * @param {string} pseudo - Pseudo du joueur
     * @param {string} direction - Nouvelle direction
     */
    turnPlayer(pseudo, direction) {
        const target = this.players.find(p => p.pseudo === pseudo);
        if (target) target.setDirection(direction);
    }
}
