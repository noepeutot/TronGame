const Player = require("../models/player.js");
const Game = require("../models/game.js");

/**
 * Fonction qui ajoute une partie et met à jour les statistiques des joueurs
 */
async function addGame(playersData) {
  // Tableau pour stocker les joueurs
  const playersDocs = [];

  for (const p of playersData) {
    const player = await Player.findOne({ pseudo_lower: p.pseudo.toLowerCase() });

    // Si le joueur n'est pas trouvé, on continue
    if (!player) continue;

    // Ajout du joueur au tableau
    playersDocs.push({
      player: player._id,
      score: p.score,
      winner: p.winner
    });

    // Mise à jour des statistiques
    player.stats.games_played += 1;
    player.stats.score_total += p.score;
    if (p.winner) player.stats.games_won += 1;

    await player.save();
  }

  // Création et sauvegarde de la partie
  const game = new Game({
    nb_players: playersDocs.length,
    players: playersDocs
  });
  await game.save();

  return {
    type: "ADD_GAME_SUCCESS",
    data: {
      message: "Partie enregistrée.",
      gameId: game._id
    }
  };
}

module.exports = { addGame };