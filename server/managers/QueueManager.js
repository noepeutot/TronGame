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
  addPlayer(pseudo, connection, gameMode = 'FOUR_PLAYERS') {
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

    const playersNeeded = this.PLAYERS_CONFIG[gameMode];
    console.log(`[QueueManager] ${pseudo} a rejoint la file ${gameMode} (${this.queues[gameMode].length}/${playersNeeded})`);

    // Notifier le joueur qu'il a rejoint la file
    return {
      type: "JOIN_QUEUE_SUCCESS",
      data: {
        position: this.queues[gameMode].length,
        pseudo: pseudo,
        gameMode: gameMode,
        playersNeeded: playersNeeded,
        players: this.queues[gameMode].map(p => ({ pseudo: p.pseudo }))
      }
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
        const playersNeeded = this.PLAYERS_CONFIG[mode];
        console.log(`[QueueManager] ${pseudo} a quitté la file ${mode} (${this.queues[mode].length}/${playersNeeded})`);
        return mode; // Retourne le mode dans lequel le joueur était
      }
    }
    return null;
  }

  /**
   * Vérifie s'il y a assez de joueurs pour créer une partie dans un mode donné
   * @param {string} gameMode - Mode de jeu à vérifier
   * @returns {object|null} Objet avec les joueurs et le mode, ou null si pas assez
   */
  checkAndCreateGame(gameMode) {
    const playersNeeded = this.PLAYERS_CONFIG[gameMode];

    if (this.queues[gameMode].length >= playersNeeded) {
      // Extraire les N premiers joueurs
      const gamePlayers = this.queues[gameMode].splice(0, playersNeeded);

      console.log(`[QueueManager] Création d'une partie ${gameMode} avec : ${gamePlayers.map(p => p.pseudo).join(', ')}`);

      return {
        players: gamePlayers,
        gameMode: gameMode
      };
    }

    return null;
  }

  /**
   * Notifie tous les joueurs en attente d'un mode spécifique
   * @param {string} gameMode - Mode de jeu
   * @param {string} excludePseudo - Pseudo à exclure de la notification
   */
  notifyWaitingPlayers(gameMode, excludePseudo = null) {
    if (!this.queues[gameMode]) return;

    // Liste des joueurs en attente
    const playersList = this.queues[gameMode].map(p => ({ pseudo: p.pseudo }));
    const playersNeeded = this.PLAYERS_CONFIG[gameMode];

    this.queues[gameMode].forEach((player) => {
      // Skip le joueur qui vient de rejoindre
      if (excludePseudo && player.pseudo === excludePseudo) {
        return;
      }

      try {
        // Calculer la vraie position du joueur dans la file
        const position = this.queues[gameMode].indexOf(player) + 1;

        const msg = {
          type: "QUEUE_UPDATE",
          data: {
            position: position,
            gameMode: gameMode,
            playersNeeded: playersNeeded,
            players: playersList
          }
        };
        player.connection.sendUTF(JSON.stringify(msg));
      } catch (error) {
        console.error(`[QueueManager] Erreur lors de la notification de ${player.pseudo}:`, error);
      }
    });
  }

  /**
   * Récupère le nombre de joueurs en attente pour tous les modes
   * @returns {object}
   */
  getWaitingCount() {
    return {
      SOLO: this.queues.SOLO.length,
      TWO_PLAYERS: this.queues.TWO_PLAYERS.length,
      FOUR_PLAYERS: this.queues.FOUR_PLAYERS.length,
      total: this.queues.SOLO.length + this.queues.TWO_PLAYERS.length + this.queues.FOUR_PLAYERS.length
    };
  }
}

module.exports = QueueManager;