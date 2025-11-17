// models/player.js: Player model schema definition

// Imports
const mongoose = require("mongoose");

// Main player schema
const playerSchema = new mongoose.Schema({
  pseudo: { type: String, required: true}, // Unique username
  pseudo_lower: { type: String, required: true, unique: true }, // Lowercase for case-insensitive search
  password: { type: String, required: true }, // Hashed password
  // Player statistics:
  stats: {
    games_played: { type: Number, default: 0 }, // total games
    games_won: { type: Number, default: 0 }, // total wins
    score_total: { type: Number, default: 0 } // accumulated score
  },
  created_at: { type: Date, default: Date.now }, // Account creation date
  last_login: { type: Date, default: null } // Last login timestamp
});

// Indexes
playerSchema.index({ "stats.score_total": -1 }); // desc
playerSchema.index({ created_at: 1 }); // asc

// Export the Player model
module.exports = mongoose.model("Player", playerSchema);

