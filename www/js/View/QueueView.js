/**
 * Vue de la file d'attente (queue).
 * Affiche l'animation de recherche et permet de quitter la file.
 */
export default class QueueView {
    constructor() {
        this.container = document.getElementById('view-queue');
        this.btnLeaveQueue = document.getElementById('btnLeaveQueue');
    }

    /**
     * Affiche la vue de la queue.
     */
    show() {
        this.container.classList.remove('hidden');
        this.container.classList.add('active');
    }

    /**
     * Cache la vue de la queue.
     */
    hide() {
        this.container.classList.add('hidden');
        this.container.classList.remove('active');
    }

    /**
     * Définit le gestionnaire pour le clic sur "Quitter la file".
     * @param {Function} callback - Fonction à appeler
     */
    onLeaveQueueClick(callback) {
        this.btnLeaveQueue.addEventListener('click', callback);
    }
}
