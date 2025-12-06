/**
 * Fichier d'initialisation de la base de données pour avoir des données de test
 */

const connectDB = require("./db.js");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

// Import des modèles
const Player = require("../models/player.js");
const Game = require("../models/game.js");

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

// Données de test pour les parties
const exampleGames = [
  [
    { pseudo: "player1", score: 320, winner: true },
    { pseudo: "player2", score: 210, winner: false },
  ],
  [
    { pseudo: "player3", score: 400, winner: true },
    { pseudo: "player4", score: 180, winner: false },
  ],
  [
    { pseudo: "player5", score: 500, winner: true },
    { pseudo: "player6", score: 150, winner: false },
  ],
];

// Fonction qui crée les parties en utilisant les ObjectId au lieu des pseudonyms
async function createGamesFromPseudos(gamesData) {
  for (const gameData of gamesData) {
    const playersDocs = [];

    for (const p of gameData) {
      const player = await Player.findOne({ pseudo_lower: p.pseudo.toLowerCase() });

      if (!player) {
        // console.log("Joueur introuvable pendant l'initialisation :", p.pseudo);
        continue;
      }

      // Ajout des joueurs pour la partie
      playersDocs.push({
        player: player._id,
        score: p.score,
        winner: p.winner,
      });

      // Mise à jour des stats du joueur
      player.stats.games_played += 1;
      player.stats.score_total += p.score;
      if (p.winner) player.stats.games_won += 1;

      await player.save();
    }

    // Création de la partie
    await Game.create({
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
    // console.log("Existing data cleared");

    // Création des joueurs
    // console.log("Creating players...");
    const hashedPassword = await bcrypt.hash("1234", 10);
    for (const player of examplePlayers) {
      await Player.create({
        pseudo: player.pseudo,
        pseudo_lower: player.pseudo.toLowerCase(),
        password: hashedPassword,
      });
    }
    // console.log("Players created");

    // Création des parties
    // console.log("Creating games...");
    await createGamesFromPseudos(exampleGames);
    // console.log("Games created");

    console.log("Database initialized successfully.");
  } catch (err) {
    console.error("Error initializing database:", err);
  } finally {
    await mongoose.connection.close();
    console.log("Connection closed");
  }
})();
