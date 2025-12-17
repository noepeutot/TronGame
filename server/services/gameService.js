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
    const playerDoc = { player: player._id, score: p.score };
    // En mode SOLO, on n'ajoute pas le champ winner (pas de concept de victoire)
    if (gameMode !== 'SOLO') {
      playerDoc.winner = p.winner;
    }
    playersDocs.push(playerDoc);

    // Mise à jour des statistiques du joueur pour ce mode
    if (player.stats && player.stats[gameMode]) {
      player.stats[gameMode].games_played += 1;
      player.stats[gameMode].score_total += p.score;
      // En mode SOLO, il n'y a pas de concept de victoire
      if (p.winner && gameMode !== 'SOLO') player.stats[gameMode].games_won += 1;
    }

    // Mise à jour du meilleur score (max) global et par mode
    if (!player.maxScore) player.maxScore = {};
    const currentGlobal = player.maxScore.global || 0;
    const currentModeMax = player.maxScore[gameMode] || 0;
    if (p.score > currentGlobal) player.maxScore.global = p.score;
    if (p.score > currentModeMax) player.maxScore[gameMode] = p.score;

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

/**
 * Récupère l'historique des parties d'un joueur (solo + multi).
 * Une partie est affichée si le joueur a participé à la partie.
 * @param {string} pseudo - Pseudo du joueur connecté
 * @returns {Promise<Object>} Résultat {type, data}
 */
async function getPlayerHistory(pseudo) {
  const player = await Player.findOne({
    pseudo_lower: pseudo.toLowerCase()
  });

  if (!player) {
    return {
      type: "PLAYER_HISTORY_ERROR",
      data: { message: "Joueur introuvable." }
    };
  }

  const games = await Game.find({
    "players.player": player._id
  })
    .sort({ date: -1 })
    .populate("players.player", "pseudo")
    .lean();

  const history = games.map(game => {
    // Infos communes
    const base = {
      date: game.date,
      gameMode: game.gameMode
    };

    // SOLO → score du joueur connecté uniquement
    if (game.gameMode === "SOLO") {
      const me = game.players.find(
        p => p.player._id.toString() === player._id.toString()
      );

      return {
        ...base,
        score: me?.score ?? 0
      };
    }

    // MULTI → tous les joueurs
    return {
      ...base,
      players: game.players.map(p => ({
        pseudo: p.player.pseudo,
        score: p.score,
        winner: p.winner
      }))
    };
  });

  return {
    type: "PLAYER_HISTORY",
    data: history
  };
}


module.exports = { addGame, getPlayerHistory };