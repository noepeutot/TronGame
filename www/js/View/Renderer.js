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
     * Génère une couleur arc-en-ciel animée basée sur le temps.
     * @returns {string} Couleur HSL
     */
    getRainbowColor() {
        const hue = (Date.now() / 5) % 360; // Cycle complet toutes les ~2 secondes
        return "hsl(" + hue + ", 100%, 50%)";
    }

    /**
     * Dessine un joueur : sa trace complète + sa position actuelle (tête).
     * @param {Object} player - Joueur à dessiner
     */
    drawPlayer(player) {
        const { ctx, cellSize } = this;

        // Rainbow si invincible, gris si mort, couleur normale sinon
        const rainbow = this.getRainbowColor();
        const trailColor = player.alive ? (player.invincible ? rainbow : player.color) : "#777777";
        const headColor = player.alive ? (player.invincible ? rainbow : player.color) : "#777777";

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
     * Dessine le kill feed à l'écran (coin supérieur droit).
     * @param {Object} game - Instance du jeu
     */
    drawKillFeed(game) {
        // Nettoyer les messages expirés
        game.cleanupKillFeed();

        if (!game.killFeed || game.killFeed.length === 0) return;

        const ctx = this.ctx;
        const lineHeight = 20;
        const margin = 20;
        const boxWidth = 400;

        ctx.save();
        ctx.font = "16px Arial";
        ctx.textAlign = "left";
        ctx.textBaseline = "top";

        // Fond semi-transparent
        const boxHeight = game.killFeed.length * lineHeight + 14;
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = "black";
        ctx.fillRect(this.canvas.width - boxWidth - margin, 10, boxWidth, boxHeight);
        ctx.globalAlpha = 1;

        // Position de départ (aligné à droite)
        const rightEdge = this.canvas.width - margin;
        let y = margin;

        for (const entry of game.killFeed) {
            if (!entry.parts || entry.parts.length === 0) continue;

            // Calculer la largeur totale du message
            let totalWidth = 0;
            for (const part of entry.parts) {
                totalWidth += ctx.measureText(part.text).width;
            }

            // Dessiner chaque segment avec sa couleur
            let cursorX = rightEdge - totalWidth;
            for (const part of entry.parts) {
                ctx.fillStyle = part.color;
                ctx.fillText(part.text, cursorX, y);
                cursorX += ctx.measureText(part.text).width;
            }

            y += lineHeight;
        }

        ctx.restore();
    }

    /**
     * Dessine l'état complet du jeu.
     * @param {Object} game - Instance du modèle Game
     * @param {Object|null} bonus - Position du bonus actuel {x, y}
     */
    draw(game, bonus = null) {
        this.clear();  // Effacer l'ancien frame

        // Dessiner le bonus s'il existe
        if (bonus) {
            this.drawBonus(bonus);
        }

        // Dessiner tous les joueurs
        for (const player of game.players) {
            this.drawPlayer(player);
        }

        // Dessiner le kill feed
        this.drawKillFeed(game);
    }

    /**
     * Dessine le bonus sur le canvas.
     * @param {Object} bonus - Position du bonus {x, y}
     */
    drawBonus(bonus) {
        const { ctx, cellSize } = this;
        ctx.fillStyle = this.getRainbowColor(); // Couleur arc-en-ciel
        ctx.fillRect(bonus.x * cellSize, bonus.y * cellSize, cellSize, cellSize);
    }
}
