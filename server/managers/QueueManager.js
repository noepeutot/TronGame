/**
 * QueueManager class
 * Gestionnaire de la file d'attente des joueurs
 */
class QueueManager {
  constructor() {
    // Files d'attente séparées par mode de jeu
    this.queues = {
      SOLO: [],
      TWO_PLAYERS: [],
      FOUR_PLAYERS: []
    };

    // Nombre de joueurs requis par mode de jeu
    this.PLAYERS_CONFIG = {
      SOLO: 1,
      TWO_PLAYERS: 2,
      FOUR_PLAYERS: 4
    };
  }

  /**
   * Ajoute un joueur à la file d'attente d'un mode de jeu spécifique
   * @param {string} pseudo - Pseudo du joueur
   * @param {object} connection - Connexion WebSocket du joueur
   * @param {string} gameMode - Mode de jeu (SOLO, TWO_PLAYERS, FOUR_PLAYERS)
   * @returns {object} Résultat de l'opération
   */
  addPlayerToQueue(pseudo, connection, gameMode = 'FOUR_PLAYERS') {
    // Valider le mode de jeu
    if (!this.queues[gameMode]) {
      return {
        type: "JOIN_QUEUE_ERROR",
        data: {
          message: "Mode de jeu invalide."
        }
      };
    }

    // Vérifier si le joueur n'est pas déjà dans UNE file d'attente
    for (const mode in this.queues) {
      const alreadyInQueue = this.queues[mode].find(p => p.pseudo === pseudo);
      if (alreadyInQueue) {
        return {
          type: "JOIN_QUEUE_ERROR",
          data: {
            message: "Vous êtes déjà dans une file d'attente."
          }
        };
      }
    }

    // Ajouter le joueur à la file d'attente du mode choisi
    this.queues[gameMode].push({
      pseudo,
      connection,
      joinedAt: Date.now()
    });

    // Notifier le joueur qu'il a rejoint la file
    return {
      type: "JOIN_QUEUE_SUCCESS"
    };
  }

  /**
   * Retire un joueur de toutes les files d'attente
   * @param {string} pseudo - Pseudo du joueur à retirer
   */
  removePlayer(pseudo) {
    for (const mode in this.queues) {
      const index = this.queues[mode].findIndex(p => p.pseudo === pseudo);

      if (index !== -1) {
        this.queues[mode].splice(index, 1);
        return mode;
      }
    }
    return null;
  }

  /**
   * Vérifie s'il y a assez de joueurs dans la file d'attente
   * @param {string} gameMode - Mode de jeu à vérifier
   * @returns {object|null} Objet avec les joueurs et le mode, ou null si pas assez
   */
  checkAndCreateGame(gameMode) {
    const playersNeeded = this.PLAYERS_CONFIG[gameMode];

    if (this.queues[gameMode].length >= playersNeeded) {
      // Extraire les N premiers joueurs
      const gamePlayers = this.queues[gameMode].splice(0, playersNeeded);

      console.log('[QueueManager] Création d\'une partie ' + gameMode + ' avec : ' + gamePlayers.map(p => p.pseudo).join(', '));

      return {
        players: gamePlayers,
        gameMode: gameMode
      };
    }

    return null;
  }

  /**
   * Gère la demande de rejoindre la file d'attente
   * @param {object} connection - Connexion WebSocket
   * @param {object} authManager - Instance d'AuthManager pour vérifier l'authentification
   * @param {object} gameManager - Instance du GameManager pour vérifier si en partie
   * @param {string} gameMode - Mode de jeu demandé
   * @returns {object|null} Données de la partie si créée, null sinon
   */
  handleJoinQueue(connection, authManager, gameManager, gameMode) {
    // Vérifier l'authentification
    const pseudo = authManager.getPseudo(connection);

    // Si le joueur n'est pas connecté, envoyer une erreur
    if (!pseudo) {
      connection.sendUTF(JSON.stringify({
        type: "JOIN_QUEUE_ERROR",
        data: {
          message: "Vous devez être connecté pour rejoindre une partie."
        }
      }));
      return null;
    }

    // Vérifier si le joueur n'est pas déjà dans une partie, si oui, envoyer une erreur
    if (gameManager.isPlayerInGame(pseudo)) {
      connection.sendUTF(JSON.stringify({
        type: "JOIN_QUEUE_ERROR",
        data: {
          message: "Vous êtes déjà dans une partie en cours."
        }
      }));
      return null;
    }

    // Récupérer le mode de jeu (par défaut FOUR_PLAYERS)
    const mode = gameMode || 'FOUR_PLAYERS';

    // Ajouter le joueur à la file avec le mode de jeu
    const queueResult = this.addPlayerToQueue(pseudo, connection, mode);
    connection.sendUTF(JSON.stringify(queueResult));

    // Si l'ajout a échoué (déjà en file, mode invalide, etc.), arrêter ici
    if (queueResult.type === "JOIN_QUEUE_ERROR") {
      return null;
    }

    // Vérifier si on peut créer une partie dans ce mode
    const gameData = this.checkAndCreateGame(mode);

    // Si on peut créer une partie, retourner les données (joueurs et mode)
    if (gameData) {
      console.log('[QueueManager] Partie ' + gameData.gameMode + ' prête avec: ' + gameData.players.map(p => p.pseudo).join(', '));
      return gameData;
    }

    return null;
  }
}

module.exports = QueueManager;