/**
 * Classe représentant la vue du menu de démarrage.
 */
export default class StartView {
    constructor() {
        this.container = document.getElementById('view-start');
        this.startSoloBtn = document.getElementById('startSoloBtn');
        this.start2PlayersBtn = document.getElementById('start2PlayersBtn');
        this.start4PlayersBtn = document.getElementById('start4PlayersBtn');
        this.backBtn = document.getElementById('btnBackFromStart');
    }

    /**
     * Affiche la vue du menu de démarrage.
     */
    show() {
        this.container.classList.remove('hidden');
        this.container.classList.add('active');
    }

    /**
     * Cache la vue du menu de démarrage.
     */
    hide() {
        this.container.classList.add('hidden');
        this.container.classList.remove('active');
    }

    /**
     * Définit le gestionnaire d'événement pour le clic sur le bouton "Solo".
     * @param {Function} callback Fonction à appeler lors du clic
     */
    onStartSoloClick(callback) {
        this.startSoloBtn.addEventListener('click', callback);
    }

    /**
     * Définit le gestionnaire d'événement pour le clic sur le bouton "2 joueurs".
     * @param {Function} callback Fonction à appeler lors du clic
     */
    onStart2PlayersClick(callback) {
        this.start2PlayersBtn.addEventListener('click', callback);
    }

    /**
     * Définit le gestionnaire d'événement pour le clic sur le bouton "4 joueurs".
     * @param {Function} callback Fonction à appeler lors du clic
     */
    onStart4PlayersClick(callback) {
        this.start4PlayersBtn.addEventListener('click', callback);
    }

    /**
     * Définit le gestionnaire d'événement pour le clic sur le bouton "Retour".
     * @param {Function} callback Fonction à appeler lors du clic
     */
    onBackClick(callback) {
        this.backBtn.addEventListener('click', callback);
    }
}
