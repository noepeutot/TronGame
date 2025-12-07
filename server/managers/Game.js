/**
 * Classe Game
 * Représente une partie individuelle de Tron avec sa logique de jeu
 */
class Game {
  constructor(gameId, players, gameMode, gridSize = 50) {
    this.gameId = gameId;       // ID de la partie
    this.gameMode = gameMode;   // Mode de jeu (SOLO, TWO_PLAYERS, FOUR_PLAYERS)
    this.gridSize = gridSize;   // Taille de la grille (50x50 par défaut)
    this.state = "WAITING";     // état de la partie (WAITING, PLAYING, FINISHED)
    this.startTime = null;      // Temps de début de la partie
    this.endTime = null;        // Temps de fin de la partie

    // Initialiser les joueurs
    this.players = players.map((player, index) => ({
      pseudo: player.pseudo,                    // Pseudo du joueur
      connection: player.connection,            // Connexion WebSocket du joueur connecté
      index: index,                             // Index du joueur dans la partie
      color: this.getPlayerColor(index),        // Couleur du joueur
      position: this.getStartPosition(index),   // Position initiale du joueur
      direction: this.getStartDirection(index), // Direction initiale du joueur
      alive: true,                              // Indique si le joueur est vivant
      score: 0,                                 // Score du joueur
      kills: 0,                                 // Nombre de kills du joueur
      deathTime: null                           // Temps de mort du joueur
    }));

    // Grille de jeu : 0 = vide, 1-4 = trace du joueur (index+1)
    // [[0, 0, ..., 0], ...]
    this.grid = Array(gridSize).fill(null).map(() => Array(gridSize).fill(0));

    // Marquer les positions initiales des joueurs dans la grille
    this.players.forEach(player => {
      this.grid[player.position.y][player.position.x] = player.index + 1;
    });

    // Boucle de jeu
    this.tickInterval = null;

    // Intervalle de temps pour chaque tick du jeu en ms
    this.tickRate = 200;
  }

  /**
   * Retourne la couleur associée à un joueur
   * @param {number} index - Index du joueur
   * @return {string} Couleur du joueur
   */
  getPlayerColor(index) {
    const colors = ["#FF0000", "#00FF00", "##0000FF", "#FFFF00"];
    return colors[index] || "#FFFFFF";
  }

  /**
   * Retourne la position de départ d'un joueur selon le mode de jeu
   * @param {number} index - Index du joueur
   * @return {object} Position de départ du joueur
   */
  getStartPosition(index) {
    const margin = 5; // Marge par rapport aux bords

    // Positions selon le mode de jeu
    if (this.gameMode === 'SOLO') {
      // Solo : en haut-gauche
      return { x: margin, y: margin };
    } else if (this.gameMode === 'TWO_PLAYERS') {
      // 2 joueurs : un en haut-gauche, un en bas-droite
      const positions = [
        { x: margin, y: margin },
        { x: this.gridSize - margin - 1, y: this.gridSize - margin - 1 }
      ];
      return positions[index];
    } else { // FOUR_PLAYERS
      // 4 joueurs : aux quatre coins
      const positions = [
        { x: margin, y: margin }, // Haut-gauche
        { x: this.gridSize - margin - 1, y: margin }, // Haut-droite
        { x: margin, y: this.gridSize - margin - 1 }, // Bas-gauche
        { x: this.gridSize - margin - 1, y: this.gridSize - margin - 1 } // Bas-droite
      ];
      return positions[index] || { x: margin, y: margin };
    }
  }

  /**
   * Retourne la direction de départ d'un joueur selon le mode de jeu
   * @param {number} index - Index du joueur
   * @return {string} Direction de départ du joueur
   */
  getStartDirection(index) {
    if (this.gameMode === 'SOLO') {
      // Solo : vers la droite
      return "RIGHT";
    } else if (this.gameMode === 'TWO_PLAYERS') {
      // 2 joueurs : un vers la droite, un vers la gauche
      const directions = ["RIGHT", "LEFT"];
      return directions[index];
    } else { // FOUR_PLAYERS
      // 4 joueurs : directions variées depuis les coins
      const directions = ["RIGHT", "DOWN", "UP", "LEFT"];
      return directions[index] || "RIGHT";
    }
  }

  /**
   * Démarre la partie
   */
  start() {
    // Mettre à jour l'état de la partie
    this.state = "PLAYING";

    // Définir le temps de début de la partie
    this.startTime = Date.now();

    console.log('[Game ' + this.gameId + '] Partie démarrée avec ' + this.players.length + ' joueurs');

    // Démarrer la boucle de jeu
    this.tickInterval = setInterval(() => {
      this.gameTick();
    }, this.tickRate);
  }

  /**
   * Boucle de jeu principale (appelée à chaque tick)
   */
  gameTick() {
    // Déplacer tous les joueurs vivants
    this.players.forEach(player => {
      if (player.alive) {
        this.movePlayer(player);
      }
    });

    // Mettre à jour les scores des joueurs
    this.updateScores();

    // Vérifier si la partie est terminée
    if (this.isGameOver()) {
      // Terminer la partie
      this.endGame();
    }
  }

  /**
   * Déplace un joueur dans sa direction actuelle
   */
  movePlayer(player) {
    // Sauvegarder l'ancienne position
    const oldPos = { ...player.position };

    // Calculer la NOUVELLE position selon la direction
    const newPos = { ...player.position };
    switch (player.direction) {
      case "UP":
        newPos.y -= 1;
        break;
      case "DOWN":
        newPos.y += 1;
        break;
      case "LEFT":
        newPos.x -= 1;
        break;
      case "RIGHT":
        newPos.x += 1;
        break;
    }

    // Vérification des collisions sur la NOUVELLE position
    const { x, y } = newPos;

    // Collision avec les murs ?
    if (x < 0 || x >= this.gridSize || y < 0 || y >= this.gridSize) {
      this.eliminatePlayer(player, "wall");
      return; // Ne pas bouger si collision
    }

    // Collision avec une trace (la sienne ou celle d'un autre) ?
    if (this.grid[y][x] !== 0) {
      const hitPlayerIndex = this.grid[y][x] - 1;
      this.eliminatePlayer(player, "trace", hitPlayerIndex);
      return; // Ne pas bouger si collision
    }

    // Marquer l'ancienne position dans la grille
    this.grid[oldPos.y][oldPos.x] = player.index + 1;

    // Appliquer le mouvement
    player.position = newPos;
  }

  /**
   * Élimine un joueur et notifie les autres joueurs
   * @param {Player} player - Joueur à éliminer
   * @param {string} reason - Motif de l'élimination
   * @param {number} killerIndex - Index du joueur qui a tué le joueur éliminé
   */
  eliminatePlayer(player, reason, killerIndex = null) {
    // Marquer le joueur comme éliminé
    player.alive = false;

    // Définir le temps de mort du joueur
    player.deathTime = Date.now();

    console.log('[Game ' + this.gameId + '] ' + player.pseudo + ' éliminé (' + reason + ')');

    // Si un autre joueur l'a tué, lui donner un kill
    let killerPseudo = null;
    if (killerIndex !== null && killerIndex !== player.index) {
      this.players[killerIndex].kills += 1;
      killerPseudo = this.players[killerIndex].pseudo;
    }

    // Diffuser la collision à tous les joueurs
    this.broadcastCollision(player.pseudo, reason, killerPseudo);
  }

  /**
   * Met à jour les scores des joueurs vivants
   * Score = temps de survie en secondes + kills * 100
   */
  updateScores() {
    // Récupérer le temps actuel
    const currentTime = Date.now();

    // Pour tous les joueurs vivants
    this.players.forEach(player => {
      if (player.alive) {
        // Calculer le temps de survie en secondes
        const survivalTime = Math.floor((currentTime - this.startTime) / 1000);

        // Calculer le score
        player.score = survivalTime + (player.kills * 100);
      }
    });
  }

  /**
   * Change la direction d'un joueur
   * @param {string} pseudo - Pseudo du joueur
   * @param {string} newDirection - Nouvelle direction
   * @return {boolean} true si la direction a été changée, false sinon
   */
  changePlayerDirection(pseudo, newDirection) {
    // Trouver le joueur
    const player = this.players.find(p => p.pseudo === pseudo);

    // Si le joueur n'existe pas ou n'est pas vivant, on ne fait rien
    if (!player || !player.alive) {
      return false;
    }

    // Définir les directions opposées
    const opposites = {
      "UP": "DOWN",
      "DOWN": "UP",
      "LEFT": "RIGHT",
      "RIGHT": "LEFT"
    };

    // Empêcher les demi-tours (180°)
    if (opposites[player.direction] === newDirection) {
      return false;
    }

    // Mettre à jour la direction
    player.direction = newDirection;

    // Diffuser le changement de direction à tous les joueurs
    this.broadcastTurn(player.pseudo, newDirection);

    return true;
  }

  /**
   * Vérifie si la partie est terminée
   * @return {boolean} true si la partie est terminée, false sinon
   */
  isGameOver() {
    // Récupérer les joueurs vivants
    const alivePlayers = this.players.filter(p => p.alive);

    // En mode solo, la partie se termine uniquement quand le joueur meurt
    if (this.gameMode === 'SOLO') {
      return alivePlayers.length === 0;
    }

    // Pour les autres modes, si moins de 2 joueurs vivants, la partie est terminée
    return alivePlayers.length <= 1;
  }

  /**
   * Termine la partie
   */
  endGame() {
    // Mettre à jour l'état de la partie
    this.state = "FINISHED";
    this.endTime = Date.now();

    // Arrêter la boucle de jeu
    if (this.tickInterval) {
      clearInterval(this.tickInterval);
      this.tickInterval = null;
    }

    // Trier les joueurs par score (décroissant)
    const ranking = [...this.players].sort((a, b) => b.score - a.score);

    // Marquer le gagnant
    if (ranking.length > 0) {
      ranking[0].winner = true;
    }

    console.log('[Game ' + this.gameId + '] Partie terminée. Gagnant: ' + ranking[0].pseudo);

    // Envoyer les résultats de la partie aux joueurs
    this.broadcastGameEnd(ranking);
  }

  /**
   * Diffuse un changement de direction à tous les joueurs
   */
  broadcastTurn(playerPseudo, newDirection) {
    const turnMessage = {
      type: "TURN",
      data: {
        pseudo: playerPseudo,
        direction: newDirection
      }
    };

    this.players.forEach(player => {
      try {
        player.connection.sendUTF(JSON.stringify(turnMessage));
      } catch (error) {
        console.error('[Game ' + this.gameId + '] Erreur envoi turn à ' + player.pseudo + ':', error);
      }
    });
  }

  /**
   * Diffuse une collision à tous les joueurs
   */
  broadcastCollision(playerPseudo, reason, killerPseudo = null) {
    let byWho;

    if (reason === "wall") {
      byWho = "WALL";
    } else if (reason === "disconnect") {
      byWho = "DISCONNECT"; // Connexion perdue avec la web socket
    } else if (reason === "trace") {
      if (killerPseudo !== null && killerPseudo !== playerPseudo) {
        byWho = killerPseudo; // Collision avec un autre joueur
      } else {
        byWho = "SELF"; // Collision avec sa propre trace
      }
    } else {
      byWho = reason;
    }

    const collisionMessage = {
      type: "COLLISION",
      data: {
        pseudo: playerPseudo,
        byWho: byWho
      }
    };

    this.players.forEach(player => {
      try {
        player.connection.sendUTF(JSON.stringify(collisionMessage));
      } catch (error) {
        console.error('[Game ' + this.gameId + '] Erreur envoi collision à ' + player.pseudo + ':', error);
      }
    });
  }

  /**
   * Diffuse la fin de partie à tous les joueurs
   */
  broadcastGameEnd(ranking) {
    const endMessage = {
      type: "GAME_END",
      data: {
        duration: Math.floor((this.endTime - this.startTime) / 1000),   // Durée de la partie en secondes
        ranking: ranking.map((p, index) => ({   // Liste des joueurs dans la partie et pour chaque joueur :
          rank: index + 1,                          // Classement du joueur
          pseudo: p.pseudo,                         // Pseudo du joueur
          score: p.score,                           // Score du joueur
          kills: p.kills,                           // Nombre de kills du joueur
          winner: p.winner || false                 // Indique si le joueur est le gagnant
        }))
      }
    };

    this.players.forEach(player => {
      try {
        player.connection.sendUTF(JSON.stringify(endMessage));
      } catch (error) {
        console.error('[Game ' + this.gameId + '] Erreur envoi fin à ' + player.pseudo + ':', error);
      }
    });
  }

  /**
   * Gère la déconnexion d'un joueur pendant la partie
   */
  handlePlayerDisconnect(pseudo) {
    // Trouver le joueur par son pseudo
    const player = this.players.find(p => p.pseudo === pseudo);

    // Si le joueur est trouvé et est vivant, l'éliminer
    if (player && player.alive) {
      console.log('[Game ' + this.gameId + '] ' + pseudo + ' déconnecté pendant la partie');
      this.eliminatePlayer(player, "disconnect");
    }
  }
}

module.exports = Game;