// models/game.js: Game model schema definition

// Imports
const mongoose = require("mongoose");

/**
 * Schéma des joueurs dans une partie.
 * Stocke les performances de chaque participant.
 */
const gamePlayerSchema = new mongoose.Schema(
  {
    player: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Player",
      required: true
    },
    score: { type: Number, default: 0 },      // Score obtenu dans la partie
    winner: { type: Boolean }                 // A gagné la partie ? (non présent en SOLO)
  },
  { _id: false } // Pas d'_id pour les sous-documents
);

/**
 * Schéma principal d'une partie.
 * Contient le mode de jeu, la date et les joueurs participants.
 */
const gameSchema = new mongoose.Schema({
  date: { type: Date, default: Date.now },     // Date de la partie
  gameMode: {
    type: String,
    enum: ["SOLO", "TWO_PLAYERS", "FOUR_PLAYERS"],
    required: true
  },
  nb_players: Number,                          // Nombre de joueurs
  players: [gamePlayerSchema]                  // Liste des joueurs
});

// Index pour les requêtes courantes
gameSchema.index({ date: -1 });                    // Tri chronologique
gameSchema.index({ gameMode: 1, date: -1 });       // Filtrage par mode
gameSchema.index({ "players.player": 1 });         // Recherche par joueur

// Export the Game model
module.exports = mongoose.model("Game", gameSchema);
