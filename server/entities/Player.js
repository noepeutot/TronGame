/**
 * Représente un joueur dans une partie de Tron côté serveur.
 */
class Player {
    /**
     * @param {string} pseudo - Pseudo du joueur
     * @param {Object} connection - Connexion WebSocket
     * @param {number} index - Index du joueur dans la partie (0-3)
     * @param {string} color - Couleur hex du joueur
     * @param {{x: number, y: number}} position - Position initiale
     * @param {string} direction - Direction initiale (UP, DOWN, LEFT, RIGHT)
     */
    constructor(pseudo, connection, index, color, position, direction) {
        this.pseudo = pseudo;
        this.connection = connection;
        this.index = index;
        this.color = color;
        this.position = { ...position };
        this.direction = direction;
        this.alive = true;
        this.score = 0;
        this.kills = 0;
        this.deathTime = null;
        this.winner = false;
        // Système d'invincibilité (bonus)
        this.invincible = false;
        this.invincibilityStart = null;
    }

    /**
     * Vérifie si le joueur peut changer vers une direction (pas de demi-tour).
     * @param {string} newDirection - Direction demandée
     * @returns {boolean} true si le changement est autorisé
     */
    canChangeDirection(newDirection) {
        const opposites = { "UP": "DOWN", "DOWN": "UP", "LEFT": "RIGHT", "RIGHT": "LEFT" };
        return opposites[this.direction] !== newDirection;
    }

    /**
     * Change la direction du joueur.
     * @param {string} newDirection - Nouvelle direction
     * @returns {boolean} true si changement effectué
     */
    setDirection(newDirection) {
        if (!this.alive || !this.canChangeDirection(newDirection)) return false;
        this.direction = newDirection;
        return true;
    }

    /**
     * Calcule la prochaine position du joueur.
     * @returns {{x: number, y: number}} Nouvelle position
     */
    getNextPosition() {
        const pos = { ...this.position };
        switch (this.direction) {
            case "UP": pos.y -= 1; break;
            case "DOWN": pos.y += 1; break;
            case "LEFT": pos.x -= 1; break;
            case "RIGHT": pos.x += 1; break;
        }
        return pos;
    }

    /**
     * Déplace le joueur vers une nouvelle position.
     * @param {{x: number, y: number}} newPos - Nouvelle position
     */
    move(newPos) {
        this.position = newPos;
    }

    /**
     * Élimine le joueur.
     */
    eliminate() {
        this.alive = false;
        this.deathTime = Date.now();
    }

    /**
     * Ajoute un kill au joueur.
     */
    addKill() {
        this.kills += 1;
    }

    /**
     * Met à jour le score du joueur.
     * @param {number} survivalTime - Temps de survie en secondes
     */
    updateScore(survivalTime) {
        this.score = survivalTime + (this.kills * 100);
    }

    /**
     * Envoie un message au joueur via WebSocket.
     * @param {Object} message - Message à envoyer
     */
    send(message) {
        try {
            this.connection.sendUTF(JSON.stringify(message));
        } catch (e) {
            // Connexion perdue, ignorer
        }
    }

    /**
     * Retourne les données du joueur pour l'envoi aux clients.
     * @returns {Object} Données publiques du joueur
     */
    toClientData() {
        return {
            pseudo: this.pseudo,
            color: this.color,
            position: this.position,
            direction: this.direction
        };
    }

    /**
     * Retourne les données du joueur pour le classement.
     * @param {number} rank - Rang du joueur
     * @returns {Object} Données de classement
     */
    toRankingData(rank) {
        return {
            rank,
            pseudo: this.pseudo,
            color: this.color,
            score: this.score,
            kills: this.kills,
            winner: this.winner
        };
    }
}

module.exports = Player;
