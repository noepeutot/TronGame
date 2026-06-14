/**
 * Gestionnaire des demandes de rematch.
 * Gère les joueurs qui souhaitent rejouer ensemble après une partie.
 * Implémenté en singleton pour un accès global.
 */
class RematchManager {
  constructor() {
    // gameId -> { gameMode, players: [{pseudo, connection, ready}], endTime, timeoutId, onTimeout }
    this.rematchRooms = new Map();
    this.REMATCH_TIMEOUT = 15000; // 15 secondes
  }

  /**
   * Récupère l'instance unique de RematchManager.
   * @returns {RematchManager} Instance singleton
   */
  static getInstance() {
    if (!RematchManager.instance) {
      RematchManager.instance = new RematchManager();
    }
    return RematchManager.instance;
  }

  /**
   * Crée une salle de rematch après la fin d'une partie.
   * @param {string} gameId - ID de la partie terminée
   * @param {string} gameMode - Mode de jeu
   * @param {Array} players - Joueurs de la partie [{pseudo, connection}]
   * @param {Function} onTimeout - Callback appelé à la fin du timeout
   */
  createRematchRoom(gameId, gameMode, players, onTimeout) {
    // Ne créer une room que pour les parties multijoueurs
    if (gameMode === 'SOLO') return;

    const endTime = Date.now() + this.REMATCH_TIMEOUT;

    const room = {
      gameMode,
      players: players.map(p => ({
        pseudo: p.pseudo,
        connection: p.connection,
        wantsRematch: false
      })),
      createdAt: Date.now(),
      endTime: endTime
    };

    this.rematchRooms.set(gameId, room);
    console.log("[RematchManager] Salle de rematch créée pour " + gameId + " (" + gameMode + ") - expire dans " + (this.REMATCH_TIMEOUT / 1000) + "s");

    // Envoyer le timer initial à tous les joueurs
    this.broadcastRematchTimer(room, this.REMATCH_TIMEOUT);

    // Envoyer le statut initial des joueurs (tous en attente)
    this.broadcastRematchStatus(room, 0, room.players.length);

    // Nettoyer automatiquement après le timeout
    room.timeoutId = setTimeout(() => {
      if (this.rematchRooms.has(gameId)) {
        this.handleRematchTimeout(gameId, onTimeout);
      }
    }, this.REMATCH_TIMEOUT);
  }

  /**
   * Traite une demande de rematch d'un joueur.
   * @param {string} pseudo - Pseudo du joueur
   * @param {string} gameId - ID de la partie pour le rematch
   * @param {Object} connection - Connexion WebSocket
   * @returns {Object|null} Données pour queue si expiré, null sinon
   */
  handleRematchRequest(pseudo, gameId, connection) {
    const room = this.rematchRooms.get(gameId);

    if (!room) {
      // Timeout expiré : retourner un signal pour envoyer en queue
      return { type: "REMATCH_EXPIRED" };
    }

    // Trouver le joueur dans la room
    const player = room.players.find(p => p.pseudo === pseudo);

    if (!player) {
      return {
        type: "REMATCH_ERROR",
        data: { message: "Vous n'étiez pas dans cette partie." }
      };
    }

    if (player.wantsRematch) {
      return {
        type: "REMATCH_ERROR",
        data: { message: "Vous avez déjà accepté le rematch." }
      };
    }

    // Marquer le joueur comme prêt
    player.wantsRematch = true;
    console.log("[RematchManager] " + pseudo + " veut un rematch dans " + gameId);

    // Compter combien de joueurs veulent le rematch
    const readyCount = room.players.filter(p => p.wantsRematch).length;
    const totalCount = room.players.length;

    // Notifier tous les joueurs de la room du statut
    this.broadcastRematchStatus(room, readyCount, totalCount);

    // Si TOUS les joueurs sont prêts, créer la partie immédiatement
    if (readyCount === totalCount) {
      console.log("[RematchManager] Tous les joueurs prêts pour " + gameId + ", création immédiate de la partie");

      // Annuler le timeout
      if (room.timeoutId) {
        clearTimeout(room.timeoutId);
      }

      const gamePlayers = room.players.map(p => ({
        pseudo: p.pseudo,
        connection: p.connection
      }));

      // Nettoyer la room
      this.cleanupRematchRoom(gameId, true);

      // Retourner les données pour créer la partie immédiatement
      return { players: gamePlayers, gameMode: room.gameMode };
    }

    return null; // Sinon, attendre le timeout
  }

  /**
   * Gère le timeout du rematch après 10 secondes.
   * @param {string} gameId - ID de la partie
   * @param {Function} onTimeout - Callback avec les joueurs prêts
   */
  handleRematchTimeout(gameId, onTimeout) {
    const room = this.rematchRooms.get(gameId);

    if (!room) return;

    const readyPlayers = room.players.filter(p => p.wantsRematch);
    const totalCount = room.players.length;

    console.log("[RematchManager] Timeout pour " + gameId + ": " + readyPlayers.length + "/" + totalCount + " joueurs prêts");

    // Si tous les joueurs sont prêts, créer une nouvelle partie
    if (readyPlayers.length === totalCount) {
      console.log("[RematchManager] Rematch complet pour " + gameId + ", création de la partie...");

      const gamePlayers = readyPlayers.map(p => ({
        pseudo: p.pseudo,
        connection: p.connection
      }));

      // Nettoyer la room
      this.cleanupRematchRoom(gameId, true);

      // Appeler le callback pour créer la partie
      if (onTimeout) {
        onTimeout({ players: gamePlayers, gameMode: room.gameMode });
      }
    }
    // Sinon, envoyer les joueurs prêts en queue normale
    else if (readyPlayers.length > 0) {
      console.log("[RematchManager] Rematch incomplet pour " + gameId + ", envoi en queue...");

      // Nettoyer la room et informer les joueurs
      this.cleanupRematchRoom(gameId, false);

      // Appeler le callback pour envoyer en queue
      if (onTimeout) {
        onTimeout({
          players: readyPlayers.map(p => ({ pseudo: p.pseudo, connection: p.connection })),
          gameMode: room.gameMode,
          incomplete: true
        });
      }
    } else {
      // Aucun joueur prêt, juste nettoyer
      this.cleanupRematchRoom(gameId, false);
    }
  }

  /**
   * Un joueur annule le rematch (retour menu).
   * @param {string} gameId - ID de la partie
   * @param {string} pseudo - Pseudo du joueur
   * @returns {boolean} Succès
   */
  cancelRematch(gameId, pseudo) {
    const room = this.rematchRooms.get(gameId);

    if (!room) return false;

    const player = room.players.find(p => p.pseudo === pseudo);
    if (!player) return false;

    // Marquer le joueur comme ayant quitté (au lieu de le retirer)
    player.left = true;
    player.wantsRematch = false;
    console.log("[RematchManager] " + pseudo + " a quitté le rematch " + gameId);

    // Notifier tous les joueurs du nouveau statut
    const readyCount = room.players.filter(p => p.wantsRematch).length;
    const totalCount = room.players.length;
    this.broadcastRematchStatus(room, readyCount, totalCount);

    return true;
  }

  /**
   * Diffuse le statut du rematch à tous les joueurs d'une room.
   * @param {Object} room - Salle de rematch
   * @param {number} readyCount - Nombre de joueurs prêts
   * @param {number} totalCount - Nombre total de joueurs
   */
  broadcastRematchStatus(room, readyCount, totalCount) {
    const remainingTime = Math.max(0, room.endTime - Date.now());

    const message = JSON.stringify({
      type: "REMATCH_STATUS",
      data: {
        ready: readyCount,
        total: totalCount,
        remainingTime: remainingTime,
        players: room.players.map(p => ({
          pseudo: p.pseudo,
          ready: p.wantsRematch,
          left: p.left || false
        }))
      }
    });

    // N'envoyer qu'aux joueurs qui n'ont pas quitté
    room.players.filter(p => !p.left).forEach(p => {
      try {
        p.connection.sendUTF(message);
      } catch (error) {
        console.error("[RematchManager] Erreur envoi à " + p.pseudo);
      }
    });
  }

  /**
   * Diffuse le timer de rematch à tous les joueurs.
   * @param {Object} room - Salle de rematch
   * @param {number} remainingTime - Temps restant en ms
   */
  broadcastRematchTimer(room, remainingTime) {
    const message = JSON.stringify({
      type: "REMATCH_TIMER",
      data: {
        remainingTime: remainingTime
      }
    });

    room.players.forEach(p => {
      try {
        p.connection.sendUTF(message);
      } catch (error) {
        console.error("[RematchManager] Erreur envoi timer à " + p.pseudo);
      }
    });
  }

  /**
   * Nettoie une salle de rematch.
   * @param {string} gameId - ID de la partie
   * @param {boolean} success - Si true, le rematch a réussi, sinon annulé
   */
  cleanupRematchRoom(gameId, success = false) {
    const room = this.rematchRooms.get(gameId);

    if (room) {
      // Annuler le timeout si encore actif
      if (room.timeoutId) {
        clearTimeout(room.timeoutId);
      }

      // Notifier les joueurs seulement si échec/annulation
      if (!success) {
        const message = JSON.stringify({
          type: "REMATCH_INCOMPLETE",
          data: { message: "Certains joueurs n'ont pas accepté le rematch. Vous allez être placé en file d'attente." }
        });

        room.players.filter(p => p.wantsRematch).forEach(p => {
          try {
            p.connection.sendUTF(message);
          } catch (error) {
            console.error("[RematchManager] Erreur notification à " + p.pseudo);
          }
        });
      }

      this.rematchRooms.delete(gameId);
      console.log("[RematchManager] Salle " + gameId + " nettoyée (" + (success ? "succès" : "incomplet") + ")");
    }
  }

  /**
   * Supprime un joueur de toutes les salles de rematch (lors de déconnexion).
   * @param {string} pseudo - Pseudo du joueur
   */
  removePlayerFromAll(pseudo) {
    for (const [gameId, room] of this.rematchRooms.entries()) {
      const playerIndex = room.players.findIndex(p => p.pseudo === pseudo);

      if (playerIndex !== -1) {
        room.players.splice(playerIndex, 1);

        // Notifier les joueurs restants
        const readyCount = room.players.filter(p => p.wantsRematch).length;
        const totalCount = room.players.length;

        if (totalCount > 0) {
          this.broadcastRematchStatus(room, readyCount, totalCount);
        } else {
          // Plus de joueurs, nettoyer la room
          this.cleanupRematchRoom(gameId);
        }
      }
    }
  }
}

module.exports = RematchManager;