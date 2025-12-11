import QueueView from "../View/QueueView.js";

/**
 * Contrôleur pour la file d'attente (queue).
 * Gère l'affichage de la file d'attente et la possibilité de la quitter.
 */
export default class QueueController {
    /**
     * @param {AppController} appController - Référence vers le contrôleur principal
     */
    constructor(appController) {
        this.appController = appController;
        this.view = new QueueView();
        this.setupEventHandlers();
    }

    /**
     * Configure les gestionnaires d'événements de la vue.
     */
    setupEventHandlers() {
        this.view.onLeaveQueueClick(() => this.handleLeaveQueue());
    }

    /**
     * Affiche la vue de la file d'attente.
     */
    show() {
        this.view.show();
    }

    /**
     * Cache la vue de la file d'attente.
     */
    hide() {
        this.view.hide();
    }

    /**
     * Quitte la file d'attente et retourne à l'accueil.
     */
    handleLeaveQueue() {
        this.appController.sendMessage({ type: "LEAVE_QUEUE" });
        this.appController.showHome();
    }
}
