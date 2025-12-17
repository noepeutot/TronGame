# Tron Game — Groupe4WebClient

Client web (HTML/CSS/JS) + serveur Node.js (WebSocket + MongoDB) pour un jeu **Tron** multijoueur : authentification, parties rapides (matchmaking), lobbies, classement et historique.

## Contenu du dépôt

- **Client** : `www/` (SPA vanilla JS)
- **Serveur** : `server/` (WebSocket + MongoDB via Mongoose)

## Prérequis

- **Node.js** (recommandé : version LTS)
- **npm**
- **MongoDB** en local

Optionnel (si vous voulez build sur mobile) :

- **Apache Cordova** + SDK Android/Xcode

## Installation

Installer les dépendances à la racine et côté serveur :

```sh
npm install
cd server
npm install
```

## 🧩 Scripts utiles

À la racine (`package.json`) :

- `npm run dev` : lance un serveur statique sur `http://localhost:9898` pour `www/`
- `npm run server` : démarre le serveur WebSocket (équivalent à `node server/Server.js`)

Côté serveur (`server/package.json`) :

- `npm start` : démarre le serveur via `node Server.js`

## Démarrage (workflow recommandé)

### 1) Démarrer MongoDB

Assurez-vous que MongoDB tourne en local.

### 2) Initialiser des données de test (optionnel)

Le script `server/config/init_db.js` **réinitialise** la base puis injecte des joueurs/parties de test.

```sh
cd server
node config/init_db.js
```

Cela crée notamment :

- 8 joueurs (`player1` à `player8`), mot de passe : `1234`
- quelques parties en modes `SOLO`, `TWO_PLAYERS`, `FOUR_PLAYERS`

### 3) Démarrer le serveur

Le serveur écoute **sur le port 9898**.

```sh
npm run server
```

ou :

```sh
cd server
npm start
```

### 4) Démarrer le client

En dev (sans Cordova), le plus simple est de servir `www/` :

```sh
npm run dev
```

Puis ouvrir `http://localhost:9898`.

## 🔌 WebSocket : URL et protocole

- URL : `ws://localhost:9898`
- Transport : WebSocket
- Format : JSON

### Table des messages (côté serveur)

Le point d’entrée WebSocket est `server/Server.js`. Le serveur attend des messages avec un champ `type` et des champs supplémentaires selon le cas.

#### Authentification

- `REGISTER` :
  - Payload : `{ "type": "REGISTER", "pseudo": string, "password": string }`
- `LOGIN` :
  - Payload : `{ "type": "LOGIN", "pseudo": string, "password": string }`

#### Classement / Historique

- `LEADERBOARD` :
  - Payload : `{ "type": "LEADERBOARD", "gameMode"?: "SOLO"|"TWO_PLAYERS"|"FOUR_PLAYERS" }`
- `PLAYER_HISTORY` :
  - Payload : `{ "type": "PLAYER_HISTORY", "pseudo": string }`

#### File d’attente (partie rapide)

- `JOIN_QUEUE` :
  - Payload : `{ "type": "JOIN_QUEUE", "gameMode": "SOLO"|"TWO_PLAYERS"|"FOUR_PLAYERS" }`
- `LEAVE_QUEUE` :
  - Payload : `{ "type": "LEAVE_QUEUE" }`

#### Lobbies

- `GET_LOBBIES` : `{ "type": "GET_LOBBIES" }`
- `CREATE_LOBBY` : `{ "type": "CREATE_LOBBY" }`
- `UPDATE_LOBBY` : `{ "type": "UPDATE_LOBBY", "lobbyCode": string, "maxPlayers": 2|4, "isPrivate": boolean }`
- `JOIN_LOBBY` : `{ "type": "JOIN_LOBBY", "lobbyCode": string, "codeEntered"?: string }`
- `LEAVE_LOBBY` : `{ "type": "LEAVE_LOBBY" }`
- `KICK_PLAYER` : `{ "type": "KICK_PLAYER", "lobbyCode": string, "pseudo": string }`
- `START_LOBBY_GAME` : `{ "type": "START_LOBBY_GAME", "lobbyCode": string }`

#### Rematch

- `REQUEST_REMATCH` : `{ "type": "REQUEST_REMATCH", "gameId": string, "gameMode": "SOLO"|"TWO_PLAYERS"|"FOUR_PLAYERS" }`
- `CANCEL_REMATCH` : `{ "type": "CANCEL_REMATCH", "gameId": string }`

#### Jeu (in-game)

- `CHANGE_DIRECTION` : `{ "type": "CHANGE_DIRECTION", "direction": string }`

> Pour une documentation plus détaillée des réponses serveur et des payloads, voir `server/API_DOCUMENTATION.md`.

## Base de données

- Driver : `mongoose`
- URL par défaut : `mongodb://127.0.0.1:27017/tronDB` (dans `server/config/db.js`)

Le script d’initialisation `server/config/init_db.js` supprime puis recrée les données.

## Architecture (repères)

### Côté serveur (`server/`)

- `Server.js` : bootstrap HTTP + WebSocket, routage des messages par `type`
- `config/db.js` : connexion MongoDB
- `config/init_db.js` : seed / données de test
- `managers/` : logique applicative (auth, queue, lobby, game)
- `services/` : requêtes/agrégations liées à la BD (leaderboard, historique)

### Côté client (`www/`)

- `index.html` : vues (login, register, accueil, lobby, jeu, classement)
- `js/main.js` : point d’entrée (instancie `AppController`)
- `js/Controller/` : contrôleurs
- `js/View/` : rendu UI
- `js/Model/` : modèles côté client

## Tests

À COMPLETER

## Dépannage (problèmes fréquents)

- **MongoDB non démarré** : le serveur loguera une erreur lors de `connectDB()`.
- **Port 9898 déjà utilisé** : arrêter le processus occupant le port ou modifier `www/js/Controller/AppController.js`.
- **Le client tourne sur 9898 mais le WS ne répond pas** : vérifier que le serveur est lancé (`npm run server`).

## Auteurs & contexte

Projet académique réalisé par des étudiants en **M2 Master MIASHS** parcours **Informatique et Cognition** à l’**Université Grenoble Alpes**.

- Kadir Eramil
- Pablo Montanier
- Noe Peutot
- Celia Tropel
- Jinyang Zhang

## Licence

**Projet académique (tous droits réservés).**

Ce dépôt est fourni dans le cadre d’un travail universitaire.