// models/player.js: Player model schema definition

// Imports
const mongoose = require("mongoose");

/**
 * Schéma des statistiques par mode de jeu.
 * Utilisé pour suivre les performances d'un joueur dans chaque mode.
 */
const modeStatsSchema = new mongoose.Schema({
  games_played: { type: Number, default: 0 },  // Parties jouées dans ce mode
  games_won: { type: Number, default: 0 },     // Parties gagnées dans ce mode
  score_total: { type: Number, default: 0 }    // Score cumulé dans ce mode
}, { _id: false });

/**
 * Schéma principal du joueur.
 * Contient les informations d'authentification et les statistiques par mode de jeu.
 */
const playerSchema = new mongoose.Schema({
  pseudo: { type: String, required: true },                     // Nom d'affichage
  pseudo_lower: { type: String, required: true, unique: true }, // Lowercase pour recherche
  password: { type: String, required: true },                   // Mot de passe hashé

  // Statistiques par mode de jeu
  stats: {
    SOLO: { type: modeStatsSchema, default: () => ({}) },
    TWO_PLAYERS: { type: modeStatsSchema, default: () => ({}) },
    FOUR_PLAYERS: { type: modeStatsSchema, default: () => ({}) }
  },

  created_at: { type: Date, default: Date.now }, // Date de création du compte
  last_login: { type: Date, default: null }      // Dernière connexion
});

// Index pour le classement par mode (score décroissant)
playerSchema.index({ "stats.SOLO.score_total": -1 });
playerSchema.index({ "stats.TWO_PLAYERS.score_total": -1 });
playerSchema.index({ "stats.FOUR_PLAYERS.score_total": -1 });
playerSchema.index({ created_at: 1 });

// Export the Player model
module.exports = mongoose.model("Player", playerSchema);
