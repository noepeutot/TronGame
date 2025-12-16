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
        this.currentTab = 'classement';     // Onglet par défaut
        this.fullHistory = [];              // Historique complet des parties
        this.history = [];                  // Historique filtré par mode
        this.historyMode = 'SOLO';          // Mode de filtrage de l'historique
        this.historyPage = 1;               // Page courante de l'historique
        this.historyRowsPerPage = 10;      // Lignes par page pour l'historique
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

        // Gestionnaire du changement d'onglet
        this.view.onTabChange((tab) => this.handleTabChange(tab));

        // Gestionnaire du changement de mode d'historique
        this.view.onHistoryModeChange((mode) => this.handleHistoryModeChange(mode));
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
     * Gère le changement d'onglet.
     * @param {string} tab - Onglet sélectionné (classement ou historique)
     */
    handleTabChange(tab) {
        this.currentTab = tab;
        
        if (tab === 'classement') {
            this.view.showClassementSection();
        } else if (tab === 'historique') {
            this.view.showHistoriqueSection();
            // Toujours recharger l'historique pour avoir les dernières parties
            this.appController.requestPlayerHistory();
        }
    }

    /**
     * Réinitialise l'historique pour forcer le rechargement.
     */
    resetHistory() {
        this.fullHistory = [];
        this.history = [];
        this.historyPage = 1;
    }

    /**
     * Gère le changement de mode de filtrage de l'historique.
     * @param {string} mode - Mode sélectionné (SOLO, TWO_PLAYERS, FOUR_PLAYERS, ALL)
     */
    handleHistoryModeChange(mode) {
        this.historyMode = mode;
        this.filterHistory();
        this.historyPage = 1;
        this.displayPaginatedHistory();
    }

    /**
     * Filtre l'historique selon le mode sélectionné.
     */
    filterHistory() {
        this.history = this.fullHistory.filter(game => game.gameMode === this.historyMode);
    }

    /**
     * Affiche la vue du classement.
     */
    show() {
        this.view.show();
        // Afficher la section par défaut
        if (this.currentTab === 'classement') {
            this.view.showClassementSection();
        } else {
            this.view.showHistoriqueSection();
        }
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
        this.view.displayPlayerRank(playerRank, this.currentMode);
        this.displayPaginatedLeaderboard();
    }

    /**
     * Affiche le classement avec pagination.
     */
    displayPaginatedLeaderboard() {
        const start = (this.currentPage - 1) * this.rowsPerPage;
        const pageData = this.leaderboard.slice(start, start + this.rowsPerPage);

        this.view.displayLeaderboard(pageData, this.currentMode);

        const totalPages = Math.ceil(this.leaderboard.length / this.rowsPerPage);
        this.view.displayPagination(
            this.currentPage,
            totalPages,
            () => { this.currentPage--; this.displayPaginatedLeaderboard(); },
            () => { this.currentPage++; this.displayPaginatedLeaderboard(); }
        );
    }

    /**
     * Gère le changement de mode de filtrage de l'historique.
     * @param {string} mode - Mode sélectionné (SOLO, TWO_PLAYERS, FOUR_PLAYERS, ALL)
     */
    handleHistoryModeChange(mode) {
        this.historyMode = mode;
        this.filterHistory();
        this.historyPage = 1;
        this.displayPaginatedHistory();
    }

    /**
     * Filtre l'historique selon le mode sélectionné.
     */
    filterHistory() {
        if (this.historyMode === 'ALL') {
            this.history = this.fullHistory;
        } else {
            this.history = this.fullHistory.filter(game => game.gameMode === this.historyMode);
        }
    }

    /**
     * Met à jour l'historique des parties.
     * @param {Array} historyData - Données de l'historique
     */
    updateHistory(historyData) {
        this.fullHistory = historyData;
        this.filterHistory();
        this.historyPage = 1;
        this.displayPaginatedHistory();
    }

    /**
     * Affiche l'historique avec pagination.
     */
    displayPaginatedHistory() {
        const start = (this.historyPage - 1) * this.historyRowsPerPage;
        const pageData = this.history.slice(start, start + this.historyRowsPerPage);

        this.view.displayHistory(pageData, this.historyMode);

        const totalPages = Math.ceil(this.history.length / this.historyRowsPerPage);
        this.view.displayHistoryPagination(
            this.historyPage,
            totalPages,
            () => { this.historyPage--; this.displayPaginatedHistory(); },
            () => { this.historyPage++; this.displayPaginatedHistory(); }
        );
    }
}
