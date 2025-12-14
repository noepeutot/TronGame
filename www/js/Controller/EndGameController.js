export default class EndGameController {
  constructor(appController, view) {
    this.appController = appController;
    this.view = view;

    this.view.bindButtons(
      () => this.handleReplay(),
      () => this.handleBackToMenu()
    );
  }

  handleReplay() {
    const mode = this.appController.getGameMode();

    if (!mode) {
      console.error("Impossible de rejouer : pas de gameMode détecté");
      return;
    }

    this.view.hide();
    this.appController.cleanGame();
    this.appController.resetGameMode();
    
    // Attendre un peu avant de relancer (temps de traitement serveur)
    setTimeout(() => {
      this.appController.setGameMode(mode);
      this.appController.sendMessage({ type: "JOIN_QUEUE", gameMode: mode });
    }, 300);
  }

  handleBackToMenu() {
    // Si une partie est en cours, la terminer
    if (this.appController.gameController) {
      this.appController.sendMessage({ type: "LEAVE_GAME" });
    }

    this.view.hide();
    this.appController.cleanGame();
    this.appController.resetGameMode();
    this.appController.goToHome();
  }

  show(data) {
    // Priorité au mode déjà stocké dans AppController
    const mode = this.appController.getGameMode() || data.gameMode;
    this.view.show(data, mode);
    }
}
