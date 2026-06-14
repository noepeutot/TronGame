/**
 * Configuration de la connexion MongoDB.
 */
const mongoose = require("mongoose");

/**
 * Connecte l'application à la base de données MongoDB.
 * @returns {Promise<void>}
 */
async function connectDB() {
  try {
    await mongoose.connect("mongodb://127.0.0.1:27017/tronDB");
    console.log("[DB] Connexion MongoDB OK");
  } catch (err) {
    console.error("[DB] Erreur MongoDB :", err);
  }
}

module.exports = connectDB;
