/**
 * Classe Game
 * Représente une partie individuelle de Tron avec sa logique de jeu
 */
class Game {
  constructor(gameId, players, gridSize = 50) {
    this.gameId = gameId;       // ID de la partie
    this.gridSize = gridSize;   // Taille de la grille (50x50 par défaut)
    this.state = "WAITING";     // État de la partie : WAITING, PLAYING, FINISHED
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
    // [
    // [0, 0, 0, ..., 0],  // Ligne 0
    // [0, 0, 0, ..., 0],  // Ligne 1
    // ...
    // [0, 0, 0, ..., 0]   // Ligne 49
    // ]
    this.grid = Array(gridSize).fill(null).map(() => Array(gridSize).fill(0));
    
    // Marquer les positions initiales des joueurs dans la grille
    this.players.forEach(player => {
      this.grid[player.position.y][player.position.x] = player.index + 1;
    });

    // Intervalle de temps entre chaque tick (pour la boucle de jeu)
    this.tickInterval = null;

    // Intervalle de temps entre chaque tick en millisecondes (100ms = 10 ticks/seconde)
    this.tickRate = 100;
  }

  /**
   * Retourne la couleur associée à un joueur
   */
  getPlayerColor(index) {
    const colors = ["#FF0000", "#00FF00", "#0000FF", "#FFFF00"];
    return colors[index] || "#FFFFFF";
  }

  /**
   * Retourne la position de départ d'un joueur
   */
  getStartPosition(index) {
    const margin = 5; // Marge par rapport aux bords
    const positions = [
      { x: margin, y: margin }, // Haut-gauche
      { x: this.gridSize - margin - 1, y: margin }, // Haut-droite
      { x: margin, y: this.gridSize - margin - 1 }, // Bas-gauche
      { x: this.gridSize - margin - 1, y: this.gridSize - margin - 1 } // Bas-droite
    ];
    return positions[index] || { x: margin, y: margin };
  }

  /**
   * Retourne la direction de départ d'un joueur
   */
  getStartDirection(index) {
    const directions = ["RIGHT", "LEFT", "DOWN", "UP"];
    return directions[index] || "RIGHT";
  }

  /**
   * Démarre la partie
   */
  start() {
    // Mettre à jour l'état de la partie
    this.state = "PLAYING";

    // Définir le temps de début de la partie
    this.startTime = Date.now();
    
    console.log(`[Game ${this.gameId}] Partie démarrée avec ${this.players.length} joueurs`);
    
    // Envoyer l'état initial de la partie aux joueurs
    this.broadcastGameState();
    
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

    // Vérifier les collisions
    this.checkCollisions();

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
    // Copie de la position actuelle du joueur
    const newPos = { ...player.position };

    // Déplacer le joueur dans la direction actuelle    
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

    // Mettre à jour la position du joueur
    player.position = newPos;
  }

  /**
   * Vérifie les collisions pour tous les joueurs
   */
  checkCollisions() {
    this.players.forEach(player => {
      if (!player.alive) return;

      const { x, y } = player.position;

      // Collision avec les murs
      if (x < 0 || x >= this.gridSize || y < 0 || y >= this.gridSize) {
        this.eliminatePlayer(player, "wall");
        return;
      }

      // Collision avec une trace (la sienne ou celle d'un autre)
      if (this.grid[y][x] !== 0) {
        const hitPlayerIndex = this.grid[y][x] - 1;
        this.eliminatePlayer(player, "trace", hitPlayerIndex);
        return;
      }

      // Marquer la nouvelle position du joueur dans la grille
      this.grid[y][x] = player.index + 1;
    });
  }

  /**
   * Élimine un joueur
   */
  eliminatePlayer(player, reason, killerIndex = null) {
    // Marquer le joueur comme éliminé
    player.alive = false;

    // Définir le temps de mort du joueur
    player.deathTime = Date.now();
    
    console.log(`[Game ${this.gameId}] ${player.pseudo} éliminé (${reason})`);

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
   */
  updateScores() {
    const currentTime = Date.now();
    this.players.forEach(player => {
      if (player.alive) {
        // Score = temps de survie en secondes + kills * 100
        const survivalTime = Math.floor((currentTime - this.startTime) / 1000);
        player.score = survivalTime + (player.kills * 100);
      }
    });
  }

  /**
   * Change la direction d'un joueur
   */
  changePlayerDirection(pseudo, newDirection) {
    const player = this.players.find(p => p.pseudo === pseudo);
    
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

    player.direction = newDirection;
    
    // Diffuser le changement de direction à tous les joueurs
    this.broadcastTurn(player.pseudo, newDirection);
    
    return true;
  }

  /**
   * Vérifie si la partie est terminée
   */
  isGameOver() {
    const alivePlayers = this.players.filter(p => p.alive);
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

    console.log(`[Game ${this.gameId}] Partie terminée. Gagnant: ${ranking[0].pseudo}`);

    // Envoyer les résultats de la partie aux joueurs
    this.broadcastGameEnd(ranking);
  }

  /**
   * Diffuse l'état de la partie à tous les joueurs
   * (Utilisé uniquement au démarrage de la partie)
   */
  broadcastGameState() {
    const gameState = {
      type: "INFO",
      action: "GAME_STATE",
      data: {
        gameId: this.gameId,
        state: this.state,                  // État de la partie  
        gridSize: this.gridSize,            // Taille de la grille
        players: this.players.map(p => ({   // Liste des joueurs dans la partie et pour chaque joueur :
          pseudo: p.pseudo,                     // Pseudo du joueur
          index: p.index,                       // Index du joueur
          color: p.color,                       // Couleur du joueur
          position: p.position,                 // Position du joueur
          direction: p.direction,               // Direction du joueur
          alive: p.alive,                       // Indique si le joueur est vivant
          score: p.score,                       // Score du joueur
          kills: p.kills                        // Nombre de kills du joueur
        })),
        grid: this.grid                     // Grille de jeu
      }
    };

    this.players.forEach(player => {
      try {
        player.connection.sendUTF(JSON.stringify(gameState));
      } catch (error) {
        console.error(`[Game ${this.gameId}] Erreur envoi état à ${player.pseudo}:`, error);
      }
    });
  }

  /**
   * Diffuse un changement de direction à tous les joueurs
   */
  broadcastTurn(playerPseudo, newDirection) {
    const turnMessage = {
      type: "TURN",
      idPlayer: playerPseudo,
      direction: newDirection
    };

    this.players.forEach(player => {
      try {
        player.connection.sendUTF(JSON.stringify(turnMessage));
      } catch (error) {
        console.error(`[Game ${this.gameId}] Erreur envoi turn à ${player.pseudo}:`, error);
      }
    });
  }

  /**
   * Diffuse une collision à tous les joueurs
   */
  broadcastCollision(playerPseudo, reason, killerPseudo = null) {
    let byWho;
    
    if (reason === "wall") {
      byWho = "wall";
    } else if (reason === "disconnect") {
      byWho = "disconnect";
    } else if (reason === "trace") {
      if (killerPseudo !== null && killerPseudo !== playerPseudo) {
        byWho = killerPseudo; // Collision avec un autre joueur
      } else {
        byWho = "self"; // Collision avec sa propre trace
      }
    } else {
      byWho = reason;
    }

    const collisionMessage = {
      type: "COLLISION",
      idPlayer: playerPseudo,
      byWho: byWho
    };

    this.players.forEach(player => {
      try {
        player.connection.sendUTF(JSON.stringify(collisionMessage));
      } catch (error) {
        console.error(`[Game ${this.gameId}] Erreur envoi collision à ${player.pseudo}:`, error);
      }
    });
  }

  /**
   * Diffuse la fin de partie à tous les joueurs
   */
  broadcastGameEnd(ranking) {
    const endMessage = {
      type: "SUCCESS",
      action: "GAME_END",
      message: `Partie terminée ! Gagnant : ${ranking[0].pseudo}`,
      data: {
        gameId: this.gameId,                                            // ID de la partie
        duration: Math.floor((this.endTime - this.startTime) / 1000),   // Durée de la partie en secondes
        ranking: ranking.map((p, index) => ({   // Liste des joueurs dans la partie et pour chaque joueur :
          rank: index + 1,                          // Rang du joueur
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
        console.error(`[Game ${this.gameId}] Erreur envoi fin à ${player.pseudo}:`, error);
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
      console.log(`[Game ${this.gameId}] ${pseudo} déconnecté pendant la partie`);
      this.eliminatePlayer(player, "disconnect");
    }
  }
}

module.exports = Game;