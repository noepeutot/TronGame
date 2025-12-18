/**
 * Classe représentant la vue du classement des joueurs.
 * Gère l'affichage du classement avec filtrage par mode de jeu via boutons.
 */
export default class LeaderboardView {
    constructor() {
        this.container = document.getElementById('view-classement');
        this.playerRankBody = document.getElementById('playerRankBody');
        this.classementBody = document.getElementById('classementBody');
        this.paginationControls = document.getElementById('paginationControls');
        this.btnRetour = document.getElementById('btnRetourAccueil');
        this.modeButtons = document.getElementById('leaderboardModeButtons');
        this.playerRankTable = this.playerRankBody?.closest('table');
        this.classementTable = this.classementBody?.closest('table');
        this.currentMode = null;

        // Onglets et sections
        this.tabClassement = document.getElementById('tabClassement');
        this.tabHistorique = document.getElementById('tabHistorique');
        this.sectionClassement = document.getElementById('sectionClassement');
        this.sectionHistorique = document.getElementById('sectionHistorique');
        this.historyBody = document.getElementById('historyBody');
        this.historyPaginationControls = document.getElementById('historyPaginationControls');
        this.historyTableHeader = document.getElementById('historyTableHeader');
        this.historyModeButtons = document.getElementById('historyModeButtons');
    }

    /**
     * Affiche la vue du classement des joueurs.
     */
    show() {
        this.container.classList.remove('hidden');
        this.container.classList.add('active');
    }

    /**
     * Cache la vue du classement des joueurs.
     */
    hide() {
        this.container.classList.add('hidden');
        this.container.classList.remove('active');
    }

    /**
     * Récupère le mode de jeu sélectionné (bouton actif).
     * @returns {string} Mode sélectionné (SOLO, TWO_PLAYERS, FOUR_PLAYERS)
     */
    getSelectedMode() {
        const activeBtn = this.modeButtons?.querySelector('.btn-mode.active');
        return activeBtn?.dataset.mode || 'FOUR_PLAYERS';
    }

    /**
     * Définit le gestionnaire d'événement pour les boutons de mode.
     * @param {Function} callback - Fonction appelée avec le nouveau mode
     */
    onModeChange(callback) {
        if (!this.modeButtons) return;

        // Ajouter un listener à chaque bouton
        this.modeButtons.querySelectorAll('.btn-mode').forEach(btn => {
            btn.addEventListener('click', () => {
                // Retirer la classe active de tous les boutons
                this.modeButtons.querySelectorAll('.btn-mode').forEach(b => {
                    b.classList.remove('active');
                });
                // Ajouter la classe active au bouton cliqué
                btn.classList.add('active');
                // Appeler le callback avec le mode
                callback(btn.dataset.mode);
            });
        });
    }

    /**
     * Définit le gestionnaire d'événement pour les boutons de mode d'historique.
     * @param {Function} callback - Fonction appelée avec le nouveau mode
     */
    onHistoryModeChange(callback) {
        if (!this.historyModeButtons) return;

        this.historyModeButtons.querySelectorAll('.btn-mode').forEach(btn => {
            btn.addEventListener('click', () => {
                this.historyModeButtons.querySelectorAll('.btn-mode').forEach(b => {
                    b.classList.remove('active');
                });
                btn.classList.add('active');
                callback(btn.dataset.mode);
            });
        });
    }

    /**
     * Affiche le rang du joueur.
     * @param {Object} player - Informations du joueur {rank, pseudo, score, winrate}
     * @param {string} gameMode - Mode de jeu actuel
     */
    displayPlayerRank(player, gameMode = null) {
        if (gameMode) this.currentMode = gameMode;
        const isSolo = this.currentMode === 'SOLO';
        const colspan = isSolo ? 3 : 4;

        // Mettre à jour les en-têtes du tableau
        if (this.playerRankTable) {
            const thead = this.playerRankTable.querySelector('thead tr');
            if (thead) {
                thead.innerHTML =
                    '<th>Rang</th>' +
                    '<th>Joueur</th>' +
                    '<th>Score cumulé</th>' +
                    '<th>Score max</th>' +
                    (isSolo ? '' : '<th>% de victoires</th>');
            }
        }

        this.playerRankBody.innerHTML = player ?
            '<tr>' +
            '<td data-label="Rang">' + player.rank + '</td>' +
            '<td data-label="Joueur">' + player.pseudo + '</td>' +
            '<td data-label="Score">' + player.score + '</td>' +
            '<td data-label="Max">' + player.scoreMax + '</td>' +
            (isSolo ? '' : '<td data-label="Victoires">' + (player.winrate === '-' ? '-' : player.winrate + '%') + '</td>') +
            '</tr>'
            : '<tr><td colspan="' + colspan + '">Non classé</td></tr>';
    }

    /**
     * Affiche le classement des joueurs.
     * @param {Array<{rank: number, pseudo: string, score: number, winrate: number}>} players - Liste des joueurs
     * @param {string} gameMode - Mode de jeu actuel
     */
    displayLeaderboard(players, gameMode = null) {
        if (gameMode) this.currentMode = gameMode;
        const isSolo = this.currentMode === 'SOLO';

        // Mettre à jour les en-têtes du tableau
        if (this.classementTable) {
            const thead = this.classementTable.querySelector('thead tr');
            if (thead) {
                thead.innerHTML =
                    '<th>Rang</th>' +
                    '<th>Joueur</th>' +
                    '<th>Score cumulé</th>' +
                    '<th>Score max</th>' +
                    (isSolo ? '' : '<th>% de victoires</th>');
            }
        }

        this.classementBody.innerHTML = '';
        players.forEach(p => {
            this.classementBody.innerHTML +=
                '<tr>' +
                '<td data-label="Rang">' + p.rank + '</td>' +
                '<td data-label="Joueur">' + p.pseudo + '</td>' +
                '<td data-label="Score">' + p.score + '</td>' +
                '<td data-label="Max">' + p.scoreMax + '</td>' +
                (isSolo ? '' : '<td data-label="Victoires">' + (p.winrate === '-' ? '-' : p.winrate + '%') + '</td>') +
                '</tr>';
        });
    }

    /**
     * Affiche les contrôles de pagination.
     * @param {number} currentPage - Page actuelle
     * @param {number} totalPages - Nombre total de pages
     * @param {Function} onPrev - Fonction à appeler pour la page précédente
     * @param {Function} onNext - Fonction à appeler pour la page suivante
     */
    displayPagination(currentPage, totalPages, onPrev, onNext) {
        if (totalPages <= 1) {
            this.paginationControls.innerHTML = '';
            return;
        }

        this.paginationControls.innerHTML =
            '<button id="prevPage" ' + (currentPage === 1 ? 'disabled' : '') + '>◀</button>' +
            '<span>Page ' + currentPage + ' / ' + totalPages + '</span>' +
            '<button id="nextPage" ' + (currentPage === totalPages ? 'disabled' : '') + '>▶</button>';

        document.getElementById('prevPage').onclick = onPrev;
        document.getElementById('nextPage').onclick = onNext;
    }

    /**
     * Définit le gestionnaire d'événement pour le bouton retour.
     * @param {Function} callback - Fonction à appeler lors du clic
     */
    onBackClick(callback) {
        this.btnRetour.addEventListener('click', callback);
    }

    /**
     * Définit le gestionnaire d'événement pour les onglets.
     * @param {Function} callback - Fonction appelée avec le nom de l'onglet
     */
    onTabChange(callback) {
        if (!this.tabClassement || !this.tabHistorique) return;

        const tabs = [this.tabClassement, this.tabHistorique];

        tabs.forEach(btn => {
            btn.addEventListener('click', () => {
                // Retirer la classe active de tous les onglets
                tabs.forEach(b => b.classList.remove('active'));
                // Ajouter la classe active à l'onglet cliqué
                btn.classList.add('active');
                // Appeler le callback avec l'onglet
                callback(btn.dataset.tab);
            });
        });
    }

    /**
     * Affiche la section classement et masque l'historique.
     */
    showClassementSection() {
        this.sectionClassement?.classList.remove('hidden');
        this.sectionHistorique?.classList.add('hidden');
    }

    /**
     * Affiche la section historique et masque le classement.
     */
    showHistoriqueSection() {
        this.sectionClassement?.classList.add('hidden');
        this.sectionHistorique?.classList.remove('hidden');
    }

    /**
     * Affiche l'historique des parties.
     * @param {Array} history - Liste des parties
     * @param {string} gameMode - Mode de jeu actuel
     */
    displayHistory(history, gameMode = 'FOUR_PLAYERS') {
        this.historyBody.innerHTML = '';

        // Déterminer le nombre maximum de joueurs selon le mode
        const maxPlayers = gameMode === 'SOLO' ? 1 : gameMode === 'TWO_PLAYERS' ? 2 : 4;

        // Mettre à jour les en-têtes du tableau
        if (this.historyTableHeader) {
            let headers = '<th class="rotated-header"><div>Date</div></th>';

            if (gameMode === 'SOLO') {
                headers += '<th class="rotated-header"><div>Score</div></th>';
            } else {
                for (let i = 1; i <= maxPlayers; i++) {
                    headers += '<th class="rotated-header"><div>Joueur ' + i + '</div></th><th class="rotated-header"><div>Score ' + i + '</div></th>';
                }
                headers += '<th class="rotated-header"><div>Gagnant</div></th>';
            }

            this.historyTableHeader.innerHTML = headers;
        }

        if (!history || history.length === 0) {
            const colspan = gameMode === 'SOLO' ? 2 : (maxPlayers * 2 + 2);
            this.historyBody.innerHTML = '<tr><td colspan="' + colspan + '" style="text-align: center;">Aucune partie jouée</td></tr>';
            return;
        }

        history.forEach(game => {
            const date = new Date(game.date).toLocaleDateString('fr-FR', {
                day: '2-digit',
                month: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
            });

            let row = '<td data-label="Date">' + date + '</td>';

            if (game.gameMode === 'SOLO') {
                // Mode SOLO : afficher juste le score
                row += '<td data-label="Score">' + game.score + '</td>';
            } else {
                // Mode MULTI : afficher chaque joueur dans sa colonne
                let winner = null;
                for (let i = 0; i < maxPlayers; i++) {
                    if (i < game.players.length) {
                        const player = game.players[i];
                        if (player.winner) winner = player.pseudo;
                        row += '<td data-label="Joueur ' + (i + 1) + '">' + player.pseudo + '</td><td data-label="Score ' + (i + 1) + '">' + player.score + '</td>';
                    } else {
                        // Cellules vides pour les parties avec moins de joueurs
                        row += '<td data-label="Joueur ' + (i + 1) + '">-</td><td data-label="Score ' + (i + 1) + '">-</td>';
                    }
                }
                // Ajouter la colonne gagnant
                row += '<td data-label="Gagnant">' + (winner || '-') + '</td>';
            }

            this.historyBody.innerHTML += '<tr>' + row + '</tr>';
        });
    }

    /**
     * Affiche les contrôles de pagination pour l'historique.
     * @param {number} currentPage - Page actuelle
     * @param {number} totalPages - Nombre total de pages
     * @param {Function} onPrev - Fonction à appeler pour la page précédente
     * @param {Function} onNext - Fonction à appeler pour la page suivante
     */
    displayHistoryPagination(currentPage, totalPages, onPrev, onNext) {
        if (totalPages <= 1) {
            this.historyPaginationControls.innerHTML = '';
            return;
        }

        this.historyPaginationControls.innerHTML =
            '<button id="prevHistoryPage" ' + (currentPage === 1 ? 'disabled' : '') + '>◀</button>' +
            '<span>Page ' + currentPage + ' / ' + totalPages + '</span>' +
            '<button id="nextHistoryPage" ' + (currentPage === totalPages ? 'disabled' : '') + '>▶</button>';

        document.getElementById('prevHistoryPage').onclick = onPrev;
        document.getElementById('nextHistoryPage').onclick = onNext;
    }
}
