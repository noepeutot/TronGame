/**
 * Représente un joueur dans le jeu Tron.
 * Gère sa position, direction, trace et état (vivant/mort).
 */
export default class Player {
    /**
     * @param {string} pseudo - Nom du joueur
     * @param {number} x - Position X initiale
     * @param {number} y - Position Y initiale
     * @param {string} color - Couleur du joueur (hex)
     * @param {string} direction - Direction initiale (UP, DOWN, LEFT, RIGHT)
     */
    constructor(pseudo, x, y, color, direction) {
        this.pseudo = pseudo;       // Nom du joueur
        this.x = x;                 // Position actuelle X
        this.y = y;                 // Position actuelle Y
        this.color = color;         // Couleur du joueur (hex)
        this.direction = direction; // Direction initiale (UP, DOWN, LEFT, RIGHT)
        this.alive = true;          // État du joueur (vivant/mort)
        this.trail = [];            // Historique des positions (trace)
        this.score = 0;             // Score du joueur
        this.kills = 0;             // Nombre de kills du joueur
        this.isLocal = false;       // true si c'est le joueur local
        this.index = 0;             // Index dans la grille de collision
        this.invincible = false;    // État d'invincibilité
    }

    /**
     * Déplace le joueur d'une case dans sa direction actuelle.
     * Sauvegarde la position précédente dans le trail.
     */
    move() {
        // Sauvegarder position actuelle dans la trace
        this.trail.push({ x: this.x, y: this.y });

        // Déplacer selon la direction
        switch (this.direction) {
            case 'UP': this.y -= 1; break;
            case 'DOWN': this.y += 1; break;
            case 'LEFT': this.x -= 1; break;
            case 'RIGHT': this.x += 1; break;
        }
    }

    /**
     * Change la direction du joueur.
     * Empêche les demi-tours (180°).
     * @param {string} newDirection - Nouvelle direction
     */
    setDirection(newDirection) {
        // Map des directions opposées (demi-tour interdit)
        const opposites = { 'UP': 'DOWN', 'DOWN': 'UP', 'LEFT': 'RIGHT', 'RIGHT': 'LEFT' };

        // Ne changer que si ce n'est pas un demi-tour
        if (newDirection !== opposites[this.direction]) {
            this.direction = newDirection;
        }
    }
}