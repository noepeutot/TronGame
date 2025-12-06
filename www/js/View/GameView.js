/**
 * Classe représentant la vue de l'écran de jeu.
 */
export default class GameView {
    constructor() {
        this.container = document.getElementById('view-game');
        this.canvas = document.getElementById('gameCanvas');
        this.scoreDisplay = document.getElementById('score');
        this.playerNameDisplay = document.getElementById('player-name');
    }

    /**
     * Affiche la vue de l'écran de jeu.
     */
    show() {
        this.container.classList.remove('hidden');
        this.container.classList.add('active');
    }

    /**
     * Cache la vue de l'écran de jeu.
     */
    hide() {
        this.container.classList.add('hidden');
        this.container.classList.remove('active');
    }

    /**
     * Définit le nom du joueur affiché.
     * @param {string} name Nom du joueur
     */
    setPlayerName(name) {
        if (this.playerNameDisplay) {
            this.playerNameDisplay.textContent = name;
        }
    }

    /**
     * Met à jour le score affiché.
     * @param {number} score Score du joueur
     */
    updateScore(score) {
        if (this.scoreDisplay) {
            this.scoreDisplay.textContent = score;
        }
    }
}
