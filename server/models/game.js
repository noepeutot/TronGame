// models/game.js: Game model schema definition

// Imports
const mongoose = require("mongoose");

// Sub-document schema for players in a game
const gamePlayerSchema = new mongoose.Schema(
  {
    player: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Player",
      required: true
    },
    score: { type: Number, default: 0 },
    winner: { type: Boolean, default: false }
  },
  { _id: false } // No separate _id for sub-documents
);

// Main game schema
const gameSchema = new mongoose.Schema({
  date: { type: Date, default: Date.now }, // Game date
  nb_players: Number,
  players: [gamePlayerSchema]
});

// Indexes
gameSchema.index({ date: -1 });
gameSchema.index({ "players.player": 1 }); // For querying games by player

// Export the Game model
module.exports = mongoose.model("Game", gameSchema);
