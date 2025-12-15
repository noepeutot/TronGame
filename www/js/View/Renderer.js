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

        const trailColor = player.alive ? player.color : "#777777"; // gris si mort
        const headColor  = player.alive ? player.color : "#777777";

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
     * Dessine le kill feed à l'écran.
     */
    drawKillFeed(game) {
        const { ctx } = this;
        if (!game.killFeed || game.killFeed.length === 0) return;

        ctx.save();

        ctx.font = "16px Arial";
        ctx.textAlign = "left";
        ctx.textBaseline = "top";

        const x = this.canvas.width - 20;
        let y = 20;

        // fond léger derrière le feed
        const lineH = 20;
        const boxH = game.killFeed.length * lineH + 14;
        ctx.globalAlpha = 0.35;
        ctx.fillStyle = "black";
        ctx.fillRect(this.canvas.width - 420, 10, 400, boxH);
        ctx.globalAlpha = 1;

        ctx.fillStyle = "#FFFFFF";
        const getColor = (pseudo) => {
            const p = game.players?.find(pl => pl.pseudo === pseudo);
            return p?.color || "#FFFFFF";
            };

            for (const entry of game.killFeed) {
            // Compat ancien format string
            if (entry.text) {
                ctx.fillStyle = "#FFFFFF";
                ctx.fillText(entry.text, x, y);
                y += lineH;
                continue;
            }

            const victim = entry.victim;
            const killer = entry.killer;
            const reason = entry.reason;

            // On dessine de droite à gauche (align right)
            // Astuce: calculer la largeur des segments pour placer correctement
            const parts = [];

            if (reason === "kill") {
                parts.push({ text: killer, color: getColor(killer) });
                parts.push({ text: " a tué ", color: "#FFFFFF" });
                parts.push({ text: victim, color: getColor(victim) });

            } else if (reason === "wall") {
                parts.push({ text: victim, color: getColor(victim) });
                parts.push({ text: " s’est crashé contre un mur", color: "#FFFFFF" });

            } else if (reason === "self") {
                parts.push({ text: victim, color: getColor(victim) });
                parts.push({ text: " s’est suicidé", color: "#FFFFFF" });

            } else if (reason === "disconnect") {
                parts.push({ text: victim, color: getColor(victim) });
                parts.push({ text: " s’est déconnecté", color: "#FFFFFF" });
            }

            // mesurer largeur totale
            const totalW = parts.reduce((sum, p) => sum + ctx.measureText(p.text).width, 0);
            let cursorX = x - totalW;
            for (const p of parts) {
                ctx.fillStyle = p.color;
                ctx.fillText(p.text, cursorX, y);
                cursorX += ctx.measureText(p.text).width;
            }


            for (const p of parts) {
                ctx.fillStyle = p.color;
                ctx.fillText(p.text, cursorX + ctx.measureText(p.text).width / 2, y); 
                // ⚠️ on va plutôt utiliser fillText normal sans centre:
                // (je te mets la version correcte juste dessous)
                cursorX += ctx.measureText(p.text).width;
            }

            y += lineH;
        }


        ctx.restore();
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

        // Dessiner le kill feed
        this.drawKillFeed(game);
    }
}
