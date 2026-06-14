# Documentation API WebSocket - Serveur Tron

**Port :** 8080 | **Protocole :** WebSocket | **Tick Rate :** 80ms (12.5 ticks/s)

---

## Architecture Serveur

```
server/
├── Server.js              # Point d'entrée WebSocket
├── managers/
│   ├── AuthManager.js     # Authentification (register/login)
│   ├── QueueManager.js    # Files d'attente par mode
│   ├── LobbyManager.js    # Lobbies privés/publics
│   ├── GameManager.js     # Création/gestion des parties
│   └── RematchManager.js  # Système de rematch
├── entities/
│   ├── Game.js            # Logique de partie (serveur autoritaire)
│   └── Player.js          # Entité joueur en partie
├── services/
│   ├── playerService.js   # Authentification, leaderboard
│   └── gameService.js     # Historique, sauvegarde parties
└── models/
    ├── PlayerModel.js     # Schéma MongoDB joueur
    └── GameModel.js       # Schéma MongoDB partie
```

---

## Workflow Complet

```
┌─────────────────────────────────────────────────────────────────┐
│                      CONNEXION WEBSOCKET                        │
└─────────────────────────┬───────────────────────────────────────┘
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│              AUTHENTIFICATION (REGISTER / LOGIN)                │
└─────────────────────────┬───────────────────────────────────────┘
                          ▼
         ┌────────────────┴────────────────┐
         ▼                                 ▼
┌────────────────────┐           ┌────────────────────┐
│    JOIN_QUEUE      │           │    SYSTÈME LOBBY   │
│  (Matchmaking)     │           │   (Parties privées)│
└────────┬───────────┘           └─────────┬──────────┘
         │                                 │
         └────────────────┬────────────────┘
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                     GAME_STARTING                               │
│              (Démarrage dans 3 secondes)                        │
└─────────────────────────┬───────────────────────────────────────┘
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                    BOUCLE DE JEU                                │
│     CHANGE_DIRECTION ←──→ TICK (état complet du jeu)            │
│                    + BONUS (invincibilité)                      │
└─────────────────────────┬───────────────────────────────────────┘
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                       GAME_END                                  │
│      (Classement + sauvegarde BD + création rematch room)       │
└─────────────────────────┬───────────────────────────────────────┘
                          ▼
┌─────────────────────────────────────────────────────────────────┐
│                    SYSTÈME REMATCH                              │
│   (15s pour accepter, sinon envoi en queue ou retour menu)      │
└─────────────────────────────────────────────────────────────────┘
```

---

## Modes de Jeu

| Mode           | Joueurs | Condition de victoire      |
| -------------- | ------- | -------------------------- |
| `SOLO`         | 1       | Survivre le plus longtemps |
| `TWO_PLAYERS`  | 2       | Dernier survivant          |
| `FOUR_PLAYERS` | 4       | Dernier survivant          |

---

## Messages Client → Serveur

### Authentification

| Type       | Description     | Paramètres                           | Exemple                                                    |
| ---------- | --------------- | ------------------------------------ | ---------------------------------------------------------- |
| `REGISTER` | Créer un compte | `pseudo` (min 4), `password` (min 4) | `{"type":"REGISTER","pseudo":"player1","password":"1234"}` |
| `LOGIN`    | Se connecter    | `pseudo`, `password`                 | `{"type":"LOGIN","pseudo":"player1","password":"1234"}`    |

### File d'attente (Matchmaking)

| Type          | Description           | Paramètres                                             | Exemple                                           |
| ------------- | --------------------- | ------------------------------------------------------ | ------------------------------------------------- |
| `JOIN_QUEUE`  | Rejoindre matchmaking | `gameMode` : `SOLO` \| `TWO_PLAYERS` \| `FOUR_PLAYERS` | `{"type":"JOIN_QUEUE","gameMode":"FOUR_PLAYERS"}` |
| `LEAVE_QUEUE` | Quitter la file       | aucun                                                  | `{"type":"LEAVE_QUEUE"}`                          |

### Lobbies

| Type               | Description               | Paramètres                                      | Exemple                                                         |
| ------------------ | ------------------------- | ----------------------------------------------- | --------------------------------------------------------------- |
| `GET_LOBBIES`      | Lister les lobbies        | aucun                                           | `{"type":"GET_LOBBIES"}`                                        |
| `CREATE_LOBBY`     | Créer un lobby            | aucun                                           | `{"type":"CREATE_LOBBY"}`                                       |
| `UPDATE_LOBBY`     | Modifier un lobby (hôte)  | `lobbyCode`, `maxPlayers?` (2\|4), `isPrivate?` | `{"type":"UPDATE_LOBBY","lobbyCode":"A1B2C","maxPlayers":2}`    |
| `JOIN_LOBBY`       | Rejoindre un lobby        | `lobbyCode`, `codeEntered?` (bool)              | `{"type":"JOIN_LOBBY","lobbyCode":"A1B2C","codeEntered":true}`  |
| `LEAVE_LOBBY`      | Quitter le lobby          | aucun                                           | `{"type":"LEAVE_LOBBY"}`                                        |
| `KICK_PLAYER`      | Expulser un joueur (hôte) | `lobbyCode`, `pseudo`                           | `{"type":"KICK_PLAYER","lobbyCode":"A1B2C","pseudo":"player2"}` |
| `START_LOBBY_GAME` | Lancer la partie (hôte)   | `lobbyCode`                                     | `{"type":"START_LOBBY_GAME","lobbyCode":"A1B2C"}`               |

### En jeu

| Type               | Description          | Paramètres                                        | Exemple                                        |
| ------------------ | -------------------- | ------------------------------------------------- | ---------------------------------------------- |
| `CHANGE_DIRECTION` | Changer de direction | `direction` : `UP` \| `DOWN` \| `LEFT` \| `RIGHT` | `{"type":"CHANGE_DIRECTION","direction":"UP"}` |

### Rematch

| Type              | Description         | Paramètres           | Exemple                                                                 |
| ----------------- | ------------------- | -------------------- | ----------------------------------------------------------------------- |
| `REQUEST_REMATCH` | Demander un rematch | `gameId`, `gameMode` | `{"type":"REQUEST_REMATCH","gameId":"game_1","gameMode":"TWO_PLAYERS"}` |
| `CANCEL_REMATCH`  | Annuler le rematch  | `gameId`             | `{"type":"CANCEL_REMATCH","gameId":"game_1"}`                           |

### Données

| Type             | Description                   | Paramètres                           | Exemple                                        |
| ---------------- | ----------------------------- | ------------------------------------ | ---------------------------------------------- |
| `LEADERBOARD`    | Récupérer le classement       | `gameMode?` (défaut: `FOUR_PLAYERS`) | `{"type":"LEADERBOARD","gameMode":"SOLO"}`     |
| `PLAYER_HISTORY` | Historique des parties joueur | `pseudo`                             | `{"type":"PLAYER_HISTORY","pseudo":"player1"}` |

---

## Messages Serveur → Client

### Réponses Authentification

| Type               | Description         | Exemple                                                                      |
| ------------------ | ------------------- | ---------------------------------------------------------------------------- |
| `REGISTER_SUCCESS` | Inscription réussie | `{"type":"REGISTER_SUCCESS","data":{"message":"Joueur player1 créé."}}`      |
| `REGISTER_ERROR`   | Erreur inscription  | `{"type":"REGISTER_ERROR","data":{"message":"Ce pseudo est déjà utilisé."}}` |
| `LOGIN_SUCCESS`    | Connexion réussie   | `{"type":"LOGIN_SUCCESS","data":{"message":"Connexion réussie."}}`           |
| `LOGIN_ERROR`      | Erreur connexion    | `{"type":"LOGIN_ERROR","data":{"message":"Mot de passe incorrect."}}`        |

### Réponses File d'attente

| Type                 | Description      | Exemple                                                                            |
| -------------------- | ---------------- | ---------------------------------------------------------------------------------- |
| `JOIN_QUEUE_SUCCESS` | Ajouté à la file | `{"type":"JOIN_QUEUE_SUCCESS"}`                                                    |
| `JOIN_QUEUE_ERROR`   | Erreur file      | `{"type":"JOIN_QUEUE_ERROR","data":{"message":"Vous êtes déjà dans une partie."}}` |

### Réponses Lobbies

| Type                   | Description               | Exemple                                                                            |
| ---------------------- | ------------------------- | ---------------------------------------------------------------------------------- |
| `LOBBIES_LIST`         | Liste des lobbies         | Voir `LOBBIES_LIST` ci-dessous                                                     |
| `CREATE_LOBBY_SUCCESS` | Lobby créé                | `{"type":"CREATE_LOBBY_SUCCESS","data":{"lobbyCode":"A1B2C"}}`                     |
| `CREATE_LOBBY_ERROR`   | Erreur création           | `{"type":"CREATE_LOBBY_ERROR","data":{"message":"Vous êtes déjà dans un lobby."}}` |
| `JOIN_LOBBY_SUCCESS`   | Rejoint avec succès       | `{"type":"JOIN_LOBBY_SUCCESS","data":{"lobbyCode":"A1B2C"}}`                       |
| `JOIN_LOBBY_ERROR`     | Erreur jointure           | `{"type":"JOIN_LOBBY_ERROR","data":{"message":"Ce lobby est complet."}}`           |
| `LOBBY_REQUIRES_CODE`  | Lobby privé (code requis) | `{"type":"LOBBY_REQUIRES_CODE","data":{"message":"Ce lobby est privé."}}`          |
| `LOBBY_UPDATE`         | Mise à jour lobby         | Voir `LOBBY_UPDATE` ci-dessous                                                     |
| `HOST_CHANGED`         | Nouvel hôte               | `{"type":"HOST_CHANGED","data":{"newHost":"player2","isHost":true}}`               |
| `LOBBY_CLOSED`         | Lobby fermé               | `{"type":"LOBBY_CLOSED","data":{"message":"Le lobby est vide."}}`                  |
| `KICKED_FROM_LOBBY`    | Joueur expulsé            | `{"type":"KICKED_FROM_LOBBY","data":{"message":"Vous avez été viré du lobby."}}`   |
| `UPDATE_LOBBY_ERROR`   | Erreur update             | `{"type":"UPDATE_LOBBY_ERROR","data":{"message":"Seul l'hôte peut modifier."}}`    |
| `KICK_PLAYER_ERROR`    | Erreur kick               | `{"type":"KICK_PLAYER_ERROR","data":{"message":"Joueur non trouvé."}}`             |
| `START_LOBBY_ERROR`    | Erreur lancement          | `{"type":"START_LOBBY_ERROR","data":{"message":"Il manque 2 joueurs."}}`           |

### Messages Jeu

| Type                     | Description              | Exemple                                                                      |
| ------------------------ | ------------------------ | ---------------------------------------------------------------------------- |
| `GAME_STARTING`          | Partie va démarrer (3s)  | Voir `GAME_STARTING` ci-dessous                                              |
| `TICK`                   | État complet chaque tick | Voir `TICK` ci-dessous                                                       |
| `GAME_END`               | Partie terminée          | Voir `GAME_END` ci-dessous                                                   |
| `CHANGE_DIRECTION_ERROR` | Erreur direction         | `{"type":"CHANGE_DIRECTION_ERROR","data":{"message":"Direction invalide."}}` |

### Messages Rematch (multijoueur uniquement)

| Type                 | Description                    | Exemple                                                                                  |
| -------------------- | ------------------------------ | ---------------------------------------------------------------------------------------- |
| `REMATCH_TIMER`      | Timer initial rematch          | `{"type":"REMATCH_TIMER","data":{"remainingTime":15000}}`                                |
| `REMATCH_STATUS`     | Statut des joueurs rematch     | Voir `REMATCH_STATUS` ci-dessous                                                         |
| `REMATCH_ERROR`      | Erreur rematch                 | `{"type":"REMATCH_ERROR","data":{"message":"Vous avez déjà accepté le rematch."}}`       |
| `REMATCH_INCOMPLETE` | Rematch échoué, envoi en queue | `{"type":"REMATCH_INCOMPLETE","data":{"message":"Certains joueurs n'ont pas accepté."}}` |

### Réponses Données

| Type                   | Description         | Exemple                                                                    |
| ---------------------- | ------------------- | -------------------------------------------------------------------------- |
| `LEADERBOARD_SUCCESS`  | Classement récupéré | Voir `LEADERBOARD_SUCCESS` ci-dessous                                      |
| `PLAYER_HISTORY`       | Historique récupéré | Voir `PLAYER_HISTORY` ci-dessous                                           |
| `PLAYER_HISTORY_ERROR` | Erreur historique   | `{"type":"PLAYER_HISTORY_ERROR","data":{"message":"Joueur introuvable."}}` |

### Erreur Générique

| Type    | Description    | Exemple                                                |
| ------- | -------------- | ------------------------------------------------------ |
| `ERROR` | Erreur serveur | `{"type":"ERROR","data":{"message":"Erreur serveur"}}` |

---

## Structures de Données Détaillées

### `GAME_STARTING`

```json
{
  "type": "GAME_STARTING",
  "data": {
    "gameId": "game_1",
    "startDelay": 3000,
    "gridSize": 50,
    "tickRate": 80,
    "players": [
      {
        "pseudo": "player1",
        "color": "#FF0000",
        "position": { "x": 5, "y": 5 },
        "direction": "RIGHT"
      },
      {
        "pseudo": "player2",
        "color": "#00FF00",
        "position": { "x": 44, "y": 44 },
        "direction": "LEFT"
      }
    ]
  }
}
```

> **Note :** `startDelay` est le délai en ms avant le début de la partie. Le client calcule son propre timestamp local pour éviter les problèmes de synchronisation d'horloges entre machines.

### `TICK`

Envoyé toutes les 80ms pendant la partie.

```json
{
  "type": "TICK",
  "data": {
    "players": [
      {
        "pseudo": "player1",
        "x": 15,
        "y": 10,
        "direction": "RIGHT",
        "alive": true,
        "score": 450,
        "invincible": false
      },
      {
        "pseudo": "player2",
        "x": 30,
        "y": 25,
        "direction": "UP",
        "alive": true,
        "score": 380,
        "invincible": true
      }
    ],
    "bonus": { "x": 25, "y": 30 },
    "events": [
      {
        "type": "kill",
        "parts": [
          { "text": "player1", "color": "#FF0000" },
          { "text": " a tué ", "color": "#FFFFFF" },
          { "text": "player2", "color": "#00FF00" }
        ]
      }
    ]
  }
}
```

**Événements kill possibles :**

- `[pseudo coloré] s'est pris un mur`
- `[pseudo coloré] s'est déconnecté`
- `[pseudo coloré] s'est suicidé`
- `[killer coloré] a tué [victime colorée]`

### `GAME_END`

```json
{
  "type": "GAME_END",
  "data": {
    "gameId": "game_1",
    "gameMode": "TWO_PLAYERS",
    "duration": 45,
    "ranking": [
      {
        "rank": 1,
        "pseudo": "player1",
        "score": 850,
        "kills": 1,
        "winner": true
      },
      {
        "rank": 2,
        "pseudo": "player2",
        "score": 200,
        "kills": 0,
        "winner": false
      }
    ]
  }
}
```

**Calcul du score :**

```
Score = (Temps de survie en secondes × 10) + (Kills × 100) + (Bonus gagnant × 200)
```

_Note : En mode SOLO, il n'y a pas de bonus gagnant (+200)_

### `LEADERBOARD_SUCCESS`

```json
{
  "type": "LEADERBOARD_SUCCESS",
  "data": {
    "gameMode": "FOUR_PLAYERS",
    "players": [
      {
        "rank": 1,
        "pseudo": "player1",
        "score": 15000,
        "scoreMax": 1200,
        "winrate": 75
      },
      {
        "rank": 2,
        "pseudo": "player2",
        "score": 12000,
        "scoreMax": 980,
        "winrate": 60
      }
    ]
  }
}
```

_Note : En mode SOLO, `winrate` vaut `"-"` (pas de concept de victoire)_

### `PLAYER_HISTORY`

```json
{
  "type": "PLAYER_HISTORY",
  "data": [
    {
      "date": "2024-12-17T10:30:00.000Z",
      "gameMode": "SOLO",
      "score": 850
    },
    {
      "date": "2024-12-17T09:15:00.000Z",
      "gameMode": "TWO_PLAYERS",
      "players": [
        { "pseudo": "player1", "score": 1200, "winner": true },
        { "pseudo": "player2", "score": 800, "winner": false }
      ]
    }
  ]
}
```

### `REMATCH_STATUS`

```json
{
  "type": "REMATCH_STATUS",
  "data": {
    "ready": 1,
    "total": 2,
    "remainingTime": 12000,
    "players": [
      { "pseudo": "player1", "ready": true, "left": false },
      { "pseudo": "player2", "ready": false, "left": false }
    ]
  }
}
```

### `LOBBIES_LIST`

```json
{
  "type": "LOBBIES_LIST",
  "data": {
    "lobbies": [
      {
        "lobbyCode": "A1B2C",
        "host": "player1",
        "playerCount": 2,
        "maxPlayers": 4,
        "isPrivate": false
      },
      {
        "lobbyCode": "X9Y8Z",
        "host": "player3",
        "playerCount": 1,
        "maxPlayers": 2,
        "isPrivate": true
      }
    ]
  }
}
```

### `LOBBY_UPDATE`

```json
{
  "type": "LOBBY_UPDATE",
  "data": {
    "lobbyCode": "A1B2C",
    "players": ["player1", "player2"],
    "host": "player1",
    "maxPlayers": 4,
    "isPrivate": false
  }
}
```

---

## Système de Bonus

- **Spawn :** Toutes les 10 secondes à une position aléatoire libre
- **Effet :** Invincibilité pendant 3 secondes
- **Comportement invincible :** Le joueur peut traverser les traces sans mourir

---

## Positions de Départ

### Mode SOLO

```
Joueur 1 : (5, 5) → Direction: RIGHT
```

### Mode TWO_PLAYERS

```
Joueur 1 : (5, 5) → Direction: RIGHT
Joueur 2 : (44, 44) → Direction: LEFT
```

### Mode FOUR_PLAYERS

```
Joueur 1 : (5, 5) → Direction: RIGHT
Joueur 2 : (44, 5) → Direction: DOWN
Joueur 3 : (5, 44) → Direction: UP
Joueur 4 : (44, 44) → Direction: LEFT
```

---

## Couleurs des Joueurs

| Index | Couleur | Hex       |
| ----- | ------- | --------- |
| 0     | Rouge   | `#FF0000` |
| 1     | Vert    | `#00FF00` |
| 2     | Bleu    | `#0000FF` |
| 3     | Jaune   | `#FFFF00` |

---

## Délais et Constantes

| Paramètre           | Valeur  | Description                    |
| ------------------- | ------- | ------------------------------ |
| Tick Rate           | 80ms    | Fréquence de la boucle de jeu  |
| Délai de démarrage  | 3000ms  | Temps avant début de partie    |
| Timeout rematch     | 15000ms | Temps pour accepter le rematch |
| Spawn bonus         | 10000ms | Intervalle entre bonus         |
| Durée invincibilité | 3000ms  | Durée de l'effet bonus         |
| Taille grille       | 50×50   | Dimensions de la zone de jeu   |

---

## Gestion des Erreurs

Le serveur peut retourner une erreur générique en cas de problème :

```json
{
  "type": "ERROR",
  "data": { "message": "Erreur serveur" }
}
```

En cas de déconnexion, le serveur :

1. Retire le joueur de la file d'attente (si présent)
2. Élimine le joueur de la partie en cours (s'il joue)
3. Retire le joueur du lobby (si présent)
4. Annule sa participation au rematch (si en attente)
