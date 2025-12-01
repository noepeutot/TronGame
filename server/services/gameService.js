// services/gameService.js
// Service functions related to game management

// Imports
const Player = require("../models/player.js");
const Game = require("../models/game.js");

// Add a new game and update player statistics
async function addGame(playersData) {
  // playersData is an array of objects: { pseudo, score, winner }
  const playersDocs = [];

  // Process each player in the game
  for (const p of playersData) {
    const player = await Player.findOne({ pseudo_lower: p.pseudo.toLowerCase() });
    if (!player) continue; // Skip if player not found

    // For the game: store the ObjectId
    playersDocs.push({
      player: player._id,
      score: p.score,
      winner: p.winner
    });

    // For the stats: update as before
    player.stats.games_played += 1;
    player.stats.score_total += p.score;
    if (p.winner) player.stats.games_won += 1;

    await player.save();
  }

  // Create and save the new game
  const game = new Game({
    nb_players: playersDocs.length,
    players: playersDocs
  });
  await game.save();

  return {
    type: "success",
    action: "addGame",
    message: "Partie enregistrée.",
    data: { gameId: game._id }
  };
}

module.exports = { addGame };
