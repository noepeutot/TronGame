/**
 * QueueManager class
 * Gestionnaire de la file d'attente des joueurs
 */
class QueueManager {
  constructor() {
    // File d'attente des joueurs en attente
    this.waitingPlayers = []; // { pseudo, connection, joinedAt }

    // Nombre de joueurs requis pour démarrer une partie
    this.PLAYERS_PER_GAME = 4;
  }

  /**
   * Ajoute un joueur à la file d'attente
   * @param {string} pseudo - Pseudo du joueur
   * @param {object} connection - Connexion WebSocket du joueur
   * @returns {object} Résultat de l'opération
   */
  addPlayer(pseudo, connection) {
    // Vérifier si le joueur n'est pas déjà dans la file
    const alreadyInQueue = this.waitingPlayers.find(p => p.pseudo === pseudo);

    if (alreadyInQueue) {
      return {
        type: "JOIN_QUEUE_ERROR",
        data: {
          message: "Vous êtes déjà dans la file d'attente."
        }
      };
    }

    // Ajouter le joueur à la file d'attente
    this.waitingPlayers.push({
      pseudo,
      connection,
      joinedAt: Date.now()
    });

    console.log('[QueueManager] ' + pseudo + ' a rejoint la file (' + this.waitingPlayers.length + '/' + this.PLAYERS_PER_GAME + ')');

    // Notifier le joueur qu'il a rejoint la file
    return {
      type: "JOIN_QUEUE_SUCCESS",
      data: {
        position: this.waitingPlayers.length,
        pseudo: pseudo,
        playersNeeded: this.PLAYERS_PER_GAME,
        players: this.waitingPlayers.map(p => ({ pseudo: p.pseudo }))
      }
    };
  }

  /**
   * Retire un joueur de la file d'attente
   * @param {string} pseudo - Pseudo du joueur à retirer
   */
  removePlayer(pseudo) {
    const index = this.waitingPlayers.findIndex(p => p.pseudo === pseudo);

    if (index !== -1) {
      this.waitingPlayers.splice(index, 1);
      console.log('[QueueManager] ' + pseudo + ' a quitté la file (' + this.waitingPlayers.length + '/' + this.PLAYERS_PER_GAME + ')');
    }
  }

  /**
   * Vérifie s'il y a assez de joueurs pour créer une partie
   * @returns {array|null} Tableau des joueurs pour la partie, ou null si pas assez
   */
  checkAndCreateGame() {
    if (this.waitingPlayers.length >= this.PLAYERS_PER_GAME) {
      // Extraire les N premiers joueurs
      const gamePlayers = this.waitingPlayers.splice(0, this.PLAYERS_PER_GAME);

      console.log('[QueueManager] Création d\'une partie avec : ' + gamePlayers.map(p => p.pseudo).join(', '));

      return gamePlayers;
    }

    return null;
  }

  /**
   * Notifie tous les joueurs en attente de leur position
   */
  notifyWaitingPlayers(excludePseudo = null) {
    // Liste des joueurs en attente
    const playersList = this.waitingPlayers.map(p => ({ pseudo: p.pseudo }));

    this.waitingPlayers.forEach((player, index) => {
      // Skip le joueur qui vient de rejoindre
      if (excludePseudo && player.pseudo === excludePseudo) {
        return;
      }

      try {
        // Calculer la vraie position du joueur dans la file
        const position = this.waitingPlayers.indexOf(player) + 1;

        const msg = {
          type: "QUEUE_UPDATE",
          data: {
            position: position,
            playersNeeded: this.PLAYERS_PER_GAME,
            players: playersList
          }
        };
        player.connection.sendUTF(JSON.stringify(msg));
      } catch (error) {
        console.error('[QueueManager] Erreur lors de la notification de ' + player.pseudo + ':', error);
      }
    });
  }

  /**
   * Récupère le nombre de joueurs en attente
   * @returns {number}
   */
  getWaitingCount() {
    return this.waitingPlayers.length;
  }
}

module.exports = QueueManager;