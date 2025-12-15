const Game = require("../entities/Game.js");
const AuthManager = require("./AuthManager.js");

const authManager = AuthManager.getInstance();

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
   * Crée une nouvelle partie avec les joueurs fournis.
   * @param {Array} players - Joueurs [{pseudo, connection}]
   * @param {string} gameMode - Mode de jeu
   * @returns {string} ID de la partie créée
   */
  createGame(players, gameMode) {
    const gameId = `game_${this.nextGameId++}`;

    // Créer la partie
    const game = new Game(gameId, players, gameMode, this.GRID_SIZE, this);
    this.games.set(gameId, game);

    // Associer les joueurs à la partie
    players.forEach(player => {
      this.playerToGame.set(player.pseudo, gameId);
    });

    console.log(`[GameManager] Partie ${gameId} (${gameMode}) créée`);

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
        startTime,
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
        console.error(`[GameManager] Erreur notification à ${player.pseudo}`);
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
    const pseudo = authManager.getPlayerPseudo(connection);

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
      console.log(`[GameManager] Partie ${gameId} nettoyée`);
    }
  }

  /**
   * Récupère les données d'une partie pour sauvegarde en BD.
   * Inclut le gameMode pour les statistiques par mode.
   * @param {string} gameId - ID de la partie
   * @returns {Object|null} Données pour MongoDB {players, duration, gameMode}
   */
  getGameDataForDB(gameId) {
    const game = this.games.get(gameId);
    if (!game || game.state !== "FINISHED") return null;

    const sortedPlayers = [...game.players].sort((a, b) => b.score - a.score);
    return {
      gameMode: game.gameMode,
      players: sortedPlayers.map(p => ({
        pseudo: p.pseudo,
        score: p.score,
        winner: p.winner || false
      })),
      duration: Math.floor((game.endTime - game.startTime) / 1000)
    };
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