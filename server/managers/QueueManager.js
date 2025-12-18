const GameManager = require('./GameManager.js');
const AuthManager = require('./AuthManager.js');

/**
 * Gestionnaire des files d'attente.
 * Gère les joueurs en attente de partie selon leur mode de jeu choisi.
 * Implémenté en singleton pour un accès global.
 */
class QueueManager {
  constructor() {
    // Files d'attente séparées par mode
    this.queues = {
      SOLO: [],
      TWO_PLAYERS: [],
      FOUR_PLAYERS: []
    };

    // Nombre de joueurs requis par mode
    this.PLAYERS_CONFIG = {
      SOLO: 1,
      TWO_PLAYERS: 2,
      FOUR_PLAYERS: 4
    };
  }

  /**
   * Récupère l'instance unique de QueueManager.
   * @returns {QueueManager} Instance singleton
   */
  static getInstance() {
    if (!QueueManager.instance) {
      QueueManager.instance = new QueueManager();
    }
    return QueueManager.instance;
  }

  /**
   * Récupère l'instance d'AuthManager.
   * @returns {AuthManager} Instance singleton
   */
  get authManager() {
    return AuthManager.getInstance();
  }

  /**
   * Récupère l'instance de GameManager.
   * @returns {GameManager} Instance singleton
   */
  get gameManager() {
    return GameManager.getInstance();
  }

  /**
   * Ajoute un joueur à la file d'attente d'un mode.
   * @param {string} pseudo - Pseudo du joueur
   * @param {Object} connection - Connexion WebSocket
   * @param {string} gameMode - Mode de jeu
   * @returns {Object} Résultat {type, data}
   */
  addPlayerToQueue(pseudo, connection, gameMode = 'FOUR_PLAYERS') {
    // Valider le mode
    if (!this.queues[gameMode]) {
      return { type: "JOIN_QUEUE_ERROR", data: { message: "Mode de jeu invalide." } };
    }

    // Vérifier si déjà dans une file
    for (const mode in this.queues) {
      if (this.queues[mode].find(p => p.pseudo === pseudo)) {
        return { type: "JOIN_QUEUE_ERROR", data: { message: "Vous êtes déjà dans une file d'attente." } };
      }
    }

    // Ajouter à la file
    this.queues[gameMode].push({ pseudo, connection, joinedAt: Date.now() });
    return { type: "JOIN_QUEUE_SUCCESS" };
  }

  /**
   * Retire un joueur de toutes les files d'attente.
   * @param {string} pseudo - Pseudo du joueur
   * @returns {string|null} Mode de la file quittée, ou null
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
   * Vérifie si une partie peut être créée dans un mode.
   * @param {string} gameMode - Mode à vérifier
   * @returns {Object|null} {players, gameMode} ou null
   */
  checkAndCreateGame(gameMode) {
    const playersNeeded = this.PLAYERS_CONFIG[gameMode];

    if (this.queues[gameMode].length >= playersNeeded) {
      // Extraire les joueurs nécessaires
      const gamePlayers = this.queues[gameMode].splice(0, playersNeeded);
      console.log("[QueueManager] Partie " + gameMode + " créée avec: " + gamePlayers.map(p => p.pseudo).join(", "));
      return { players: gamePlayers, gameMode };
    }

    return null;
  }

  /**
   * Gère la demande de rejoindre une file d'attente.
   * @param {Object} connection - Connexion WebSocket
   * @param {string} gameMode - Mode de jeu demandé
   * @returns {Object|null} Données de partie si créée, null sinon
   */
  handleJoinQueue(connection, gameMode) {
    // Vérifier l'authentification
    const pseudo = this.authManager.getPlayerPseudo(connection);
    if (!pseudo) {
      connection.sendUTF(JSON.stringify({
        type: "JOIN_QUEUE_ERROR",
        data: { message: "Vous devez être connecté." }
      }));
      return null;
    }

    // Vérifier si déjà en partie
    if (this.gameManager.isPlayerInGame(pseudo)) {
      connection.sendUTF(JSON.stringify({
        type: "JOIN_QUEUE_ERROR",
        data: { message: "Vous êtes déjà dans une partie." }
      }));
      return null;
    }

    // Ajouter à la file
    const mode = gameMode || 'FOUR_PLAYERS';
    const queueResult = this.addPlayerToQueue(pseudo, connection, mode);
    connection.sendUTF(JSON.stringify(queueResult));

    if (queueResult.type === "JOIN_QUEUE_ERROR") return null;

    // Vérifier si partie possible
    return this.checkAndCreateGame(mode);
  }
}

module.exports = QueueManager;