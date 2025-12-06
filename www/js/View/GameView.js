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
            this.scoreElement.textContent = score;
        }
    }
}
