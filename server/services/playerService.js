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
      type: "REGISTER_ERROR",
      data: {
        message: "Pseudo déjà existant."
      }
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
    type: "REGISTER_SUCCESS",
    data: {
      message: `Joueur ${pseudo} créé.`
    }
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
      type: "LOGIN_ERROR",
      data: {
        message: "Pseudo introuvable."
      }
    };
  }

  // Compare provided password with stored hash
  const match = await bcrypt.compare(password, player.password);

  // If password does not match
  if (!match) {
    return {
      type: "LOGIN_ERROR",
      data: {
        message: "Mot de passe incorrect."
      }
    };
  }

  // Update last login timestamp
  player.last_login = new Date();
  await player.save();

  // Successful login
  return {
    type: "LOGIN_SUCCESS",
    data: {
      message: "Connexion réussie."
    }
  };
}



// Get full leaderboard (no limit)
async function getLeaderboard() {
  // Fetch ALL players sorted by total score in descending order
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

    const winrate = played > 0 ? Math.round((won / played) * 100) : 0;

    return {
      rank: index + 1,
      pseudo: player.pseudo,
      score: player.stats.score_total,
      winrate: winrate
    };
  });

  // Return ALL players
  return {
    type: "LEADERBOARD_SUCCESS",
    data: {
      players: players
    }
  };
}


// Get leaderboard data FOR ONE player
async function getPlayerRank(pseudo) {
  // Fetch ALL players sorted by total score
  let players = await Player.find(
    {},
    { pseudo: 1, stats: 1, _id: 0 }
  ).sort({ "stats.score_total": -1 });

  // Compute ranks + winrates
  players = players.map((player, index) => {
    const played = player.stats.games_played;
    const won = player.stats.games_won;

    const winrate = played > 0 ? Math.round((won / played) * 100) : 0;

    return {
      rank: index + 1,
      pseudo: player.pseudo,
      score: player.stats.score_total,
      winrate: winrate
    };
  });

  // Find the requested player
  const playerData = players.find(p => p.pseudo === pseudo);

  if (!playerData) {
    return {
      type: "error",
      action: "player_rank",
      message: "Player not found"
    };
  }

  // Return ONLY that player's ranking
  return {
    type: "success",
    action: "player_rank",
    data: playerData
  };
}

module.exports = {createPlayer,checkLogin,getLeaderboard,getPlayerRank};