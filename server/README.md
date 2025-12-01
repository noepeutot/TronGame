# Serveur Tron - Guide de démarrage

## 📋 Vue d'ensemble

Serveur WebSocket pour le jeu multijoueur Tron. Gère l'authentification, les files d'attente, et les parties en temps réel avec détection de collisions côté serveur.

## 🚀 Installation

```bash
cd server
npm install
```

### Dépendances principales

- `mongodb` / `mongoose` : Base de données
- `websocket` : Communication temps réel
- `bcrypt` : Hashing des mots de passe

## 🏗️ Structure du projet

```
server/
├── config/
│   ├── db.js              # Configuration MongoDB
│   └── init_db.js         # Script d'initialisation de la BD
├── managers/
│   ├── QueueManager.js    # Gestion de la file d'attente
│   ├── GameManager.js     # Gestion des parties
│   └── Game.js            # Logique d'une partie individuelle
├── models/
│   ├── player.js          # Modèle Mongoose des joueurs
│   └── game.js            # Modèle Mongoose des parties
├── services/
│   ├── playerService.js   # Services liés aux joueurs
│   └── gameService.js     # Services liés aux parties
├── Server.js              # Point d'entrée du serveur
├── API_DOCUMENTATION.md   # Documentation complète de l'API
└── README.md              # Ce fichier
```

## 💾 Configuration de la base de données

### 1. Démarrer MongoDB

Assurez-vous que MongoDB est installé et en cours d'exécution :

```bash
# Windows
net start MongoDB

# Linux/Mac
sudo systemctl start mongodb
```

### 2. Initialiser la base de données

```bash
cd server
node config/init_db.js
```

Cela crée :
- 8 joueurs de test (`player1` à `player8`, mot de passe : `1234`)
- Quelques parties d'exemple
- Les collections MongoDB nécessaires

## ▶️ Démarrage du serveur

```bash
cd server
node Server.js
```

Le serveur démarre sur **`ws://localhost:9898`**

## 🎮 Architecture du système

### File d'attente (QueueManager)

- Gère une file d'attente globale de joueurs
- Quand 4 joueurs sont en attente → crée automatiquement une partie
- Notifie tous les joueurs en temps réel

### Gestion des parties (GameManager)

- Gère plusieurs parties en parallèle
- Associe chaque joueur à sa partie
- Coordonne la création et le nettoyage des parties

### Logique de jeu (Game)

- Grille de 50×50 par défaut
- 10 ticks par seconde (100ms)
- Détection de collisions côté serveur
- Scoring : temps de survie + kills × 100
- Sauvegarde automatique en BD à la fin
- **Architecture événementielle** : seuls les changements (TURN, COLLISION) sont diffusés

## 🔧 Fonctionnalités principales

### ✅ Implémenté

- [x] Authentification (inscription/connexion)
- [x] File d'attente automatique (4 joueurs)
- [x] Création de parties automatique
- [x] Gestion de plusieurs parties en parallèle
- [x] Grille de jeu 50×50
- [x] Mouvements des joueurs
- [x] Détection de collisions (murs + traces)
- [x] Élimination des joueurs
- [x] Système de scoring (survie + kills)
- [x] Gestion de la déconnexion
- [x] Sauvegarde automatique en BD
- [x] Classement (leaderboard)
- [x] Statistiques du serveur

### 📌 Configuration

| Paramètre | Valeur | Modifiable dans |
|-----------|--------|-----------------|
| Joueurs par partie | 4 | `QueueManager.js` |
| Taille de la grille | 50×50 | `GameManager.js` |
| Vitesse de jeu | 10 ticks/sec | `Game.js` |
| Countdown | 3 secondes | `GameManager.js` |

## 📡 Messages WebSocket

### Client → Serveur

| Type | Description | Paramètres |
|------|-------------|------------|
| `REGISTER` | Inscription | `pseudo`, `password` |
| `LOGIN` | Connexion | `pseudo`, `password` |
| `JOIN_QUEUE` | Rejoindre file | - |
| `CHANGE_DIRECTION` | Changer direction | `direction` |
| `LEADERBOARD` | Classement | - |
| `STATS` | Statistiques serveur | - |

### Serveur → Client

| Action | Description | Quand |
|--------|-------------|-------|
| `QUEUE_UPDATE` | Mise à jour file | Auto (file) |
| `GAME_PREPARING` | Partie trouvée + état initial | Auto (4 joueurs) |
| `TURN` | Changement direction | Auto (événement) |
| `COLLISION` | Collision joueur | Auto (événement) |
| `GAME_END` | Fin de partie | Auto (1 vivant) |

📖 **Documentation complète** : `API_DOCUMENTATION.md`

## 🎯 Architecture événementielle

Le serveur utilise un modèle de communication optimisé :

- **État initial** : envoyé une fois dans `GAME_PREPARING` (joueurs, grille, positions)
- **Simulation côté client** : le client calcule les positions des joueurs localement à chaque frame
- **Événements uniquement** : le serveur envoie seulement les changements (`TURN`, `COLLISION`)
- **Synchronisation légère** : le serveur vérifie les collisions et diffuse les événements critiques

Cela permet au serveur de gérer beaucoup plus de parties simultanées avec une latence réduite.