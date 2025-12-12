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
    this.appController.restartGame(mode);
  }

  handleBackToMenu() {
    this.view.hide();
    this.appController.resetGameMode();
    this.appController.goToHome();
  }
  
  show(data) {
    // Priorité au mode déjà stocké dans AppController
    const mode = this.appController.getGameMode() || data.gameMode;
    this.view.show(data, mode);
    }
}
