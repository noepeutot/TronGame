const Player = require("./Player.js");
const { addGame } = require("../services/gameService.js");

/**
 * Représente une partie de Tron.
 * Gère la logique de jeu, les collisions et la synchronisation entre joueurs.
 */
class Game {
  /**
   * Crée une nouvelle partie.
   * @param {string} gameId - Identifiant unique de la partie
   * @param {Array<{pseudo: string, connection: WebSocket}>} playersData - Données des joueurs
   * @param {string} gameMode - Mode de jeu (SOLO, TWO_PLAYERS, FOUR_PLAYERS)
   * @param {number} [gridSize=50] - Taille de la grille de jeu
   * @param {Object} gameManager - Référence au GameManager pour nettoyage
   */
  constructor(gameId, playersData, gameMode, gridSize = 50, gameManager = null) {
    this.gameId = gameId;
    this.gameMode = gameMode;
    this.gridSize = gridSize;
    this.gameManager = gameManager; // Référence pour nettoyage
    this.state = "WAITING";     // État: WAITING, PLAYING, FINISHED
    this.startTime = null;      // Timestamp de début
    this.endTime = null;        // Timestamp de fin
    this.tickInterval = null;   // Intervalle de la boucle de jeu
    this.tickRate = 200;        // Intervalle entre ticks (ms)

    // Créer les instances Player avec positions et directions de départ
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

    // Marquer les positions initiales dans la grille
    this.players.forEach(p => {
      this.grid[p.position.y][p.position.x] = p.index + 1;
    });
  }

  /**
   * Retourne la couleur associée à un joueur selon son index.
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
   * Boucle de jeu principale, appelée à chaque tick.
   * Déplace les joueurs, vérifie les collisions et met à jour les scores.
   */
  gameTick() {
    // Déplacer tous les joueurs encore en vie
    this.players.filter(p => p.alive).forEach(p => this.movePlayer(p));

    // Mettre à jour les scores
    this.updateScores();

    // Vérifier si la partie est terminée
    if (this.isGameOver()) this.endGame();
  }

  /**
   * Déplace un joueur d'une case dans sa direction actuelle.
   * Détecte les collisions avec les murs et les traces.
   * @param {Player} player - Joueur à déplacer
   */
  movePlayer(player) {
    const oldPos = { ...player.position };
    const newPos = player.getNextPosition();

    // Collision avec les murs (hors de la grille)
    if (newPos.x < 0 || newPos.x >= this.gridSize ||
      newPos.y < 0 || newPos.y >= this.gridSize) {
      return this.eliminatePlayer(player, "wall");
    }

    // Collision avec une trace (case déjà occupée)
    if (this.grid[newPos.y][newPos.x] !== 0) {
      const killerIndex = this.grid[newPos.y][newPos.x] - 1;
      return this.eliminatePlayer(player, "trace", killerIndex);
    }

    // Pas de collision : marquer l'ancienne position et avancer
    this.grid[oldPos.y][oldPos.x] = player.index + 1;
    player.move(newPos);
  }

  /**
   * Élimine un joueur et notifie tous les clients.
   * @param {Player} player - Joueur à éliminer
   * @param {string} reason - Raison de l'élimination (wall, trace, disconnect)
   * @param {number|null} [killerIndex=null] - Index du joueur responsable (si trace)
   */
  eliminatePlayer(player, reason, killerIndex = null) {
    player.eliminate();
    console.log(`[Game ${this.gameId}] ${player.pseudo} éliminé (${reason})`);

    // Attribuer le kill si c'est un autre joueur
    let killerPseudo = null;
    if (killerIndex !== null && killerIndex !== player.index) {
      this.players[killerIndex].addKill();
      killerPseudo = this.players[killerIndex].pseudo;
    }

    // Notifier tous les clients de la collision
    this.broadcastCollision(player.pseudo, reason, killerPseudo);
  }

  /**
   * Met à jour les scores des joueurs vivants.
   * Score = temps de survie en secondes + kills * 100
   */
  updateScores() {
    const survivalTime = Math.floor((Date.now() - this.startTime) / 1000);
    this.players.filter(p => p.alive).forEach(p => p.updateScore(survivalTime));
  }

  /**
   * Change la direction d'un joueur et broadcast le virage à tous les clients.
   * @param {string} pseudo - Pseudo du joueur
   * @param {string} newDirection - Nouvelle direction (UP, DOWN, LEFT, RIGHT)
   * @returns {boolean} true si le changement est effectué
   */
  changePlayerDirection(pseudo, newDirection) {
    const player = this.players.find(p => p.pseudo === pseudo);
    if (!player || !player.setDirection(newDirection)) return false;

    // Broadcast à TOUS les joueurs (y compris l'émetteur)
    // C'est la clé de la synchronisation : le client n'applique le virage
    // que lorsqu'il reçoit ce message, pas avant
    this.broadcastTurn(player.pseudo, newDirection);
    return true;
  }

  /**
   * Vérifie si la partie est terminée.
   * @returns {boolean} true si game over
   */
  isGameOver() {
    const alive = this.players.filter(p => p.alive).length;
    // En solo, game over quand le joueur meurt
    // En multijoueur, game over quand il reste 1 ou 0 joueur
    return this.gameMode === 'SOLO' ? alive === 0 : alive <= 1;
  }

  /**
   * Termine la partie, calcule le classement et notifie les joueurs.
   * Le gagnant est le dernier survivant (ou le meilleur score en solo).
   * Sauvegarde automatiquement la partie en base de données.
   */
  async endGame() {
    this.state = "FINISHED";
    this.endTime = Date.now();

    // Arrêter la boucle de jeu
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
      // Temps de survie : jusqu'à la mort ou fin de partie
      const survivalEnd = p.alive ? this.endTime : (p.deathTime || this.endTime);
      const survivalTime = Math.floor((survivalEnd - this.startTime) / 1000);

      // Score = survie + kills + bonus gagnant (pas de bonus en SOLO)
      p.score = (survivalTime * POINTS_PER_SECOND)
        + (p.kills * POINTS_PER_KILL)
        + (p.winner && this.gameMode !== 'SOLO' ? WINNER_BONUS : 0);
    });

    // Classement : survivants d'abord, puis par score décroissant
    const ranking = [...this.players].sort((a, b) => {
      // Les survivants en premier
      if (a.alive !== b.alive) return b.alive - a.alive;
      // Puis par score décroissant
      return b.score - a.score;
    });

    console.log(`[Game ${this.gameId}] Terminée. Gagnant: ${lastSurvivor?.pseudo || 'aucun'}`);
    this.broadcastGameEnd(ranking);

    // Créer une salle de rematch pour les parties multijoueurs
    if (this.gameManager && this.gameMode !== 'SOLO') {
      this.gameManager.createRematchRoom(
        this.gameId,
        this.gameMode,
        this.players.map(p => ({ pseudo: p.pseudo, connection: p.connection }))
      );
    }

    // Nettoyer la partie immédiatement après avoir notifié les clients
    if (this.gameManager) {
      this.gameManager.cleanupGame(this.gameId);
    }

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
   * Diffuse un changement de direction à tous les joueurs.
   * @param {string} pseudo - Pseudo du joueur qui tourne
   * @param {string} direction - Nouvelle direction
   */
  broadcastTurn(pseudo, direction) {
    this.broadcast({ type: "TURN", data: { pseudo, direction } });
  }

  /**
   * Diffuse une collision à tous les joueurs.
   * @param {string} pseudo - Pseudo du joueur éliminé
   * @param {string} reason - Raison (wall, trace, disconnect)
   * @param {string|null} killerPseudo - Pseudo du tueur si applicable
   */
  broadcastCollision(pseudo, reason, killerPseudo = null) {
    // Déterminer qui a causé la mort
    let byWho = reason === "wall" ? "WALL" :
      reason === "disconnect" ? "DISCONNECT" :
        (killerPseudo && killerPseudo !== pseudo) ? killerPseudo : "SELF";

    this.broadcast({ type: "COLLISION", data: { pseudo, byWho } });
  }

  /**
   * Diffuse la fin de partie avec le classement final.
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
   * Envoie un message à tous les joueurs de la partie.
   * @param {Object} message - Message à envoyer
   */
  broadcast(message) {
    this.players.forEach(p => p.send(message));
  }

  /**
   * Gère la déconnexion d'un joueur pendant la partie.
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