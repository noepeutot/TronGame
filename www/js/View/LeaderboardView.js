/**
 * Classe représentant la vue du classement des joueurs.
 */
export default class LeaderboardView {
    constructor() {
        this.container = document.getElementById('view-classement');
        this.playerRankBody = document.getElementById('playerRankBody');
        this.classementBody = document.getElementById('classementBody');
        this.paginationControls = document.getElementById('paginationControls');
        this.btnRetour = document.getElementById('btnRetourAccueil');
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
     * Affiche le rang du joueur.
     * @param {Object} player Informations du joueur
     */
    displayPlayerRank(player) {
        this.playerRankBody.innerHTML = player ? `
            <tr>
                <td>${player.rank}</td>
                <td>${player.pseudo}</td>
                <td>${player.score}</td>
                <td>${player.winrate}</td>
            </tr>
        ` : '<tr><td colspan="4">Non classé</td></tr>';
    }

    /**
     * Affiche le classement des joueurs.
     * @param {Array} players Liste des joueurs
     */
    displayLeaderboard(players) {
        this.classementBody.innerHTML = '';
        players.forEach(p => {
            this.classementBody.innerHTML += `
                <tr>
                    <td>${p.rank}</td>
                    <td>${p.pseudo}</td>
                    <td>${p.score}</td>
                    <td>${p.winrate}</td>
                </tr>`;
        });
    }

    /**
     * Affiche les contrôles de pagination.
     * @param {number} currentPage Page actuelle
     * @param {number} totalPages Nombre total de pages
     * @param {Function} onPrev Fonction à appeler pour la page précédente
     * @param {Function} onNext Fonction à appeler pour la page suivante
     */
    displayPagination(currentPage, totalPages, onPrev, onNext) {
        if (totalPages <= 1) {
            this.paginationControls.innerHTML = '';
            return;
        }

        this.paginationControls.innerHTML = `
            <button id="prevPage" ${currentPage === 1 ? 'disabled' : ''}>◀</button>
            <span>Page ${currentPage} / ${totalPages}</span>
            <button id="nextPage" ${currentPage === totalPages ? 'disabled' : ''}>▶</button>
        `;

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
}
