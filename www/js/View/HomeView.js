/**
 * Classe représentant la vue de l'écran d'accueil.
 */
export default class HomeView {
    constructor() {
        this.container = document.getElementById('view-accueil');
        this.playerNameDisplay = document.getElementById('playerNameDisplay');
        this.btnJouer = document.getElementById('btnJouer');
        this.btnClassement = document.getElementById('btnVoirClassement');
    }

    /**
     * Affiche la vue de l'écran d'accueil.
     */
    show() {
        this.container.classList.remove('hidden');
        this.container.classList.add('active');
    }

    /**
     * Cache la vue de l'écran d'accueil.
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
        this.playerNameDisplay.textContent = name;
    }

    /**
     * Définit le gestionnaire d'événement pour le clic sur le bouton "Jouer".
     * @param {Function} callback Fonction à appeler lors du clic
     */
    onPlayClick(callback) {
        this.btnJouer.addEventListener('click', callback);
    }

    /**
     * Définit le gestionnaire d'événement pour le clic sur le bouton "Voir Classement".
     * @param {Function} callback Fonction à appeler lors du clic
     */
    onLeaderboardClick(callback) {
        this.btnClassement.addEventListener('click', callback);
    }
}
