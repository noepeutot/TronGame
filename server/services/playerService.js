const bcrypt = require("bcrypt");
const Player = require("../models/player.js");

/*
 * Création d'un nouveau joueur
 */
async function createPlayer(pseudo, password) {
  // Normalisation du pseudo pour vérification de l'unicité
  const pseudoLower = pseudo.toLowerCase();

  // Vérification si le pseudo existe déjà
  const existing = await Player.findOne({ pseudo_lower: pseudoLower });
  if (existing) {
    return {
      type: "REGISTER_ERROR",
      data: {
        message: "Ce pseudo est déjà utilisé."
      }
    };
  }

  // Vérifier que le pseudo dépasse 4 caractères
  if (pseudo.length < 4) {
    return {
      type: "REGISTER_ERROR",
      data: {
        message: "Le pseudo doit contenir au moins 4 caractères."
      }
    };
  }

  // Vérifier que le mot de passe dépasse 4 caractères
  if (password.length < 4) {
    return {
      type: "REGISTER_ERROR",
      data: {
        message: "Le mot de passe doit contenir au moins 4 caractères."
      }
    };
  }

  // Hachage du mot de passe
  const hashed = await bcrypt.hash(password, 10);

  // Création et sauvegarde du nouveau joueur
  await Player.create({
    pseudo,
    pseudo_lower: pseudoLower,
    password: hashed
  });

  return {
    type: "REGISTER_SUCCESS",
    data: {
      message: 'Joueur ' + pseudo + ' créé.'
    }
  };
}


/*
 * Vérification de la connexion d'un joueur
 */
async function checkLogin(pseudo, password) {
  // Normalisation du pseudo pour la recherche
  const pseudoLower = pseudo.toLowerCase();

  // Recherche du joueur par pseudo
  const player = await Player.findOne({ pseudo_lower: pseudoLower });

  // Si le joueur n'est pas trouvé
  if (!player) {
    return {
      type: "LOGIN_ERROR",
      data: {
        message: "Pseudo introuvable."
      }
    };
  }

  // Comparaison du mot de passe fourni avec le hash stocké
  const match = await bcrypt.compare(password, player.password);

  // Si le mot de passe ne correspond pas
  if (!match) {
    return {
      type: "LOGIN_ERROR",
      data: {
        message: "Mot de passe incorrect."
      }
    };
  }

  // Mise à jour du timestamp de la dernière connexion
  player.last_login = new Date();
  await player.save();

  // Connexion réussie
  return {
    type: "LOGIN_SUCCESS",
    data: {
      message: "Connexion réussie."
    }
  };
}


/*
 * Récupération des données du classement
 */
async function getLeaderboard() {
  // Récupération de tous les joueurs triés par score total en ordre décroissant
  let players = await Player.find(
    {},
    {
      pseudo: 1,
      stats: 1,
      _id: 0
    }
  ).sort({ "stats.score_total": -1 });

  // Calcul du classement + taux de victoires
  players = players.map((player, index) => {
    const played = player.stats.games_played;
    const won = player.stats.games_won;

    const winrate = played > 0 ? Math.round((won / played) * 100) : 0;

    return {
      rank: index + 1,
      pseudo: player.pseudo,
      score: player.stats.score_total,
      winrate: winrate
    };
  });

  // Retourne tous les joueurs
  return {
    type: "LEADERBOARD_SUCCESS",
    data: {
      players: players
    }
  };
}


/*
 * Récupération des données du classement pour un joueur
 */
async function getPlayerRank(pseudo) {
  // Récupération de tous les joueurs triés par score total en ordre décroissant
  let players = await Player.find(
    {},
    { pseudo: 1, stats: 1, _id: 0 }
  ).sort({ "stats.score_total": -1 });

  // Calcul du classement + taux de victoires
  players = players.map((player, index) => {
    const played = player.stats.games_played;
    const won = player.stats.games_won;

    const winrate = played > 0 ? Math.round((won / played) * 100) : 0;

    return {
      rank: index + 1,
      pseudo: player.pseudo,
      score: player.stats.score_total,
      winrate: winrate
    };
  });

  // Recherche du joueur demandé
  const playerData = players.find(p => p.pseudo === pseudo);

  if (!playerData) {
    return {
      type: "PLAYER_RANK_ERROR",
      data: {
        message: "Joueur introuvable."
      }
    };
  }

  // Retourne le classement du joueur demandé
  return {
    type: "PLAYER_RANK_SUCCESS",
    data: playerData
  };
}

module.exports = { createPlayer, checkLogin, getLeaderboard, getPlayerRank };