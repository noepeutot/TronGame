import LeaderboardView from '../View/LeaderboardView.js';

/**
 * Contrôleur pour la gestion du classement des joueurs.
 * Gère l'affichage paginé du leaderboard.
 */
export default class LeaderboardController {
    /**
     * @param {AppController} appController - Référence vers le contrôleur principal
     */
    constructor(appController) {
        this.appController = appController;
        this.view = new LeaderboardView();
        this.leaderboard = [];
        this.currentPage = 1;
        this.rowsPerPage = 10;
        this.setupEventHandlers();
    }

    /**
     * Configure les gestionnaires d'événements de la vue.
     */
    setupEventHandlers() {
        this.view.onBackClick(() => this.appController.showHome());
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
     * Met à jour les données du classement depuis le serveur.
     * @param {Array} leaderboardData - Données du classement
     */
    updateLeaderboard(leaderboardData) {
        this.leaderboard = leaderboardData;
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
