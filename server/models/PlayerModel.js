const mongoose = require("mongoose");

/**
 * Schéma des statistiques pour le mode SOLO.
 * En SOLO, il n'y a pas de concept de victoire.
 */
const soloStatsSchema = new mongoose.Schema({
  games_played: { type: Number, default: 0 },  // Parties jouées en solo
  score_total: { type: Number, default: 0 }    // Score cumulé en solo
}, { _id: false });

/**
 * Schéma des statistiques pour les modes multijoueurs.
 * Utilisé pour TWO_PLAYERS et FOUR_PLAYERS.
 */
const multiStatsSchema = new mongoose.Schema({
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

  // Meilleur score (max) enregistré
  // - global : tous modes confondus
  // - par mode : meilleur score pour chaque mode
  maxScore: {
    global: { type: Number, default: 0 },
    SOLO: { type: Number, default: 0 },
    TWO_PLAYERS: { type: Number, default: 0 },
    FOUR_PLAYERS: { type: Number, default: 0 }
  },

  // Statistiques par mode de jeu
  stats: {
    SOLO: { type: soloStatsSchema, default: () => ({}) },
    TWO_PLAYERS: { type: multiStatsSchema, default: () => ({}) },
    FOUR_PLAYERS: { type: multiStatsSchema, default: () => ({}) }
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
