/**
 * Classe de rendu graphique du jeu Tron.
 * Dessine les joueurs et leurs traces sur le canvas.
 */
export default class Renderer {
    /**
     * @param {HTMLCanvasElement} canvas - Canvas de rendu
     * @param {number} cellSize - Taille d'une cellule en pixels (10 par défaut)
     */
    constructor(canvas, cellSize = 10) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.cellSize = cellSize;
    }

    /**
     * Efface le canvas avec un fond noir.
     */
    clear() {
        this.ctx.fillStyle = 'black';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    /**
     * Dessine un joueur : sa trace complète + sa position actuelle (tête).
     * @param {Object} player - Joueur à dessiner
     */
    drawPlayer(player) {
        const { ctx, cellSize } = this;

        const trailColor = player.alive ? (player.invincible ? "#FFFFFF" : player.color) : "#777777"; // blanc si invincible
        const headColor  = player.alive ? (player.invincible ? "#FFFFFF" : player.color) : "#777777";

        // 1) Trace
        ctx.fillStyle = trailColor;
        for (const pos of player.trail) {
            ctx.fillRect(pos.x * cellSize, pos.y * cellSize, cellSize, cellSize);
        }

        // 2) Tête
        ctx.fillStyle = headColor;
        ctx.fillRect(player.x * cellSize, player.y * cellSize, cellSize, cellSize);

        // 3) Indicateur joueur local (optionnel : seulement si vivant)
        ctx.textAlign = "center";
        ctx.font = "10px Arial";

        if (player.isLocal && player.alive) {
            ctx.fillStyle = "#FFFF00";
            ctx.fillText("▼", (player.x * cellSize) + (cellSize / 2), (player.y * cellSize) - 2);
            ctx.fillText("VOUS", (player.x * cellSize) + (cellSize / 2), (player.y * cellSize) - 12);
        }
    }


    /**
     * Dessine l'état complet du jeu.
     * @param {Object} game - Instance du modèle Game
     * @param {Object|null} bonus - Position du bonus actuel {x, y}
     */
    draw(game, bonus = null) {
        this.clear();  // Effacer l'ancien frame

        // Dessiner tous les joueurs
        for (const player of game.players) {
            this.drawPlayer(player);
        }

        // Dessiner le bonus s'il existe
        if (bonus) {
            this.drawBonus(bonus);
        }
    }

    /**
     * Dessine le bonus sur le canvas.
     * @param {Object} bonus - Position du bonus {x, y}
     */
    drawBonus(bonus) {
        const { ctx, cellSize } = this;
        ctx.fillStyle = "#FFD700"; // Or
        ctx.fillRect(bonus.x * cellSize, bonus.y * cellSize, cellSize, cellSize);
    }
}
