const Game = require("../entities/Game.js");
const AuthManager = require("./AuthManager.js");
const RematchManager = require("./RematchManager.js");

/**
 * Gestionnaire des parties de jeu.
 * Gère la création, le démarrage et le suivi des parties en cours.
 * Implémenté en singleton pour un accès global.
 */
class GameManager {
  constructor() {
    this.games = new Map();           // gameId -> Game
    this.playerToGame = new Map();    // pseudo -> gameId
    this.nextGameId = 1;
    this.GRID_SIZE = 50;              // Taille grille par défaut
    this.START_DELAY = 3000;          // Délai avant démarrage (ms)
  }

  /**
   * Récupère l'instance unique de GameManager.
   * @returns {GameManager} Instance singleton
   */
  static getInstance() {
    if (!GameManager.instance) {
      GameManager.instance = new GameManager();
    }
    return GameManager.instance;
  }

  /**
   * Récupère l'instance d'AuthManager.
   * @returns {AuthManager} Instance singleton
   */
  get authManager() {
    return AuthManager.getInstance();
  }

  /**
   * Récupère l'instance de RematchManager.
   * @returns {RematchManager} Instance singleton
   */
  get rematchManager() {
    return RematchManager.getInstance();
  }

  /**
   * Récupère l'instance de QueueManager (lazy require pour éviter la dépendance circulaire).
   * @returns {QueueManager} Instance singleton
   */
  get queueManager() {
    const QueueManager = require("./QueueManager.js");
    return QueueManager.getInstance();
  }

  /**
   * Crée une nouvelle partie avec les joueurs fournis.
   * @param {Array} players - Joueurs [{pseudo, connection}]
   * @param {string} gameMode - Mode de jeu
   * @returns {string} ID de la partie créée
   */
  createGame(players, gameMode) {
    const gameId = "game_" + this.nextGameId++;

    // Créer la partie
    const game = new Game(gameId, players, gameMode, this.GRID_SIZE);
    this.games.set(gameId, game);

    // Associer les joueurs à la partie
    players.forEach(player => {
      this.playerToGame.set(player.pseudo, gameId);
    });

    console.log("[GameManager] Partie " + gameId + " (" + gameMode + ") créée");

    // Notifier et démarrer après le délai
    const startTime = Date.now() + this.START_DELAY;
    this.notifyGameStarting(game, startTime);

    setTimeout(() => {
      if (this.games.has(gameId)) game.start();
    }, this.START_DELAY);

    return gameId;
  }

  /**
   * Notifie les joueurs que la partie va commencer.
   * @param {Game} game - Partie
   * @param {number} startTime - Timestamp de démarrage
   */
  notifyGameStarting(game, startTime) {
    const message = {
      type: "GAME_STARTING",
      data: {
        gameId: game.gameId,
        gameMode: game.gameMode,  // Mode de jeu pour le rematch
        startDelay: this.START_DELAY,  // Temps restant en ms
        gridSize: game.gridSize,
        tickRate: game.tickRate,
        players: game.players.map(p => ({
          pseudo: p.pseudo,
          color: p.color,
          position: p.position,
          direction: p.direction
        }))
      }
    };

    game.players.forEach(player => {
      try {
        player.connection.sendUTF(JSON.stringify(message));
      } catch (error) {
        console.error("[GameManager] Erreur notification à " + player.pseudo);
      }
    });
  }

  /**
   * Change la direction d'un joueur.
   * @param {string} pseudo - Pseudo du joueur
   * @param {string} direction - Nouvelle direction
   * @returns {boolean} Succès
   */
  changePlayerDirection(pseudo, direction) {
    const gameId = this.playerToGame.get(pseudo);
    if (!gameId) return false;

    const game = this.games.get(gameId);
    if (!game) return false;

    return game.changePlayerDirection(pseudo, direction);
  }

  /**
   * Gère une requête de changement de direction.
   * @param {Object} connection - Connexion WebSocket
   * @param {string} direction - Direction demandée
   */
  handleChangeDirection(connection, direction) {
    const pseudo = this.authManager.getPlayerPseudo(connection);

    if (!pseudo) {
      connection.sendUTF(JSON.stringify({
        type: "CHANGE_DIRECTION_ERROR",
        data: { message: "Non connecté." }
      }));
      return;
    }

    // Valider la direction
    const validDirections = ["UP", "DOWN", "LEFT", "RIGHT"];
    if (!direction || !validDirections.includes(direction)) {
      connection.sendUTF(JSON.stringify({
        type: "CHANGE_DIRECTION_ERROR",
        data: { message: "Direction invalide." }
      }));
      return;
    }

    const success = this.changePlayerDirection(pseudo, direction);
    if (!success) {
      connection.sendUTF(JSON.stringify({
        type: "CHANGE_DIRECTION_ERROR",
        data: { message: "Impossible de changer de direction." }
      }));
    }
  }

  /**
   * Gère la déconnexion d'un joueur.
   * @param {string} pseudo - Pseudo du joueur déconnecté
   */
  handlePlayerDisconnect(pseudo) {
    const gameId = this.playerToGame.get(pseudo);

    if (gameId) {
      const game = this.games.get(gameId);
      if (game) game.handlePlayerDisconnect(pseudo);
      this.playerToGame.delete(pseudo);
    }

    // Retirer le joueur des salles de rematch
    this.rematchManager.cancelRematch(pseudo);
    this.rematchManager.removePlayerFromAll(pseudo);
  }

  /**
   * Crée une salle de rematch après la fin d'une partie.
   * @param {string} gameId - ID de la partie terminée
   * @param {string} gameMode - Mode de jeu
   * @param {Array} players - Joueurs [{pseudo, connection}]
   */
  createRematchRoom(gameId, gameMode, players) {
    // Callback appelé à la fin du timeout de 10 secondes
    const onTimeout = (result) => {
      if (result.incomplete) {
        // Rematch incomplet, envoyer les joueurs prêts en queue
        console.log("[GameManager] Rematch incomplet, envoi de " + result.players.length + " joueurs en queue " + result.gameMode);

        if (this.queueManager) {
          result.players.forEach(player => {
            this.queueManager.addPlayerToQueue(player.pseudo, player.connection, result.gameMode);
          });

          // Vérifier si on peut créer une partie avec la queue
          const gameData = this.queueManager.checkAndCreateGame(result.gameMode);
          if (gameData) {
            this.createGame(gameData.players, gameData.gameMode);
          }
        } else {
          console.error('[GameManager] QueueManager non défini pour le rematch incomplet');
        }
      } else {
        // Rematch complet, créer la partie
        console.log("[GameManager] Rematch complet, création de la partie " + result.gameMode);
        this.createGame(result.players, result.gameMode);
      }
    };

    this.rematchManager.createRematchRoom(gameId, gameMode, players, onTimeout);
  }

  /**
   * Traite une demande de rematch.
   * @param {string} pseudo - Pseudo du joueur
   * @param {string} gameId - ID de la partie
   * @param {Object} connection - Connexion WebSocket
   * @param {string} gameMode - Mode de jeu pour la queue si expiré
   * @returns {Object|null} Données de partie si tous prêts, null sinon
   */
  handleRematchRequest(pseudo, gameId, connection, gameMode) {
    const result = this.rematchManager.handleRematchRequest(pseudo, gameId, connection);

    // Si le timeout est expiré, envoyer directement en queue
    if (result && result.type === "REMATCH_EXPIRED") {
      console.log("[GameManager] Rematch expiré pour " + pseudo + ", envoi en queue " + gameMode);
      this.queueManager.addPlayerToQueue(pseudo, connection, gameMode);
      connection.sendUTF(JSON.stringify({ type: "JOIN_QUEUE_SUCCESS" }));

      // Vérifier si on peut créer une partie avec la queue
      const queueResult = this.queueManager.checkAndCreateGame(gameMode);
      if (queueResult) {
        this.createGame(queueResult.players, queueResult.gameMode);
      }
      return null;
    }

    // Si c'est une erreur, l'envoyer au joueur
    if (result && result.type === "REMATCH_ERROR") {
      connection.sendUTF(JSON.stringify(result));
      return null;
    }

    // Si result contient players, tous les joueurs sont prêts
    return result;
  }

  /**
   * Annule la participation d'un joueur au rematch (retour menu).
   * @param {string} pseudo - Pseudo du joueur
   * @param {string} gameId - ID de la partie
   */
  handleCancelRematch(pseudo, gameId) {
    this.rematchManager.cancelRematch(gameId, pseudo);
  }

  /**
   * Nettoie une partie terminée.
   * @param {string} gameId - ID de la partie
   */
  cleanupGame(gameId) {
    const game = this.games.get(gameId);

    if (game) {
      game.players.forEach(p => this.playerToGame.delete(p.pseudo));
      this.games.delete(gameId);
      console.log("[GameManager] Partie " + gameId + " nettoyée");
    }
  }

  /**
   * Vérifie si un joueur est dans une partie.
   * @param {string} pseudo - Pseudo du joueur
   * @returns {boolean} true si en partie
   */
  isPlayerInGame(pseudo) {
    return this.playerToGame.has(pseudo);
  }
}

module.exports = GameManager;