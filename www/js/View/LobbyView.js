/**
 * Classe représentant la vue de la salle d'attente.
 */
export default class LobbyView {
    constructor() {
        this.container = document.getElementById('view-lobby');
    }

    /**
     * Affiche la vue du salon d'attente.
     */
    show() {
        this.container.classList.remove('hidden');
        this.container.classList.add('active');
    }

    /**
     * Cache la vue du salon d'attente.
     */
    hide() {
        this.container.classList.add('hidden');
        this.container.classList.remove('active');
    }
}
