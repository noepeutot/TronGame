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
        ctx.fillStyle = player.color;

        // Dessiner toute la trace (positions précédentes)
        for (const pos of player.trail) {
            ctx.fillRect(pos.x * cellSize, pos.y * cellSize, cellSize, cellSize);
        }

        // Dessiner la tête (position actuelle)
        ctx.fillRect(player.x * cellSize, player.y * cellSize, cellSize, cellSize);

        // Dessiner le pseudo au-dessus
        ctx.textAlign = "center";
        ctx.font = "10px Arial";

        if (player.isLocal) {
            // Joueur local : Pseudo en JAUNE + Indicateur "▼"
            ctx.fillStyle = "#FFFF00";
            ctx.fillText("▼", (player.x * cellSize) + (cellSize / 2), (player.y * cellSize) - 2);
            ctx.fillText("VOUS", (player.x * cellSize) + (cellSize / 2), (player.y * cellSize) - 12);
        }
    }

    /**
     * Dessine l'état complet du jeu.
     * @param {Object} game - Instance du modèle Game
     */
    draw(game) {
        this.clear();  // Effacer l'ancien frame

        // Dessiner tous les joueurs
        for (const player of game.players) {
            this.drawPlayer(player);
        }
    }
}
