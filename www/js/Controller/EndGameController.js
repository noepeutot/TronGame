import EndGameView from "../View/EndGameView.js";
import AppController from "./AppController.js";

/**
 * Contrôleur pour la gestion de l'écran de fin de partie.
 * Gère les actions de rejouer ou de retourner au menu principal.
 */
export default class EndGameController {
  constructor() {
    this.view = new EndGameView();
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
    this.view.onReplayClick(() => this.handleReplay());
    this.view.onMenuClick(() => this.handleBackToMenu());
  }

  /**
   * Affiche la vue de fin de partie.
   */
  show(data) {
    const mode = this.appController.getGameMode() || data.gameMode;
    this.view.show(data, mode);
  }

  /**
   * Cache la vue de fin de partie.
   */
  hide() {
    this.view.hide();
  }

  /**
   * Gère le clic sur le bouton "Rejouer".
   * Nettoie la partie actuelle et rejoint une nouvelle queue.
   */
  handleReplay() {
    const mode = this.appController.getGameMode();

    if (!mode) {
      console.error("[EndGameController] Impossible de rejouer : pas de gameMode détecté");
      return;
    }

    this.appController.cleanGame();
    this.appController.sendMessage({ type: "JOIN_QUEUE", gameMode: mode });
  }

  /**
   * Gère le clic sur le bouton "Retour au menu".
   * Nettoie la partie et retourne à l'accueil.
   */
  handleBackToMenu() {
    this.appController.cleanGame();
    this.appController.resetGameMode();
    this.appController.goToHome();
  }
}
