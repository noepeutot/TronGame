# Documentation API WebSocket - Serveur Tron

## Vue d'ensemble

Le serveur Tron gère l'authentification, les files d'attente, et les parties de jeu en temps réel via WebSocket.

**Port:** 9898  
**Protocole:** WebSocket

---

## Messages Client → Serveur

### 1. Inscription (REGISTER)

Créer un nouveau compte joueur.

```json
{
  "type": "REGISTER",
  "pseudo": "player1",
  "password": "1234"
}
```

**Réponse:**
```json
{
  "type": "SUCCESS",
  "action": "register",
  "message": "Joueur player1 créé."
}
```

---

### 2. Connexion (LOGIN)

Se connecter avec un compte existant.

```json
{
  "type": "LOGIN",
  "pseudo": "player1",
  "password": "1234"
}
```

**Réponse:**
```json
{
  "type": "SUCCESS",
  "action": "login",
  "message": "Connexion réussie."
}
```

---

### 3. Rejoindre la file d'attente (JOIN_QUEUE)

Rejoindre la file d'attente pour trouver une partie.

```json
{
  "type": "JOIN_QUEUE"
}
```

**Réponse (en attente):**
```json
{
  "type": "SUCCESS",
  "action": "JOIN_QUEUE",
  "message": "En attente... (2/4 joueurs)",
  "data": {
    "position": 2,
    "playersNeeded": 4
  }
}
```

**Mise à jour automatique (QUEUE_UPDATE):**
```json
{
  "type": "INFO",
  "action": "QUEUE_UPDATE",
  "message": "En attente... (3/4 joueurs)",
  "data": {
    "position": 2,
    "totalWaiting": 3,
    "playersNeeded": 4
  }
}
```

**Quand la partie est prête (GAME_PREPARING):**
```json
{
  "type": "INFO",
  "action": "GAME_PREPARING",
  "message": "Partie trouvée ! Démarrage dans 3 secondes...",
  "data": {
    "gameId": "game_1",
    "gridSize": 50,
    "countdown": 3,
    "players": [
      {
        "pseudo": "player1",
        "color": "#FF0000",
        "position": { "x": 5, "y": 5 },
        "direction": "RIGHT"
      },
      // ... autres joueurs
    ]
  }
}
```

---

### 4. Changer de direction (CHANGE_DIRECTION)

Changer la direction de déplacement pendant une partie.

```json
{
  "type": "CHANGE_DIRECTION",
  "direction": "UP"
}
```

**Directions valides:** `"UP"`, `"DOWN"`, `"LEFT"`, `"RIGHT"`

**Note:** Les demi-tours (180°) sont automatiquement refusés.

---

### 5. Obtenir le classement (LEADERBOARD)

Récupérer le classement des meilleurs joueurs.

```json
{
  "type": "LEADERBOARD"
}
```

**Réponse:**
```json
{
  "type": "SUCCESS",
  "action": "LEADERBOARD",
  "data": [
    {
      "rank": 1,
      "pseudo": "player1",
      "score": 5000,
      "winrate": 75
    },
    // ... autres joueurs
  ]
}
```

---

### 6. Statistiques du serveur (STATS)

Obtenir les statistiques en temps réel du serveur.

```json
{
  "type": "STATS"
}
```

**Réponse:**
```json
{
  "type": "SUCCESS",
  "action": "STATS",
  "data": {
    "queue": 2,
    "games": {
      "total": 3,
      "playing": 2,
      "waiting": 1,
      "finished": 0,
      "activePlayers": 8
    }
  }
}
```

---

## Messages Serveur → Client (automatiques)

### État du jeu (GAME_STATE)

Envoyé automatiquement à chaque tick de jeu (~10 fois/seconde).

```json
{
  "type": "INFO",
  "action": "GAME_STATE",
  "data": {
    "gameId": "game_1",
    "state": "PLAYING",
    "gridSize": 50,
    "players": [
      {
        "pseudo": "player1",
        "color": "#FF0000",
        "position": { "x": 10, "y": 5 },
        "direction": "RIGHT",
        "alive": true,
        "score": 15,
        "kills": 0
      },
      // ... autres joueurs
    ],
    "grid": [
      // Grille 50x50 : 0 = vide, 1-4 = trace du joueur (index+1)
    ]
  }
}
```

---

### Élimination d'un joueur (PLAYER_ELIMINATED)

Reçu quand le joueur est éliminé.

```json
{
  "type": "INFO",
  "action": "PLAYER_ELIMINATED",
  "message": "Vous avez été éliminé ! (wall)",
  "data": {
    "reason": "wall",
    "finalScore": 125,
    "kills": 2
  }
}
```

**Raisons d'élimination:**
- `"wall"` : collision avec un mur
- `"trace"` : collision avec une trace
- `"disconnect"` : déconnexion

---

### Fin de partie (GAME_END)

Reçu quand la partie est terminée.

```json
{
  "type": "SUCCESS",
  "action": "GAME_END",
  "message": "Partie terminée ! Gagnant : player1",
  "data": {
    "gameId": "game_1",
    "duration": 45,
    "ranking": [
      {
        "rank": 1,
        "pseudo": "player1",
        "score": 450,
        "kills": 2,
        "winner": true
      },
      // ... autres joueurs
    ]
  }
}
```

---

## Logique du jeu

### Grille

- Taille : 50x50 par défaut
- Valeurs :
  - `0` : case vide
  - `1-4` : trace du joueur (index + 1)

### Scoring

- **Score = Temps de survie (secondes) + Kills × 100**
- Le temps commence au démarrage de la partie
- Un kill est attribué quand un joueur entre en collision avec la trace d'un autre

### Démarrage

1. 4 joueurs rejoignent la file d'attente
2. Le serveur crée une partie automatiquement
3. Compte à rebours de 3 secondes
4. La partie démarre, les motos commencent à bouger

### Positions de départ

Les joueurs démarrent aux 4 coins de la grille :
- **Joueur 1** : Haut-gauche, direction → DROITE
- **Joueur 2** : Haut-droite, direction ← GAUCHE
- **Joueur 3** : Bas-gauche, direction ↑ HAUT
- **Joueur 4** : Bas-droite, direction ↓ BAS

### Vitesse

- 10 ticks par seconde (100ms par tick)
- Tous les joueurs bougent à la même vitesse

### Fin de partie

La partie se termine quand il reste 1 ou 0 joueur vivant. Le gagnant est celui avec le meilleur score.

---

## Gestion des erreurs

Toutes les erreurs renvoient un message avec le format :

```json
{
  "type": "ERROR",
  "action": "ACTION_NAME",
  "message": "Description de l'erreur"
}
```

---

## Flux typique d'une partie

1. **Connexion** : Client se connecte au WebSocket
2. **LOGIN** : Client envoie ses identifiants
3. **JOIN_QUEUE** : Client rejoint la file d'attente
4. **QUEUE_UPDATE** : Client reçoit des mises à jour de la file
5. **GAME_PREPARING** : 4 joueurs trouvés, préparation
6. **GAME_STATE** : Client reçoit l'état du jeu en temps réel
7. **CHANGE_DIRECTION** : Client envoie ses changements de direction
8. **PLAYER_ELIMINATED** : Client éliminé (optionnel)
9. **GAME_END** : Partie terminée, classement final
10. **Retour au menu** : Client peut rejoindre une nouvelle partie

---

## Notes techniques

- **Persistance** : Les parties terminées sont automatiquement sauvegardées en MongoDB
- **Déconnexion** : Un joueur déconnecté pendant une partie continue tout droit jusqu'à collision
- **Nettoyage** : Les parties terminées sont nettoyées après 30 secondes
- **Timeout** : Sécurité de 10 minutes maximum par partie

---