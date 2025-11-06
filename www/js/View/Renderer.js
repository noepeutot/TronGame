export default class Renderer {
    constructor(canvas, cellSize = 10) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.cellSize = cellSize;
    }

    clear() {
        this.ctx.fillStyle = 'black';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }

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

    updateScoreDisplay(player) {
        const scoreElement = document.getElementById('score');
        scoreElement.textContent = player.score;
    }

    draw(game) {
        this.clear();
        for (const player of game.players) {
            if (player.alive) this.drawPlayer(player);
        }
    }
}
