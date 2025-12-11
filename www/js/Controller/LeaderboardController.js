import LeaderboardView from '../View/LeaderboardView.js';
import AppController from './AppController.js';

/**
 * Contrôleur pour la gestion du classement des joueurs.
 * Gère l'affichage paginé du leaderboard avec filtrage par mode de jeu.
 */
export default class LeaderboardController {
    constructor() {
        this.view = new LeaderboardView();
        this.leaderboard = [];
        this.currentPage = 1;
        this.rowsPerPage = 10;
        this.currentMode = 'FOUR_PLAYERS';  // Mode par défaut
        this.setupEventHandlers();
    }

    /**
     * Récupère l'instance du contrôleur principal.
     * @returns {AppController} Instance singleton d'AppController
     */
    get appController() {
        return AppController.getInstance();
    }

    /**
     * Configure les gestionnaires d'événements de la vue.
     */
    setupEventHandlers() {
        this.view.onBackClick(() => this.appController.showHome());

        // Gestionnaire du changement de mode
        this.view.onModeChange((mode) => this.handleModeChange(mode));
    }

    /**
     * Gère le changement de mode de jeu.
     * Demande le leaderboard pour le nouveau mode.
     * @param {string} mode - Nouveau mode sélectionné
     */
    handleModeChange(mode) {
        this.currentMode = mode;
        this.currentPage = 1;  // Réinitialiser à la première page
        this.appController.requestLeaderboard(mode);
    }

    /**
     * Affiche la vue du classement.
     */
    show() {
        this.view.show();
    }

    /**
     * Cache la vue du classement.
     */
    hide() {
        this.view.hide();
    }

    /**
     * Récupère le mode de jeu actuellement sélectionné.
     * @returns {string} Mode de jeu (SOLO, TWO_PLAYERS, FOUR_PLAYERS)
     */
    getSelectedMode() {
        return this.view.getSelectedMode() || this.currentMode;
    }

    /**
     * Met à jour les données du classement depuis le serveur.
     * @param {Array} leaderboardData - Données du classement
     * @param {string} [gameMode] - Mode de jeu reçu
     */
    updateLeaderboard(leaderboardData, gameMode) {
        this.leaderboard = leaderboardData;
        if (gameMode) this.currentMode = gameMode;
        this.displayLeaderboard();
    }

    /**
     * Affiche le classement avec le rang du joueur connecté.
     */
    displayLeaderboard() {
        const playerName = this.appController.playerName;
        const playerRank = this.leaderboard.find(p => p.pseudo === playerName);
        this.view.displayPlayerRank(playerRank);
        this.displayPaginatedLeaderboard();
    }

    /**
     * Affiche le classement avec pagination.
     */
    displayPaginatedLeaderboard() {
        const start = (this.currentPage - 1) * this.rowsPerPage;
        const pageData = this.leaderboard.slice(start, start + this.rowsPerPage);

        this.view.displayLeaderboard(pageData);

        const totalPages = Math.ceil(this.leaderboard.length / this.rowsPerPage);
        this.view.displayPagination(
            this.currentPage,
            totalPages,
            () => { this.currentPage--; this.displayPaginatedLeaderboard(); },
            () => { this.currentPage++; this.displayPaginatedLeaderboard(); }
        );
    }
}
