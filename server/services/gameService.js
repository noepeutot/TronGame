/**
 * Service de gestion des parties (sauvegarde en BD).
 */
const Player = require("../models/player.js");
const Game = require("../models/game.js");

/**
 * Enregistre une partie terminée et met à jour les stats des joueurs.
 * @param {Array} playersData - Données des joueurs [{pseudo, score, winner}]
 * @returns {Promise<Object>} Résultat {type, data}
 */
async function addGame(playersData) {
  const playersDocs = [];

  for (const p of playersData) {
    // Recherche du joueur en BD
    const player = await Player.findOne({ pseudo_lower: p.pseudo.toLowerCase() });
    if (!player) continue;

    // Préparer les données pour la partie
    playersDocs.push({ player: player._id, score: p.score, winner: p.winner });

    // Mise à jour des statistiques du joueur
    player.stats.games_played += 1;
    player.stats.score_total += p.score;
    if (p.winner) player.stats.games_won += 1;

    await player.save();
  }

  // Création de la partie en BD
  const game = new Game({ nb_players: playersDocs.length, players: playersDocs });
  await game.save();

  return { type: "ADD_GAME_SUCCESS", data: { message: "Partie enregistrée.", gameId: game._id } };
}

module.exports = { addGame };