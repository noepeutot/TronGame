// config/db.js
// MongoDB connection setup

// config/db.js

const mongoose = require("mongoose");

async function connectDB() {
  try {
    await mongoose.connect("mongodb://127.0.0.1:27017/tronDB");
    console.log("Connexion MongoDB OK");
  } catch (err) {
    console.error("Erreur MongoDB :", err);
  }
}

module.exports = connectDB;
