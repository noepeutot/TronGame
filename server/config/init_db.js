/**
 * Fichier d'initialisation de la base de données pour avoir des données de test.
 * Crée des joueurs et des parties de test avec différents modes de jeu.
 */

const connectDB = require("./db.js");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

// Import des modèles
const Player = require("../models/PlayerModel.js");
const Game = require("../models/GameModel.js");

// Données de test pour les joueurs
const examplePlayers = [
  { pseudo: "player1", password: "1234" },
  { pseudo: "player2", password: "1234" },
  { pseudo: "player3", password: "1234" },
  { pseudo: "player4", password: "1234" },
  { pseudo: "player5", password: "1234" },
  { pseudo: "player6", password: "1234" },
  { pseudo: "player7", password: "1234" },
  { pseudo: "player8", password: "1234" },
];

/**
 * Données de test pour les parties.
 * Chaque objet contient le gameMode et la liste des joueurs avec leurs scores.
 */
const exampleGames = [
  // ==================== PARTIES SOLO ====================
  // player1
  { gameMode: "SOLO", players: [{ pseudo: "player1", score: 320 }] },
  { gameMode: "SOLO", players: [{ pseudo: "player1", score: 450 }] },
  { gameMode: "SOLO", players: [{ pseudo: "player1", score: 280 }] },

  // player2
  { gameMode: "SOLO", players: [{ pseudo: "player2", score: 150 }] },
  { gameMode: "SOLO", players: [{ pseudo: "player2", score: 380 }] },

  // player3
  { gameMode: "SOLO", players: [{ pseudo: "player3", score: 520 }] },
  { gameMode: "SOLO", players: [{ pseudo: "player3", score: 640 }] },
  { gameMode: "SOLO", players: [{ pseudo: "player3", score: 580 }] },

  // player4
  { gameMode: "SOLO", players: [{ pseudo: "player4", score: 90 }] },

  // ==================== PARTIES 2 PLAYERS ====================
  // Duel player1 vs player3
  {
    gameMode: "TWO_PLAYERS",
    players: [
      { pseudo: "player1", score: 280, winner: true },
      { pseudo: "player3", score: 210, winner: false }
    ]
  },
  {
    gameMode: "TWO_PLAYERS",
    players: [
      { pseudo: "player3", score: 320, winner: true },
      { pseudo: "player1", score: 280, winner: false }
    ]
  },

  // Duel player4 vs player2
  {
    gameMode: "TWO_PLAYERS",
    players: [
      { pseudo: "player4", score: 400, winner: true },
      { pseudo: "player2", score: 180, winner: false }
    ]
  },
  {
    gameMode: "TWO_PLAYERS",
    players: [
      { pseudo: "player4", score: 350, winner: true },
      { pseudo: "player2", score: 290, winner: false }
    ]
  },
  {
    gameMode: "TWO_PLAYERS",
    players: [
      { pseudo: "player2", score: 420, winner: true },
      { pseudo: "player4", score: 380, winner: false }
    ]
  },

  // Duel player5 vs player6
  {
    gameMode: "TWO_PLAYERS",
    players: [
      { pseudo: "player5", score: 300, winner: true },
      { pseudo: "player6", score: 250, winner: false }
    ]
  },

  // ==================== PARTIES 4 PLAYERS ====================
  // Partie 1
  {
    gameMode: "FOUR_PLAYERS",
    players: [
      { pseudo: "player1", score: 500, winner: true },
      { pseudo: "player2", score: 350, winner: false },
      { pseudo: "player3", score: 200, winner: false },
      { pseudo: "player4", score: 100, winner: false }
    ]
  },
  // Partie 2
  {
    gameMode: "FOUR_PLAYERS",
    players: [
      { pseudo: "player3", score: 450, winner: true },
      { pseudo: "player1", score: 300, winner: false },
      { pseudo: "player4", score: 250, winner: false },
      { pseudo: "player2", score: 150, winner: false }
    ]
  },
  // Partie 3
  {
    gameMode: "FOUR_PLAYERS",
    players: [
      { pseudo: "player5", score: 600, winner: true },
      { pseudo: "player6", score: 420, winner: false },
      { pseudo: "player7", score: 310, winner: false },
      { pseudo: "player8", score: 180, winner: false }
    ]
  },
  // Partie 4
  {
    gameMode: "FOUR_PLAYERS",
    players: [
      { pseudo: "player2", score: 480, winner: true },
      { pseudo: "player5", score: 390, winner: false },
      { pseudo: "player6", score: 280, winner: false },
      { pseudo: "player8", score: 150, winner: false }
    ]
  },
  // Partie 5 - tous les joueurs
  {
    gameMode: "FOUR_PLAYERS",
    players: [
      { pseudo: "player7", score: 550, winner: true },
      { pseudo: "player8", score: 400, winner: false },
      { pseudo: "player1", score: 320, winner: false },
      { pseudo: "player2", score: 210, winner: false }
    ]
  }
];

/**
 * Crée les parties en utilisant les ObjectId des joueurs.
 * Met à jour les stats par mode de jeu pour chaque joueur, incluant score_max.
 * @param {Array} gamesData - Données des parties à créer
 */
async function createGamesFromPseudos(gamesData) {
  for (const gameData of gamesData) {
    const playersDocs = [];

    for (const p of gameData.players) {
      const player = await Player.findOne({ pseudo_lower: p.pseudo.toLowerCase() });

      if (!player) {
        console.warn("Joueur " + p.pseudo + " non trouvé, ignoré");
        continue;
      }

      // Ajout des joueurs pour la partie
      const playerDoc = {
        player: player._id,
        score: p.score
      };
      // En mode SOLO, on n'ajoute pas le champ winner (pas de concept de victoire)
      if (gameData.gameMode !== 'SOLO' && p.winner !== undefined) {
        playerDoc.winner = p.winner;
      }
      playersDocs.push(playerDoc);

      // Mise à jour des stats du joueur pour ce mode
      const mode = gameData.gameMode;
      if (player.stats && player.stats[mode]) {
        player.stats[mode].games_played += 1;
        player.stats[mode].score_total += p.score;

        // Mise à jour du score_max si le score actuel est supérieur
        if (p.score > (player.stats[mode].score_max || 0)) {
          player.stats[mode].score_max = p.score;
        }

        // En mode SOLO, il n'y a pas de concept de victoire
        if (p.winner && mode !== 'SOLO') {
          player.stats[mode].games_won += 1;
        }
      }

      await player.save();
    }

    // Création de la partie avec le gameMode
    await Game.create({
      gameMode: gameData.gameMode,
      nb_players: playersDocs.length,
      players: playersDocs,
    });
  }
}

// Initialisation de la base de données
(async function initDatabase() {
  try {
    await connectDB();
    console.log("Connected to MongoDB");

    // Suppression des données existantes
    await Player.deleteMany({});
    await Game.deleteMany({});

    // Création des joueurs
    const hashedPassword = await bcrypt.hash("1234", 10);
    for (const player of examplePlayers) {
      await Player.create({
        pseudo: player.pseudo,
        pseudo_lower: player.pseudo.toLowerCase(),
        password: hashedPassword,
      });
    }

    // Création des parties
    await createGamesFromPseudos(exampleGames);
    console.log(exampleGames.length + " parties créées");

    console.log("Database initialized successfully.");
  } catch (err) {
    console.error("Error initializing database:", err);
  } finally {
    await mongoose.connection.close();
    console.log("Connection closed");
  }
})();
