import EndGameView from "../View/EndGameView.js";
import AppController from "./AppController.js";

/**
 * Contrôleur pour la gestion de l'écran de fin de partie.
 * Gère les actions de rejouer ou de retourner au menu principal.
 */
export default class EndGameController {
  constructor() {
    this.view = new EndGameView();
    this.currentGameData = null; // Stocke les données de la partie terminée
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
   * Affiche l'écran de fin de partie avec les données reçues.
   * @param {Object} data - Données de fin de partie {ranking, duration, gameId, gameMode}
   */
  show(data) {
    this.currentGameData = data; // Stocker les données pour le rematch
    const mode = this.appController.getGameMode() || data.gameMode;
    this.view.show(data, mode);

    // Masquer le statut de rematch initialement
    this.view.hideRematchStatus();
  }

  /**
   * Cache la vue de fin de partie.
   */
  hide() {
    this.view.hide();
  }

  /**
   * Gère le clic sur le bouton "Rejouer".
   * En mode multijoueur, demande un rematch avec les mêmes joueurs.
   * En mode solo, rejoint directement une nouvelle queue.
   */
  handleReplay() {
    const mode = this.appController.getGameMode();

    if (!mode) {
      console.error("[EndGameController] Impossible de rejouer : pas de gameMode détecté");
      return;
    }

    // En mode SOLO, rejoindre directement la queue
    if (mode === 'SOLO') {
      this.appController.cleanGame();
      this.appController.sendMessage({ type: "JOIN_QUEUE", gameMode: mode });
      return;
    }

    // En mode multijoueur, demander un rematch
    const gameId = this.currentGameData?.gameId;

    if (!gameId) {
      console.error("Impossible de demander un rematch : pas de gameId");
      // Fallback: rejoindre la queue normale
      this.appController.cleanGame();
      this.appController.sendMessage({ type: "JOIN_QUEUE", gameMode: mode });
      return;
    }

    // Envoyer la demande de rematch (avec gameMode pour fallback en queue si expiré)
    this.appController.sendMessage({
      type: "REQUEST_REMATCH",
      gameId: gameId,
      gameMode: mode
    });

    // Afficher le message d'attente
    this.view.showRematchWaiting();
  }

  /**
   * Met à jour l'affichage du statut de rematch.
   * @param {Object} data - {ready, total, players, remainingTime}
   */
  updateRematchStatus(data) {
    this.view.updateRematchStatus(data.ready, data.total, data.players);
  }

  /**
   * Initialise le timer de rematch.
   * @param {Object} data - {remainingTime}
   */
  startRematchTimer(data) {
    // Calculer le endTime local basé sur le temps restant envoyé par le serveur
    const localEndTime = Date.now() + data.remainingTime;
    this.view.showRematchTimer(localEndTime);
  }

  /**
   * Gère l'annulation du rematch.
   */
  handleRematchCancelled() {
    this.view.showRematchCancelled();

    // Le serveur a déjà ajouté le joueur en queue, afficher juste la vue de queue après 2 secondes
    setTimeout(() => {
      const mode = this.appController.getGameMode();
      if (mode && mode !== 'SOLO') {
        this.view.hide();
        this.appController.showQueue();
      } else if (mode === 'SOLO') {
        this.appController.cleanGame();
        this.appController.showQueue();
      }
    }, 2000);
  }

  /**
   * Affiche une erreur de rematch.
   * @param {string} message - Message d'erreur
   */
  showRematchError(message) {
    this.view.showRematchError(message);

    // Retourner à la queue normale après 2 secondes
    setTimeout(() => {
      const mode = this.appController.getGameMode();
      if (mode && mode !== 'SOLO') {
        // Nettoyer et afficher le lobby
        this.view.hide();
        this.appController.navigate('lobby');
        this.appController.sendMessage({ type: "JOIN_QUEUE", gameMode: mode });
      } else if (mode === 'SOLO') {
        this.appController.cleanGame();
        this.appController.sendMessage({ type: "JOIN_QUEUE", gameMode: mode });
      }
    }, 2000);
  }

  /**
   * Gère le clic sur le bouton "Retour au menu".
   * Nettoie la partie et retourne à l'accueil.
   */
  handleBackToMenu() {
    // Notifier le serveur qu'on annule le rematch (s'il y en a un en cours)
    if (this.currentGameData?.gameId) {
      this.appController.sendMessage({
        type: "CANCEL_REMATCH",
        gameId: this.currentGameData.gameId
      });
    }

    this.currentGameData = null;
    this.appController.cleanGame();
    this.appController.resetGameMode();
    this.appController.goToHome();
  }
}
