const Game = require("./Game.js");

/**
 * Classe GameManager
 * Gère plusieurs parties de Tron en parallèle
 */
class GameManager {
  constructor() {
    // Map des parties en cours : gameId -> Game
    this.games = new Map();

    // Map des joueurs dans une partie : pseudo -> gameId
    this.playerToGame = new Map();

    // Compteur pour les IDs de partie
    this.nextGameId = 1;

    // Configuration
    this.GRID_SIZE = 50; // Taille de la grille par défaut
    this.COUNTDOWN_DURATION = 3; // Secondes avant le démarrage
  }

  /**
   * Crée une nouvelle partie avec les joueurs fournis
   * @param {Array} players - Tableau des joueurs {pseudo, connection}
   * @param {string} gameMode - Mode de jeu (SOLO, TWO_PLAYERS, FOUR_PLAYERS)
   * @returns {string} ID de la partie créée
   */
  createGame(players, gameMode) {
    // Générer un ID de partie unique
    const gameId = 'game_' + this.nextGameId++;

    // Créer la partie avec les joueurs fournis et le mode de jeu
    const game = new Game(gameId, players, gameMode, this.GRID_SIZE);
    this.games.set(gameId, game);

    // Associer chaque joueur à cette partie
    players.forEach(player => {
      this.playerToGame.set(player.pseudo, gameId);
    });

    console.log('[GameManager] Partie ' + gameId + ' (' + gameMode + ') créée avec ' + players.length + ' joueurs');

    // Notifier les joueurs que la partie commence
    this.notifyGameStarting(game);

    // Démarrer la partie après le décompte
    setTimeout(() => {
      if (this.games.has(gameId)) {
        game.start();
      }
    }, this.COUNTDOWN_DURATION * 1000);

    return gameId;
  }

  /**
   * Notifie les joueurs que la partie commence
   * @param {Game} game - Partie à notifier
   */
  notifyGameStarting(game) {
    const startingMessage = {
      type: "GAME_STARTING",
      data: {
        gridSize: game.gridSize,              // Taille de la grille
        countdown: this.COUNTDOWN_DURATION,   // Temps avant le démarrage
        tickRate: game.tickRate,              // Fréquence des mises à jour
        players: game.players.map(p => ({     // Pour chaque joueur : 
          pseudo: p.pseudo,                     // Pseudo du joueur
          color: p.color,                       // Couleur du joueur
          position: p.position,                 // Position initiale du joueur
          direction: p.direction                // Direction initiale du joueur
        }))
      }
    };

    // Envoyer la notification à tous les joueurs de la partie
    game.players.forEach(player => {
      try {
        player.connection.sendUTF(JSON.stringify(startingMessage));
      } catch (error) {
        console.error('[GameManager] Erreur notification démarrage à ' + player.pseudo + ':', error);
      }
    });
  }

  /**
   * Change la direction d'un joueur dans sa partie
   * @param {string} pseudo - Pseudo du joueur
   * @param {string} direction - Nouvelle direction (UP/DOWN/LEFT/RIGHT)
   * @returns {boolean} Succès ou échec
   */
  changePlayerDirection(pseudo, direction) {
    const gameId = this.playerToGame.get(pseudo);

    if (!gameId) {
      console.log('[GameManager] ' + pseudo + ' n\'est pas dans une partie');
      return false;
    }

    const game = this.games.get(gameId);
    if (!game) {
      console.log('[GameManager] Partie ' + gameId + ' introuvable');
      return false;
    }

    return game.changePlayerDirection(pseudo, direction);
  }

  /**
   * Gère le changement de direction d'un joueur
   * @param {object} connection - Connexion WebSocket
   * @param {object} authManager - Instance d'AuthManager
   * @param {string} direction - Nouvelle direction demandée
   */
  handleChangeDirection(connection, authManager, direction) {
    // Vérifier l'authentification
    const pseudo = authManager.getPseudo(connection);

    if (!pseudo) {
      connection.sendUTF(JSON.stringify({
        type: "CHANGE_DIRECTION_ERROR",
        data: {
          message: "Vous devez être connecté."
        }
      }));
      return;
    }

    // Vérifier que la direction est fournie
    if (!direction) {
      connection.sendUTF(JSON.stringify({
        type: "CHANGE_DIRECTION_ERROR",
        data: {
          message: "Direction manquante."
        }
      }));
      return;
    }

    // Valider la direction
    const validDirections = ["UP", "DOWN", "LEFT", "RIGHT"];
    if (!validDirections.includes(direction)) {
      connection.sendUTF(JSON.stringify({
        type: "CHANGE_DIRECTION_ERROR",
        data: {
          message: "Direction invalide."
        }
      }));
      return;
    }

    // Changer la direction
    const success = this.changePlayerDirection(pseudo, direction);

    if (!success) {
      connection.sendUTF(JSON.stringify({
        type: "CHANGE_DIRECTION_ERROR",
        data: {
          message: "Impossible de changer de direction."
        }
      }));
    }
  }

  /**
   * Gère la déconnexion d'un joueur
   * @param {string} pseudo - Pseudo du joueur déconnecté
   */
  handlePlayerDisconnect(pseudo) {
    // Trouver l'ID de la partie du joueur
    const gameId = this.playerToGame.get(pseudo);

    if (gameId) {
      // Trouver la partie
      const game = this.games.get(gameId);
      if (game) {
        // Gérer la déconnexion du joueur dans la partie
        game.handlePlayerDisconnect(pseudo);
      }

      // Retirer l'association
      this.playerToGame.delete(pseudo);
    }
  }

  /**
   * Nettoie une partie terminée
   * @param {string} gameId - ID de la partie à nettoyer
   */
  cleanupGame(gameId) {
    const game = this.games.get(gameId);

    if (game) {
      // Retirer tous les joueurs de la map playerToGame
      game.players.forEach(player => {
        this.playerToGame.delete(player.pseudo);
      });

      // Supprimer la partie
      this.games.delete(gameId);

      console.log('[GameManager] Partie ' + gameId + ' nettoyée');
    }
  }

  /**
   * Récupère les données d'une partie pour la sauvegarde en BD
   * @param {string} gameId - ID de la partie
   * @returns {object|null} Données de la partie pour MongoDB
   */
  getGameDataForDB(gameId) {
    const game = this.games.get(gameId);

    if (!game || game.state !== "FINISHED") {
      return null;
    }

    // Trier les joueurs par score
    const sortedPlayers = [...game.players].sort((a, b) => b.score - a.score);

    // Préparer les données pour MongoDB
    return {
      players: sortedPlayers.map(player => ({
        pseudo: player.pseudo,
        score: player.score,
        winner: player.winner || false
      })),
      duration: Math.floor((game.endTime - game.startTime) / 1000)
    };
  }

  /**
   * Vérifie si un joueur est dans une partie
   * @param {string} pseudo - Pseudo du joueur
   * @returns {boolean} true si le joueur est dans une partie, false sinon
   */
  isPlayerInGame(pseudo) {
    return this.playerToGame.has(pseudo);
  }

}

module.exports = GameManager;