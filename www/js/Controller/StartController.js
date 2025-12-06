import StartView from "../View/StartView.js";
import GameController from "./GameController.js";

export default class StartController {
  constructor(appController) {
    this.appController = appController;
    this.view = new StartView();
    this.setupEventHandlers();
  }

  setupEventHandlers() {
    this.view.onStartSingleClick(() => this.handleStartSingle());
  }

  show() {
    this.view.show();
  }

  hide() {
    this.view.hide();
  }

  handleStartSingle() {
    this.hide();
    // TODO: Implémenter le mode solo ou rediriger vers home
    // Pour l'instant, on navigue vers l'accueil
    this.appController.showHome();
  }
}

