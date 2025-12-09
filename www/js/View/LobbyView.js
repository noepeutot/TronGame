/**
 * Vue de la salle d'attente (lobby).
 * Affiche l'animation de recherche et permet de quitter la file.
 */
export default class LobbyView {
    constructor() {
        this.container = document.getElementById('view-lobby');
        this.btnLeaveQueue = document.getElementById('btnLeaveQueue');
    }

    /**
     * Affiche la vue du lobby.
     */
    show() {
        this.container.classList.remove('hidden');
        this.container.classList.add('active');
    }

    /**
     * Cache la vue du lobby.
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
