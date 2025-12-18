import StartView from "../View/StartView.js";
import AppController from "./AppController.js";

/**
 * Contrôleur pour la sélection du mode de jeu.
 * Gère les clics sur les boutons de mode (Solo, 2 joueurs, 4 joueurs).
 */
export default class StartController {
  constructor() {
    this.view = new StartView();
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
    this.view.onStartSoloClick(() => this.handleStartGame('SOLO'));
    this.view.onStart2PlayersClick(() => this.handleStartGame('TWO_PLAYERS'));
    this.view.onStart4PlayersClick(() => this.handleStartGame('FOUR_PLAYERS'));
    this.view.onBackClick(() => this.appController.showHome());
  }

  /**
   * Affiche la vue de sélection du mode.
   */
  show() {
    this.view.show();
  }

  /**
   * Cache la vue de sélection du mode.
   */
  hide() {
    this.view.hide();
  }

  /**
   * Rejoint la file d'attente pour le mode de jeu sélectionné.
   * @param {string} gameMode - Mode de jeu (SOLO, TWO_PLAYERS, FOUR_PLAYERS)
   */
  handleStartGame(gameMode) {
    this.hide();
    this.appController.setGameMode(gameMode);
    const ws = this.appController.ws;
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: 'JOIN_QUEUE', gameMode }));
    }
  }
}
