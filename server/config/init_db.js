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
  // Parties SOLO (pas de winner en solo)
  {
    gameMode: "SOLO",
    players: [{ pseudo: "player1", score: 320 }]
  },
  {
    gameMode: "SOLO",
    players: [{ pseudo: "player2", score: 150 }]
  },
  // Parties 2 PLAYERS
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
      { pseudo: "player4", score: 400, winner: true },
      { pseudo: "player2", score: 180, winner: false }
    ]
  },
  // Parties 4 PLAYERS
  {
    gameMode: "FOUR_PLAYERS",
    players: [
      { pseudo: "player5", score: 500, winner: true },
      { pseudo: "player6", score: 350, winner: false },
      { pseudo: "player7", score: 200, winner: false },
      { pseudo: "player8", score: 100, winner: false }
    ]
  },
  {
    gameMode: "FOUR_PLAYERS",
    players: [
      { pseudo: "player3", score: 450, winner: true },
      { pseudo: "player1", score: 300, winner: false },
      { pseudo: "player4", score: 250, winner: false },
      { pseudo: "player2", score: 150, winner: false }
    ]
  }
];

/**
 * Crée les parties en utilisant les ObjectId des joueurs.
 * Met à jour les stats par mode de jeu pour chaque joueur.
 * @param {Array} gamesData - Données des parties à créer
 */
async function createGamesFromPseudos(gamesData) {
  for (const gameData of gamesData) {
    const playersDocs = [];

    for (const p of gameData.players) {
      const player = await Player.findOne({ pseudo_lower: p.pseudo.toLowerCase() });

      if (!player) {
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
        // En mode SOLO, il n'y a pas de concept de victoire
        if (p.winner && mode !== 'SOLO') player.stats[mode].games_won += 1;
      }

      // Mise à jour du meilleur score (max) global et par mode
      // (les champs sont defaultés à 0 dans le modèle)
      if (!player.maxScore) player.maxScore = {};
      const currentGlobal = player.maxScore.global || 0;
      const currentModeMax = player.maxScore[mode] || 0;
      if (p.score > currentGlobal) player.maxScore.global = p.score;
      if (p.score > currentModeMax) player.maxScore[mode] = p.score;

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
    console.log(`${examplePlayers.length} joueurs créés`);

    // Création des parties
    await createGamesFromPseudos(exampleGames);
    console.log(`${exampleGames.length} parties créées`);

    console.log("Database initialized successfully.");
  } catch (err) {
    console.error("Error initializing database:", err);
  } finally {
    await mongoose.connection.close();
    console.log("Connection closed");
  }
})();
