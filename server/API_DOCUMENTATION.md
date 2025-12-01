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

### État initial du jeu (GAME_STATE)

Envoyé une seule fois au démarrage de la partie.

```json
{
  "type": "GAME_STATE",
  "data": {
    "gameId": "game_1",
    "state": "PLAYING",
    "gridSize": 50,
    "players": [
      {
        "pseudo": "player1",
        "index": 0,
        "color": "#FF0000",
        "position": { "x": 5, "y": 5 },
        "direction": "RIGHT",
        "alive": true,
        "score": 0,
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

**Note:** Ce message contient l'état complet initial. Ensuite, seuls les événements (TURN, COLLISION) sont envoyés.

---

### Changement de direction (TURN)

Envoyé automatiquement quand un joueur change de direction.

```json
{
  "type": "TURN",
  "idPlayer": "player1",
  "direction": "LEFT"
}
```

**Directions possibles:** `"UP"`, `"DOWN"`, `"LEFT"`, `"RIGHT"`

**Note:** Le client doit appliquer ce changement de direction au joueur correspondant.

---

### Collision d'un joueur (COLLISION)

Envoyé automatiquement quand un joueur entre en collision.

```json
{
  "type": "COLLISION",
  "idPlayer": "player2",
  "byWho": "wall"
}
```

**Valeurs possibles pour `byWho`:**
- `"wall"` : collision avec un mur
- `"self"` : collision avec sa propre trace
- `"disconnect"` : déconnexion du joueur
- Un pseudo (ex: `"player1"`) : collision avec la trace d'un autre joueur

**Note:** Le client doit marquer le joueur comme mort et arrêter son déplacement.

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
6. **GAME_STATE** : Client reçoit l'état initial complet (une seule fois)
7. **Boucle de jeu** :
   - Client simule le mouvement des joueurs localement
   - **CHANGE_DIRECTION** : Client envoie ses changements de direction
   - **TURN** : Client reçoit les changements de direction des autres joueurs
   - **COLLISION** : Client reçoit les notifications de collision
8. **GAME_END** : Partie terminée, classement final
9. **Retour au menu** : Client peut rejoindre une nouvelle partie

---

## Notes techniques

- **Persistance** : Les parties terminées sont automatiquement sauvegardées en MongoDB
- **Déconnexion** : Un joueur déconnecté pendant une partie continue tout droit jusqu'à collision
- **Nettoyage** : Les parties terminées sont nettoyées après 30 secondes
- **Timeout** : Sécurité de 10 minutes maximum par partie

---