import StartView from "../View/StartView.js";
import GameController from "./GameController.js";

export default class StartController {
  constructor(appController) {
    this.appController = appController;
    this.view = new StartView();
    this.setupEventHandlers();
  }

  setupEventHandlers() {
    this.view.onStartSoloClick(() => this.handleStartGame('SOLO'));
    this.view.onStart2PlayersClick(() => this.handleStartGame('TWO_PLAYERS'));
    this.view.onStart4PlayersClick(() => this.handleStartGame('FOUR_PLAYERS'));
  }

  show() {
    this.view.show();
  }

  hide() {
    this.view.hide();
  }

  handleStartGame(gameMode) {
    this.hide();
    // Rejoindre la file d'attente avec le mode de jeu
    if (this.appController.ws && this.appController.ws.readyState === WebSocket.OPEN) {
      console.log(`Envoi de JOIN_QUEUE avec le mode: ${gameMode}`);
      this.appController.ws.send(JSON.stringify({
        type: 'JOIN_QUEUE',
        gameMode: gameMode
      }));
    } else {
      console.warn("WebSocket non connecté");
    }
  }
}

