// init_db.js: Language: nodejs
// Location: config/init_db.js
// Database initialization script for the Tron Game database

const connectDB = require("./db.js");
const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

// Import models
const Player = require("../models/player.js");
const Game = require("../models/game.js");

// Example data for database seeding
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

// Sample game data (pseudos + stats)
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

// Function that creates games using ObjectId instead of pseudonyms
async function createGamesFromPseudos(gamesData) {
  for (const gameData of gamesData) {
    const playersDocs = [];

    for (const p of gameData) {
      const player = await Player.findOne({ pseudo_lower: p.pseudo.toLowerCase() });

      if (!player) {
        // console.log("Joueur introuvable pendant l'initialisation :", p.pseudo);
        continue;
      }

      // For the game record
      playersDocs.push({
        player: player._id, 
        score: p.score,
        winner: p.winner,
      });

      // Update stats
      player.stats.games_played += 1;
      player.stats.score_total += p.score;
      if (p.winner) player.stats.games_won += 1;

      await player.save();
    }

    // Create the game record
    await Game.create({
      nb_players: playersDocs.length,
      players: playersDocs,
    });
  }
}

// Database initialization
(async function initDatabase() {
  try {
    await connectDB();
    console.log("Connected to MongoDB");

    // Clear existing data
    await Player.deleteMany({});
    await Game.deleteMany({});
    // console.log("Existing data cleared");

    // Create players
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

    // Create games using ObjectId references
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
