# Documentation API WebSocket - Serveur Tron

**Port :** 9898 | **Protocole :** WebSocket

---

## Workflow d'une partie

```
1. Connexion WebSocket
2. LOGIN ou REGISTER
3. JOIN_QUEUE (avec gameMode)
4. Attente des autres joueurs...
5. GAME_STARTING → Partie commence
6. CHANGE_DIRECTION ↔ TURN (boucle de jeu)
7. COLLISION (quand un joueur meurt)
8. GAME_END → Fin de partie
```

---

## Messages Client → Serveur

| Type | Description | Paramètres | Exemple JSON |
|------|-------------|------------|--------------|
| `REGISTER` | Créer un compte | `pseudo` (string, min 4 car.), `password` (string, min 4 car.) | `{"type":"REGISTER","pseudo":"player1","password":"1234"}` |
| `LOGIN` | Se connecter | `pseudo` (string), `password` (string) | `{"type":"LOGIN","pseudo":"player1","password":"1234"}` |
| `JOIN_QUEUE` | Rejoindre la file d'attente | `gameMode` : `SOLO` \| `TWO_PLAYERS` \| `FOUR_PLAYERS` | `{"type":"JOIN_QUEUE","gameMode":"FOUR_PLAYERS"}` |
| `LEAVE_QUEUE` | Quitter la file d'attente | aucun | `{"type":"LEAVE_QUEUE"}` |
| `CHANGE_DIRECTION` | Changer de direction | `direction` : `UP` \| `DOWN` \| `LEFT` \| `RIGHT` | `{"type":"CHANGE_DIRECTION","direction":"UP"}` |
| `LEADERBOARD` | Récupérer le classement | `gameMode` : `SOLO` \| `TWO_PLAYERS` \| `FOUR_PLAYERS` (optionnel, défaut: `FOUR_PLAYERS`) | `{"type":"LEADERBOARD","gameMode":"SOLO"}` |

---

## Messages Serveur → Client

### Réponses aux actions

| Type | Description | Données | Exemple JSON |
|------|-------------|---------|--------------|
| `REGISTER_SUCCESS` | Inscription réussie | `data.message` | `{"type":"REGISTER_SUCCESS","data":{"message":"Joueur player1 créé."}}` |
| `REGISTER_ERROR` | Erreur inscription | `data.message` | `{"type":"REGISTER_ERROR","data":{"message":"Ce pseudo est déjà utilisé."}}` |
| `LOGIN_SUCCESS` | Connexion réussie | `data.message` | `{"type":"LOGIN_SUCCESS","data":{"message":"Connexion réussie."}}` |
| `LOGIN_ERROR` | Erreur connexion | `data.message` | `{"type":"LOGIN_ERROR","data":{"message":"Mot de passe incorrect."}}` |
| `JOIN_QUEUE_SUCCESS` | Ajouté à la file | aucune | `{"type":"JOIN_QUEUE_SUCCESS"}` |
| `JOIN_QUEUE_ERROR` | Erreur file | `data.message` | `{"type":"JOIN_QUEUE_ERROR","data":{"message":"Vous êtes déjà dans une partie."}}` |
| `LEADERBOARD_SUCCESS` | Classement | `data.players[]`, `data.gameMode` | Voir détail ci-dessous |

**Exemple `LEADERBOARD_SUCCESS` :**
```json
{
  "type": "LEADERBOARD_SUCCESS",
  "data": {
    "gameMode": "FOUR_PLAYERS",
    "players": [
      {"rank": 1, "pseudo": "player1", "score": 1500, "winrate": 75},
      {"rank": 2, "pseudo": "player2", "score": 1200, "winrate": 60}
    ]
  }
}
```

---

### Messages automatiques (pendant le jeu)

| Type | Quand | Données | Exemple JSON |
|------|-------|---------|--------------|
| `GAME_STARTING` | Partie trouvée, démarrage dans 5s | `startTime`, `gridSize`, `tickRate`, `players[]` | Voir détail ci-dessous |
| `TURN` | Un joueur a changé de direction | `pseudo`, `direction` | `{"type":"TURN","data":{"pseudo":"player1","direction":"LEFT"}}` |
| `COLLISION` | Un joueur est mort | `pseudo`, `byWho` | `{"type":"COLLISION","data":{"pseudo":"player2","byWho":"WALL"}}` |
| `GAME_END` | Partie terminée | `duration`, `ranking[]` | Voir détail ci-dessous |

**Exemple `GAME_STARTING` :**
```json
{
  "type": "GAME_STARTING",
  "data": {
    "startTime": 1702156800000,
    "gridSize": 50,
    "tickRate": 200,
    "players": [
      {"pseudo": "player1", "color": "#FF0000", "position": {"x": 5, "y": 5}, "direction": "RIGHT"},
      {"pseudo": "player2", "color": "#00FF00", "position": {"x": 44, "y": 44}, "direction": "LEFT"}
    ]
  }
}
```

**Exemple `GAME_END` :**
```json
{
  "type": "GAME_END",
  "data": {
    "duration": 45,
    "ranking": [
      {"rank": 1, "pseudo": "player1", "score": 850, "kills": 2, "winner": true},
      {"rank": 2, "pseudo": "player2", "score": 200, "kills": 1, "winner": false}
    ]
  }
}
```

---

## Valeurs de référence

| Élément | Valeurs possibles | Description |
|---------|-------------------|-------------|
| **direction** | `UP`, `DOWN`, `LEFT`, `RIGHT` | Sens de déplacement |
| **gameMode** | `SOLO`, `TWO_PLAYERS`, `FOUR_PLAYERS` | Mode de jeu |
| **byWho** | `WALL`, `SELF`, `DISCONNECT`, `<pseudo>` | Cause de la mort |

---

## Configuration du serveur

| Paramètre | Valeur | Description |
|-----------|--------|-------------|
| Taille grille | 50 × 50 | Nombre de cases |
| Tick rate | 200 ms | Intervalle entre mouvements |
| Délai avant départ | 5000 ms | Temps après GAME_STARTING |
| Joueurs SOLO | 1 | Nombre de joueurs requis |
| Joueurs TWO_PLAYERS | 2 | Nombre de joueurs requis |
| Joueurs FOUR_PLAYERS | 4 | Nombre de joueurs requis |

---

## Calcul du score

```
Score = (Temps survie × 10) + (Kills × 100) + (Bonus gagnant × 200)
```

| Composante | Points | Exemple |
|------------|--------|---------|
| Temps de survie | 10 pts/seconde | 15s → 150 pts |
| Kill | 100 pts/kill | 2 kills → 200 pts |
| Bonus gagnant | 200 pts | Dernier survivant |

**Exemple :** Survie 15s + 2 kills + gagnant = 150 + 200 + 200 = **550 pts**

---

## Positions de départ par mode

### SOLO
| Joueur | Position | Direction |
|--------|----------|-----------|
| 1 | (5, 5) | RIGHT |

### TWO_PLAYERS
| Joueur | Position | Direction |
|--------|----------|-----------|
| 1 | (5, 5) | RIGHT |
| 2 | (44, 44) | LEFT |

### FOUR_PLAYERS
| Joueur | Position | Direction |
|--------|----------|-----------|
| 1 | (5, 5) | RIGHT |
| 2 | (44, 5) | DOWN |
| 3 | (5, 44) | UP |
| 4 | (44, 44) | LEFT |

---

## Structure des fichiers serveur

| Fichier | Rôle |
|---------|------|
| `Server.js` | Point d'entrée, routage des messages WebSocket |
| `managers/AuthManager.js` | Gestion connexion/inscription |
| `managers/QueueManager.js` | Files d'attente par mode |
| `managers/GameManager.js` | Création et gestion des parties |
| `managers/Game.js` | Logique d'une partie (collisions, scoring) |
| `managers/Player.js` | État d'un joueur en partie |
| `services/playerService.js` | Opérations BD joueurs (leaderboard) |
| `services/gameService.js` | Sauvegarde des parties en BD |
| `models/player.js` | Schéma MongoDB joueur |
| `models/game.js` | Schéma MongoDB partie |

---

## Schémas MongoDB

### Player
| Champ | Type | Description |
|-------|------|-------------|
| `pseudo` | String | Nom d'affichage |
| `pseudo_lower` | String | Version lowercase (unique) |
| `password` | String | Mot de passe hashé (bcrypt) |
| `stats.SOLO` | Object | `{games_played, games_won, score_total}` |
| `stats.TWO_PLAYERS` | Object | `{games_played, games_won, score_total}` |
| `stats.FOUR_PLAYERS` | Object | `{games_played, games_won, score_total}` |
| `created_at` | Date | Date création compte |
| `last_login` | Date | Dernière connexion |

### Game
| Champ | Type | Description |
|-------|------|-------------|
| `date` | Date | Date de la partie |
| `gameMode` | String | `SOLO` \| `TWO_PLAYERS` \| `FOUR_PLAYERS` |
| `nb_players` | Number | Nombre de joueurs |
| `players[]` | Array | `{player: ObjectId, score, winner}` |
