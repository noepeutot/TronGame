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
│   ├── AuthManager.js     # Gestion de l'authentification
│   ├── QueueManager.js    # Gestion de la file d'attente
│   ├── GameManager.js     # Gestion des parties
│   ├── Game.js            # Logique d'une partie individuelle
│   └── Player.js          # État d'un joueur en partie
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

## 📖 Documentation API

Voir [API_DOCUMENTATION.md](./API_DOCUMENTATION.md) pour la liste complète des messages WebSocket.