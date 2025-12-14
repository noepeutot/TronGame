/**
 * Classe représentant la vue du jeu.
 */
export default class GameView {
    constructor() {
        this.container = document.getElementById('view-game');
        this.canvas = document.getElementById('gameCanvas');
        this.playerNameElement = document.getElementById('player-name');
        this.scoreElement = document.getElementById('score');
    }

    /**
     * Affiche la vue du jeu.
     */
    show() {
        this.container.classList.remove('hidden');
        this.container.classList.add('active');
    }

    /**
     * Cache la vue du jeu.
     */
    hide() {
        this.container.classList.add('hidden');
        this.container.classList.remove('active');
    }

    /**
     * Retourne le canvas du jeu.
     * @returns {HTMLCanvasElement} L'élément canvas
     */
    getCanvas() {
        return this.canvas;
    }

    /**
     * Définit le nom du joueur affiché.
     * @param {string} name Nom du joueur
     */
    setPlayerName(name) {
        if (this.playerNameElement) {
            this.playerNameElement.textContent = name;
        }
    }

    /**
     * Met à jour le score affiché.
     * @param {number} score Le score à afficher
     */
    updateScore(score) {
        if (this.scoreElement) {
            this.scoreElement.textContent = `Score: ${score}`;
        }
    }

    /**
     * Réinitialise complètement la vue du jeu.
     */
    reset() {
        // Réinitialiser immédiatement le score affiché à 0
        if (this.scoreElement) {
            this.scoreElement.textContent = `Score: 0`;
        }
        // Réinitialiser le canvas
        const ctx = this.canvas.getContext('2d');
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
}
