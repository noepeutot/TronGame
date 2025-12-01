// services/playerService.js
// Service functions related to player management

// Imports
const bcrypt = require("bcrypt");
const Player = require("../models/player.js");

// Create a new player
async function createPlayer(pseudo, password) {
  // Normalize pseudo to lowercase for uniqueness check
  const pseudoLower = pseudo.toLowerCase();

  // Check if pseudo already exists
  const existing = await Player.findOne({ pseudo_lower: pseudoLower });
  if (existing) {
    return {
      type: "error",
      action: "register",
      message: "Pseudo déjà existant."
    };
  }

  // Hash the password
  const hashed = await bcrypt.hash(password, 10);

  // Create and save the new player
  await Player.create({
    pseudo,
    pseudo_lower: pseudoLower,
    password: hashed
  });

  return {
    type: "success",
    action: "register",
    message: `Joueur ${pseudo} créé.`
  };
}


// Check player login
async function checkLogin(pseudo, password) {
  // Normalize pseudo to lowercase for search
  const pseudoLower = pseudo.toLowerCase();

  // Find player by pseudo
  const player = await Player.findOne({ pseudo_lower: pseudoLower });

  // If player not found
  if (!player) {
    return {
      type: "error",
      action: "login",
      message: "Pseudo introuvable."
    };
  }

  // Compare provided password with stored hash
  const match = await bcrypt.compare(password, player.password);

  // If password does not match
  if (!match) {
    return {
      type: "error",
      action: "login",
      message: "Mot de passe incorrect."
    };
  }

  // Update last login timestamp
  player.last_login = new Date();
  await player.save();

  // Successful login
  return {
    type: "success",
    action: "login",
    message: "Connexion réussie."
  };
}


// Get leaderboard data
async function getLeaderboard(limit = 10) {
  // Fetch players sorted by total score in descending order
  let players = await Player.find(
    {},
    {
      pseudo: 1,
      stats: 1,
      _id: 0
    }
  ).sort({ "stats.score_total": -1 });

  // Calculate rank + winrate
  players = players.map((player, index) => {
    const played = player.stats.games_played;
    const won = player.stats.games_won;

    const winrate =
      played > 0 ? Math.round((won / played) * 100) : 0;

    // Return player data with rank and winrate
    return {
      rank: index + 1,
      pseudo: player.pseudo,
      score: player.stats.score_total,
      winrate: winrate
    };
  });

  // Limit to X players
  players = players.slice(0, limit);

  // Return leaderboard data
  return {
    type: "success",
    action: "leaderboard",
    data: players
  };
}

module.exports = {createPlayer,checkLogin,getLeaderboard};
