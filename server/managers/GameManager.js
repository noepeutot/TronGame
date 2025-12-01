const Game = require("./Game.js");

/**
 * Classe GameManager
 * Gère plusieurs parties de Tron en parallèle
 */
class GameManager {
  constructor() {
    // Map des parties en cours : gameId -> Game
    this.games = new Map();
    
    // Map pour associer les joueurs à leur partie : pseudo -> gameId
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
   * @returns {string} ID de la partie créée
   */
  createGame(players) {
    // Générer un ID de partie unique
    const gameId = `game_${this.nextGameId++}`;
    
    // Créer la partie avec les joueurs fournis
    const game = new Game(gameId, players, this.GRID_SIZE);
    this.games.set(gameId, game);
    
    // Associer chaque joueur à cette partie
    players.forEach(player => {
      this.playerToGame.set(player.pseudo, gameId);
    });

    console.log(`[GameManager] Partie ${gameId} créée avec ${players.length} joueurs`);
    
    // Notifier les joueurs que la partie se prépare
    this.notifyGamePreparing(game);
    
    // Démarrer la partie après le décompte
    setTimeout(() => {
      if (this.games.has(gameId)) {
        game.start();
      }
    }, this.COUNTDOWN_DURATION * 1000);

    return gameId;
  }

  /**
   * Notifie les joueurs que la partie se prépare
   */
  notifyGamePreparing(game) {
    const prepMessage = {
      type: "GAME_PREPARING",
      message: `Partie trouvée ! Démarrage dans ${this.COUNTDOWN_DURATION} secondes...`,
      data: {
        gameId: game.gameId,
        gridSize: game.gridSize,
        countdown: this.COUNTDOWN_DURATION,
        players: game.players.map(p => ({
          pseudo: p.pseudo,
          index: p.index,
          color: p.color,
          position: p.position,
          direction: p.direction,
          alive: p.alive,
          score: p.score,
          kills: p.kills
        })),
        grid: game.grid
      }
    };

    // Envoyer la notification à tous les joueurs de la partie
    game.players.forEach(player => {
      try {
        player.connection.sendUTF(JSON.stringify(prepMessage));
      } catch (error) {
        console.error(`[GameManager] Erreur notification préparation à ${player.pseudo}:`, error);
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
      console.log(`[GameManager] ${pseudo} n'est pas dans une partie`);
      return false;
    }

    const game = this.games.get(gameId);
    if (!game) {
      console.log(`[GameManager] Partie ${gameId} introuvable`);
      return false;
    }

    return game.changePlayerDirection(pseudo, direction);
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
      
      console.log(`[GameManager] Partie ${gameId} nettoyée`);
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
   * @returns {boolean}
   */
  isPlayerInGame(pseudo) {
    return this.playerToGame.has(pseudo);
  }

  /**
   * Récupère le nombre de parties actives
   * @returns {number}
   */
  getActiveGamesCount() {
    return this.games.size;
  }

  /**
   * Récupère des statistiques sur les parties sur le serveur
   * @returns {object}
   */
  getStats() {
    const playingGames = Array.from(this.games.values()).filter(g => g.state === "PLAYING").length;
    const waitingGames = Array.from(this.games.values()).filter(g => g.state === "WAITING").length;
    const finishedGames = Array.from(this.games.values()).filter(g => g.state === "FINISHED").length;

    return {
      total: this.games.size,
      playing: playingGames,
      waiting: waitingGames,
      finished: finishedGames,
      activePlayers: this.playerToGame.size
    };
  }
}

module.exports = GameManager;