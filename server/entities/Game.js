const Player = require("./Player.js");
const { addGame } = require("../services/gameService.js");

/**
 * Représente une partie de Tron côté serveur.
 * Le serveur est autoritaire : il gère les ticks, les collisions,
 * et envoie l'état complet aux clients à chaque tick.
 */
class Game {
  /**
   * Crée une nouvelle partie.
   * @param {string} gameId - Identifiant unique de la partie
   * @param {Array<{pseudo: string, connection: WebSocket}>} playersData - Liste des joueurs
   * @param {string} gameMode - Mode de jeu (SOLO, TWO_PLAYERS, FOUR_PLAYERS)
   * @param {number} [gridSize=50] - Taille de la grille de jeu
   */
  constructor(gameId, playersData, gameMode, gridSize = 50) {
    this.gameId = gameId;
    this.gameMode = gameMode;
    this.gridSize = gridSize;
    this.state = "WAITING";     // État: WAITING, PLAYING, FINISHED
    this.startTime = null;      // Timestamp de début
    this.endTime = null;        // Timestamp de fin
    this.tickInterval = null;   // Intervalle de la boucle de jeu
    this.tickRate = 80;        // Intervalle entre ticks (ms)

    // Créer les joueurs avec positions et directions de départ
    this.players = playersData.map((data, index) => new Player(
      data.pseudo,
      data.connection,
      index,
      this.getPlayerColor(index),
      this.getStartPosition(index),
      this.getStartDirection(index)
    ));

    // Grille de collision 2D : 0 = vide, 1-4 = trace du joueur (index + 1)
    this.grid = Array(gridSize).fill(null).map(() => Array(gridSize).fill(0));

    // Événements du tick courant pour le kill feed
    this.pendingEvents = [];

    // Marquer les positions initiales dans la grille
    this.players.forEach(p => {
      this.grid[p.position.y][p.position.x] = p.index + 1;
    });
  }

  /**
   * Retourne l'instance de GameManager (lazy require pour éviter la dépendance circulaire).
   * @returns {GameManager} Instance singleton
   */
  get gameManager() {
    const GameManager = require("../managers/GameManager.js");
    return GameManager.getInstance();
  }

  /**
   * Retourne la couleur d'un joueur selon son index.
   * @param {number} index - Index du joueur (0-3)
   * @returns {string} Code couleur hexadécimal
   */
  getPlayerColor(index) {
    const colors = ["#FF0000", "#00FF00", "#0000FF", "#FFFF00"];
    return colors[index] || "#FFFFFF";
  }

  /**
   * Retourne la position de départ selon le mode de jeu et l'index du joueur.
   * @param {number} index - Index du joueur
   * @returns {{x: number, y: number}} Position de départ
   */
  getStartPosition(index) {
    const margin = 5;  // Distance du bord

    if (this.gameMode === 'SOLO') {
      return { x: margin, y: margin };
    } else if (this.gameMode === 'TWO_PLAYERS') {
      // Deux joueurs en diagonale opposée
      return [
        { x: margin, y: margin },
        { x: this.gridSize - margin - 1, y: this.gridSize - margin - 1 }
      ][index];
    } else {
      // Quatre joueurs dans les coins
      return [
        { x: margin, y: margin },
        { x: this.gridSize - margin - 1, y: margin },
        { x: margin, y: this.gridSize - margin - 1 },
        { x: this.gridSize - margin - 1, y: this.gridSize - margin - 1 }
      ][index] || { x: margin, y: margin };
    }
  }

  /**
   * Retourne la direction de départ selon le mode de jeu et l'index du joueur.
   * @param {number} index - Index du joueur
   * @returns {string} Direction (UP, DOWN, LEFT, RIGHT)
   */
  getStartDirection(index) {
    if (this.gameMode === 'SOLO') return "RIGHT";
    if (this.gameMode === 'TWO_PLAYERS') return ["RIGHT", "LEFT"][index];
    return ["RIGHT", "DOWN", "UP", "LEFT"][index] || "RIGHT";
  }

  /**
   * Démarre la partie et lance la boucle de jeu.
   */
  start() {
    this.state = "PLAYING";
    this.startTime = Date.now();
    console.log(`[Game ${this.gameId}] Partie démarrée`);

    // Lancer la boucle de jeu au tickRate défini
    this.tickInterval = setInterval(() => this.gameTick(), this.tickRate);
  }

  /**
   * Boucle de jeu principale (appelée à chaque tick).
   * Déplace les joueurs, vérifie les collisions, envoie l'état aux clients.
   */
  gameTick() {
    // Déplacer tous les joueurs encore en vie
    this.players.filter(p => p.alive).forEach(p => this.movePlayer(p));

    // Mettre à jour les scores
    this.updateScores();

    // Envoyer l'état actuel à tous les clients
    this.broadcastTick();

    // Vérifier si la partie est terminée
    if (this.isGameOver()) this.endGame();
  }

  /**
   * Déplace un joueur et vérifie les collisions.
   * @param {Player} player - Joueur à déplacer
   */
  movePlayer(player) {
    const oldPos = { ...player.position };
    const newPos = player.getNextPosition();

    // Collision avec les murs
    if (newPos.x < 0 || newPos.x >= this.gridSize ||
      newPos.y < 0 || newPos.y >= this.gridSize) {
      return this.eliminatePlayer(player, "wall");
    }

    // Collision avec une trace
    if (this.grid[newPos.y][newPos.x] !== 0) {
      const killerIndex = this.grid[newPos.y][newPos.x] - 1;
      return this.eliminatePlayer(player, "trace", killerIndex);
    }

    // Marquer l'ancienne position et avancer le joueur
    this.grid[oldPos.y][oldPos.x] = player.index + 1;
    player.move(newPos);
  }

  /**
   * Élimine un joueur de la partie.
   * @param {Player} player - Joueur à éliminer
   * @param {string} reason - Raison de l'élimination (wall, trace, disconnect)
   * @param {number|null} [killerIndex=null] - Index du joueur responsable (si trace)
   */
  eliminatePlayer(player, reason, killerIndex = null) {
    player.eliminate();
    console.log(`[Game ${this.gameId}] ${player.pseudo} éliminé (${reason})`);

    const white = "#FFFFFF";
    let parts;

    // Construire les segments colorés pour le kill feed
    if (reason === "wall") {
      parts = [
        { text: player.pseudo, color: player.color },
        { text: " s'est pris un mur", color: white }
      ];
    } else if (reason === "disconnect") {
      parts = [
        { text: player.pseudo, color: player.color },
        { text: " s'est déconnecté", color: white }
      ];
    } else if (reason === "trace" && killerIndex !== null) {
      if (killerIndex === player.index) {
        parts = [
          { text: player.pseudo, color: player.color },
          { text: " s'est suicidé", color: white }
        ];
      } else {
        const killer = this.players[killerIndex];
        killer.addKill();
        parts = [
          { text: killer.pseudo, color: killer.color },
          { text: " a tué ", color: white },
          { text: player.pseudo, color: player.color }
        ];
      }
    } else {
      parts = [
        { text: player.pseudo, color: player.color },
        { text: " est mort", color: white }
      ];
    }

    // Enregistrer l'événement pour le prochain broadcast
    this.pendingEvents.push({ type: "kill", parts });
  }

  /**
   * Met à jour les scores des joueurs vivants.
   */
  updateScores() {
    const survivalTime = Math.floor((Date.now() - this.startTime) / 100);
    this.players.filter(p => p.alive).forEach(p => p.updateScore(survivalTime));
  }

  /**
   * Change la direction d'un joueur.
   * @param {string} pseudo - Pseudo du joueur
   * @param {string} newDirection - Nouvelle direction
   * @returns {boolean} true si le changement a réussi
   */
  changePlayerDirection(pseudo, newDirection) {
    const player = this.players.find(p => p.pseudo === pseudo);
    if (!player || !player.setDirection(newDirection)) return false;
    return true;
  }

  /**
   * Vérifie si la partie est terminée.
   * @returns {boolean} true si game over
   */
  isGameOver() {
    const alive = this.players.filter(p => p.alive).length;
    return this.gameMode === 'SOLO' ? alive === 0 : alive <= 1;
  }

  /**
   * Termine la partie, calcule les scores finaux et sauvegarde en BD.
   */
  async endGame() {
    this.state = "FINISHED";
    this.endTime = Date.now();
    if (this.tickInterval) clearInterval(this.tickInterval);

    // Recalculer les scores finaux pour TOUS les joueurs
    // Formule : (Temps survie × 10) + (Kills × 100) + (Bonus gagnant × 200)
    const POINTS_PER_SECOND = 10;
    const POINTS_PER_KILL = 100;
    const WINNER_BONUS = 200;

    // Déterminer le gagnant : le dernier survivant (seulement en mode multijoueur)
    const lastSurvivor = this.players.find(p => p.alive);
    if (lastSurvivor && this.gameMode !== 'SOLO') {
      lastSurvivor.winner = true;
    }

    // Calculer les scores finaux
    this.players.forEach(p => {
      const survivalEnd = p.alive ? this.endTime : (p.deathTime || this.endTime);
      const survivalTime = Math.floor((survivalEnd - this.startTime) / 1000);

      // Score = survie + kills + bonus gagnant (pas de bonus en SOLO)
      p.score = (survivalTime * POINTS_PER_SECOND)
        + (p.kills * POINTS_PER_KILL)
        + (p.winner && this.gameMode !== 'SOLO' ? WINNER_BONUS : 0);
    });

    // Classer les joueurs
    const ranking = [...this.players].sort((a, b) => {
      if (a.alive !== b.alive) return b.alive - a.alive;
      return b.score - a.score;
    });

    console.log(`[Game ${this.gameId}] Terminée. Gagnant: ${lastSurvivor?.pseudo || 'aucun'}`);
    this.broadcastGameEnd(ranking);

    // Créer une salle de rematch pour les parties multijoueurs
    if (this.gameMode !== 'SOLO') {
      this.gameManager.createRematchRoom(
        this.gameId,
        this.gameMode,
        this.players.map(p => ({ pseudo: p.pseudo, connection: p.connection }))
      );
    }

    // Nettoyer la partie
    this.gameManager.cleanupGame(this.gameId);

    // Sauvegarder la partie en base de données
    try {
      const playersData = ranking.map(p => {
        const playerData = {
          pseudo: p.pseudo,
          score: p.score
        };
        // En mode multijoueur, ajouter le winner
        if (this.gameMode !== 'SOLO') {
          playerData.winner = p.winner || false;
        }
        return playerData;
      });
      await addGame(playersData, this.gameMode);
      console.log(`[Game ${this.gameId}] Sauvegardée en BD (mode: ${this.gameMode})`);
    } catch (error) {
      console.error(`[Game ${this.gameId}] Erreur sauvegarde BD:`, error.message);
    }
  }

  // ========== MÉTHODES DE BROADCAST ==========

  /**
   * Envoie l'état complet du jeu à tous les clients.
   */
  broadcastTick() {
    const playersState = this.players.map(p => ({
      pseudo: p.pseudo,
      x: p.position.x,
      y: p.position.y,
      direction: p.direction,
      alive: p.alive,
      score: p.score
    }));

    // Inclure les événements du tick courant
    const tickData = { players: playersState };
    if (this.pendingEvents.length > 0) {
      tickData.events = this.pendingEvents;
      this.pendingEvents = [];
    }

    this.broadcast({ type: "TICK", data: tickData });
  }

  /**
   * Envoie la fin de partie avec le classement.
   * @param {Player[]} ranking - Classement des joueurs
   */
  broadcastGameEnd(ranking) {
    this.broadcast({
      type: "GAME_END",
      data: {
        gameId: this.gameId,
        gameMode: this.gameMode,
        duration: Math.floor((this.endTime - this.startTime) / 1000),
        ranking: ranking.map((p, i) => p.toRankingData(i + 1))
      }
    });
  }

  /**
   * Envoie un message à tous les joueurs.
   * @param {Object} message - Message à envoyer
   */
  broadcast(message) {
    this.players.forEach(p => p.send(message));
  }

  /**
   * Gère la déconnexion d'un joueur.
   * @param {string} pseudo - Pseudo du joueur déconnecté
   */
  handlePlayerDisconnect(pseudo) {
    const player = this.players.find(p => p.pseudo === pseudo);
    if (player?.alive) {
      console.log(`[Game ${this.gameId}] ${pseudo} déconnecté`);
      this.eliminatePlayer(player, "disconnect");
    }
  }
}

module.exports = Game;