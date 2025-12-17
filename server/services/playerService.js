/**
 * Service de gestion des joueurs (authentification, stats, leaderboard).
 * Gère les opérations liées aux joueurs en base de données.
 */
const bcrypt = require("bcrypt");
const Player = require("../models/PlayerModel.js");

/** Modes de jeu valides pour le leaderboard */
const VALID_GAME_MODES = ["SOLO", "TWO_PLAYERS", "FOUR_PLAYERS"];

/**
 * Crée un nouveau joueur dans la base de données.
 * @param {string} pseudo - Pseudo du joueur
 * @param {string} password - Mot de passe en clair
 * @returns {Promise<Object>} Résultat {type, data}
 */
async function createPlayer(pseudo, password) {
  const pseudoLower = pseudo.toLowerCase();

  // Vérifier unicité du pseudo
  const existing = await Player.findOne({ pseudo_lower: pseudoLower });
  if (existing) {
    return { type: "REGISTER_ERROR", data: { message: "Ce pseudo est déjà utilisé." } };
  }

  // Validation longueur pseudo
  if (pseudo.length < 4) {
    return { type: "REGISTER_ERROR", data: { message: "Le pseudo doit contenir au moins 4 caractères." } };
  }

  // Validation longueur mot de passe
  if (password.length < 4) {
    return { type: "REGISTER_ERROR", data: { message: "Le mot de passe doit contenir au moins 4 caractères." } };
  }

  // Hash du mot de passe (bcrypt, 10 rounds)
  const hashed = await bcrypt.hash(password, 10);

  // Création du joueur en BD (stats initialisées par défaut via le schéma)
  await Player.create({ pseudo, pseudo_lower: pseudoLower, password: hashed });

  return { type: "REGISTER_SUCCESS", data: { message: `Joueur ${pseudo} créé.` } };
}

/**
 * Vérifie les identifiants de connexion d'un joueur.
 * @param {string} pseudo - Pseudo du joueur
 * @param {string} password - Mot de passe en clair
 * @returns {Promise<Object>} Résultat {type, data}
 */
async function checkLogin(pseudo, password) {
  const pseudoLower = pseudo.toLowerCase();

  // Recherche du joueur en BD
  const player = await Player.findOne({ pseudo_lower: pseudoLower });
  if (!player) {
    return { type: "LOGIN_ERROR", data: { message: "Pseudo introuvable." } };
  }

  // Vérification du mot de passe
  const match = await bcrypt.compare(password, player.password);
  if (!match) {
    return { type: "LOGIN_ERROR", data: { message: "Mot de passe incorrect." } };
  }

  // Mise à jour du dernier login
  player.last_login = new Date();
  await player.save();

  return { type: "LOGIN_SUCCESS", data: { message: "Connexion réussie." } };
}

/**
 * Récupère le classement des joueurs pour un mode de jeu spécifique.
 * Trié par score total décroissant.
 * @param {string} [gameMode="FOUR_PLAYERS"] - Mode de jeu à filtrer
 * @returns {Promise<Object>} Résultat {type, data: {players, gameMode}}
 */
async function getLeaderboard(gameMode = "FOUR_PLAYERS") {
  // Valider le mode de jeu
  if (!VALID_GAME_MODES.includes(gameMode)) {
    gameMode = "FOUR_PLAYERS";
  }

  // Chemin vers les stats du mode demandé
  const statsPath = `stats.${gameMode}`;

  // Récupérer tous les joueurs triés par score du mode
  // NB: maxScore est nécessaire côté client (colonne "Score max")
  let players = await Player.find({}, { pseudo: 1, stats: 1, maxScore: 1, _id: 0 })
    .sort({ [`${statsPath}.score_total`]: -1 });

  // Formater les données (rang, winrate) pour le mode spécifique
  players = players.map((player, index) => {
    const modeStats = player.stats?.[gameMode] || { games_played: 0, games_won: 0, score_total: 0 };
    const played = modeStats.games_played || 0;
    const won = modeStats.games_won || 0;
    // En mode SOLO, pas de winrate (pas de concept de victoire)
    const winrate = gameMode === 'SOLO' ? '-' : (played > 0 ? Math.round((won / played) * 100) : 0);

    return {
      rank: index + 1,
      pseudo: player.pseudo,
      score: modeStats.score_total || 0,
      maxScore: player.maxScore?.[gameMode] || 0,
      winrate
    };
  });

  return { type: "LEADERBOARD_SUCCESS", data: { players, gameMode } };
}

/**
 * Récupère le rang d'un joueur spécifique pour un mode de jeu.
 * @param {string} pseudo - Pseudo du joueur
 * @param {string} [gameMode="FOUR_PLAYERS"] - Mode de jeu à filtrer
 * @returns {Promise<Object>} Résultat {type, data}
 */
async function getPlayerRank(pseudo, gameMode = "FOUR_PLAYERS") {
  // Valider le mode de jeu
  if (!VALID_GAME_MODES.includes(gameMode)) {
    gameMode = "FOUR_PLAYERS";
  }

  // Chemin vers les stats du mode demandé
  const statsPath = `stats.${gameMode}`;

  let players = await Player.find({}, { pseudo: 1, stats: 1, _id: 0 })
    .sort({ [`${statsPath}.score_total`]: -1 });

  players = players.map((player, index) => {
    const modeStats = player.stats?.[gameMode] || { games_played: 0, games_won: 0, score_total: 0 };
    const played = modeStats.games_played || 0;
    const won = modeStats.games_won || 0;
    // En mode SOLO, pas de winrate (pas de concept de victoire)
    const winrate = gameMode === 'SOLO' ? '-' : (played > 0 ? Math.round((won / played) * 100) : 0);

    return {
      rank: index + 1,
      pseudo: player.pseudo,
      score: modeStats.score_total || 0,
      winrate
    };
  });

  const playerData = players.find(p => p.pseudo === pseudo);
  if (!playerData) {
    return { type: "PLAYER_RANK_ERROR", data: { message: "Joueur introuvable." } };
  }

  return { type: "PLAYER_RANK_SUCCESS", data: { ...playerData, gameMode } };
}

module.exports = { createPlayer, checkLogin, getLeaderboard, getPlayerRank };