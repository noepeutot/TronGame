/**
 * Service de gestion des joueurs (authentification, stats, leaderboard).
 * Gère les opérations liées aux joueurs en base de données.
 */
const bcrypt = require("bcrypt");
const Player = require("../models/player.js");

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

  // Création du joueur en BD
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
 * Récupère le classement de tous les joueurs.
 * Trié par score total décroissant.
 * @returns {Promise<Object>} Résultat {type, data: {players}}
 */
async function getLeaderboard() {
  // Récupérer tous les joueurs triés par score
  let players = await Player.find({}, { pseudo: 1, stats: 1, _id: 0 })
    .sort({ "stats.score_total": -1 });

  // Formater les données (rang, winrate)
  players = players.map((player, index) => {
    const played = player.stats.games_played;
    const won = player.stats.games_won;
    const winrate = played > 0 ? Math.round((won / played) * 100) : 0;

    return { rank: index + 1, pseudo: player.pseudo, score: player.stats.score_total, winrate };
  });

  return { type: "LEADERBOARD_SUCCESS", data: { players } };
}

/**
 * Récupère le rang d'un joueur spécifique.
 * @param {string} pseudo - Pseudo du joueur
 * @returns {Promise<Object>} Résultat {type, data}
 */
async function getPlayerRank(pseudo) {
  let players = await Player.find({}, { pseudo: 1, stats: 1, _id: 0 })
    .sort({ "stats.score_total": -1 });

  players = players.map((player, index) => {
    const played = player.stats.games_played;
    const won = player.stats.games_won;
    const winrate = played > 0 ? Math.round((won / played) * 100) : 0;

    return { rank: index + 1, pseudo: player.pseudo, score: player.stats.score_total, winrate };
  });

  const playerData = players.find(p => p.pseudo === pseudo);
  if (!playerData) {
    return { type: "PLAYER_RANK_ERROR", data: { message: "Joueur introuvable." } };
  }

  return { type: "PLAYER_RANK_SUCCESS", data: playerData };
}

module.exports = { createPlayer, checkLogin, getLeaderboard, getPlayerRank };