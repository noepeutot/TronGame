/**
 * Classe responsable du rendu graphique du jeu Tron.
 */
export default class Renderer {
    constructor(canvas, cellSize = 10) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.cellSize = cellSize;
    }

    /**
     * Efface le contenu du canvas.
     */
    clear() {
        this.ctx.fillStyle = 'black';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

    /**
     * Dessine un joueur sur le canvas.
     * @param {Object} player Joueur à dessiner
     */
    drawPlayer(player) {
        const { ctx, cellSize } = this;
        ctx.fillStyle = player.color;

        // trace du joueur
        for (const pos of player.trail) {
            ctx.fillRect(pos.x * cellSize, pos.y * cellSize, cellSize, cellSize);
        }

        // tête du joueur
        ctx.fillRect(player.x * cellSize, player.y * cellSize, cellSize, cellSize);
    }

    /**
     * Met à jour l'affichage du score du joueur.
     * @param {Object} player Joueur dont le score doit être mis à jour
     */
    updateScoreDisplay(player) {
        const scoreElement = document.getElementById('score');
        scoreElement.textContent = player.score;
    }

    /**
     * Dessine l'état actuel du jeu sur le canvas.
     * @param {Object} game État du jeu
     */
    draw(game) {
        this.clear();
        for (const player of game.players) {
            if (player.alive) this.drawPlayer(player);
        }
    }
}
