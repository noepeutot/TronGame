/**
 * Classe représentant la vue du menu de démarrage.
 */
export default class StartView {
    constructor() {
        this.container = document.getElementById('view-start');
        this.startSingleBtn = document.getElementById('startSingleBtn');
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
    onStartSingleClick(callback) {
        this.startSingleBtn.addEventListener('click', callback);
    }
}
