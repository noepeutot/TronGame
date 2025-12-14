/**
 * Contrôleur pour la gestion de l'écran de fin de partie.
 * Gère les actions de rejouer ou de retourner au menu principal.
 */
export default class EndGameController {
  /**
   * Crée le contrôleur de fin de partie.
   * @param {AppController} appController - Référence vers le contrôleur principal
   * @param {EndGameView} view - Vue de l'écran de fin de partie
   */
  constructor(appController, view) {
    this.appController = appController;
    this.view = view;

    this.view.bindButtons(
      () => this.handleReplay(),
      () => this.handleBackToMenu()
    );
  }

  /**
   * Affiche l'écran de fin de partie avec les données reçues.
   * @param {Object} data - Données de fin de partie {ranking, duration}
   */
  show(data) {
    const mode = this.appController.getGameMode() || data.gameMode;
    this.view.show(data, mode);
  }

  /**
   * Gère le clic sur le bouton "Rejouer".
   * Nettoie la partie actuelle et rejoint une nouvelle queue.
   */
  handleReplay() {
    const mode = this.appController.getGameMode();

    if (!mode) {
      console.error("Impossible de rejouer : pas de gameMode détecté");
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
