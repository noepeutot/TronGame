/**
 * Service de gestion des parties (sauvegarde en BD).
 * Enregistre les parties terminées et met à jour les stats des joueurs par mode.
 */
const Player = require("../models/PlayerModel.js");
const Game = require("../models/GameModel.js");

/**
 * Enregistre une partie terminée et met à jour les stats des joueurs.
 * Les stats sont mises à jour pour le mode de jeu spécifique.
 * @param {Array<{pseudo: string, score: number, winner: boolean}>} playersData - Données des joueurs
 * @param {string} gameMode - Mode de jeu (SOLO, TWO_PLAYERS, FOUR_PLAYERS)
 * @returns {Promise<Object>} Résultat {type, data}
 */
async function addGame(playersData, gameMode) {
  const playersDocs = [];

  for (const p of playersData) {
    // Recherche du joueur en BD
    const player = await Player.findOne({ pseudo_lower: p.pseudo.toLowerCase() });
    if (!player) continue;

    // Préparer les données pour la partie
    playersDocs.push({ player: player._id, score: p.score, winner: p.winner });

    // Mise à jour des statistiques du joueur pour ce mode
    if (player.stats && player.stats[gameMode]) {
      player.stats[gameMode].games_played += 1;
      player.stats[gameMode].score_total += p.score;
      if (p.winner) player.stats[gameMode].games_won += 1;
    }

    await player.save();
  }

  // Création de la partie en BD avec le gameMode
  const game = new Game({
    gameMode,
    nb_players: playersDocs.length,
    players: playersDocs
  });
  await game.save();

  return {
    type: "ADD_GAME_SUCCESS",
    data: { message: "Partie enregistrée.", gameId: game._id, gameMode }
  };
}

module.exports = { addGame };