# Documentation API WebSocket - Serveur Tron

## Vue d'ensemble

Le serveur Tron gère l'authentification, les files d'attente, et les parties de jeu en temps réel via WebSocket.

**Port:** 9898  
**Protocole:** WebSocket

---

## Messages Client → Serveur

| Type | Description | Paramètres | Exemple |
|------|-------------|------------|---------|
| `REGISTER` | Créer un nouveau compte joueur | `pseudo` (string), `password` (string) | `{ "type": "REGISTER", "pseudo": "player1", "password": "1234" }` |
| `LOGIN` | Se connecter avec un compte existant | `pseudo` (string), `password` (string) | `{ "type": "LOGIN", "pseudo": "player1", "password": "1234" }` |
| `JOIN_QUEUE` | Rejoindre la file d'attente | Aucun | `{ "type": "JOIN_QUEUE" }` |
| `CHANGE_DIRECTION` | Changer la direction de déplacement | `direction` (string: "UP", "DOWN", "LEFT", "RIGHT") | `{ "type": "CHANGE_DIRECTION", "direction": "UP" }` |
| `LEADERBOARD` | Récupérer le classement des joueurs | Aucun | `{ "type": "LEADERBOARD" }` |
| `STATS` | Obtenir les statistiques du serveur | Aucun | `{ "type": "STATS" }` |

---

## Messages Serveur → Client

### Messages de réponse aux actions

| Type | Description | Structure JSON |
|------|-------------|----------------|
| `REGISTER_SUCCESS` | Inscription réussie | `{ "type": "REGISTER_SUCCESS", "data": { "message": "Joueur player1 créé." } }` |
| `REGISTER_ERROR` | Erreur d'inscription | `{ "type": "REGISTER_ERROR", "data": { "message": "Pseudo déjà existant." } }` |
| `LOGIN_SUCCESS` | Connexion réussie | `{ "type": "LOGIN_SUCCESS", "data": { "message": "Connexion réussie." } }` |
| `LOGIN_ERROR` | Erreur de connexion | `{ "type": "LOGIN_ERROR", "data": { "message": "Pseudo introuvable." } }`<br>ou<br>`{ "type": "LOGIN_ERROR", "data": { "message": "Mot de passe incorrect." } }` |
| `JOIN_QUEUE_SUCCESS` | Rejoindre la file d'attente (succès) | `{ "type": "JOIN_QUEUE_SUCCESS", "data": { "position": 2, "playersNeeded": 4 } }` |
| `JOIN_QUEUE_ERROR` | Erreur lors de la jonction de la file | `{ "type": "JOIN_QUEUE_ERROR", "data": { "message": "..." } }`<br>Messages possibles :<br>- "Vous devez être connecté pour rejoindre une partie."<br>- "Vous êtes déjà dans une partie en cours."<br>- "Vous êtes déjà dans la file d'attente." |
| `CHANGE_DIRECTION_ERROR` | Erreur de changement de direction | `{ "type": "CHANGE_DIRECTION_ERROR", "data": { "message": "..." } }`<br>Messages possibles :<br>- "Vous devez être connecté."<br>- "Direction manquante."<br>- "Direction invalide."<br>- "Impossible de changer de direction." |
| `LEADERBOARD_SUCCESS` | Réponse au classement | `{ "type": "LEADERBOARD_SUCCESS", "data": { "players": [{ "rank": 1, "pseudo": "player1", "score": 5000, "winrate": 75 }, ...] } }` |
| `STATS` | Réponse aux statistiques | `{ "type": "STATS", "data": { "queue": 2, "games": { "total": 3, "playing": 2, "waiting": 1, "finished": 0, "activePlayers": 8 } } }` |
| `ERROR` | Erreur générale du serveur | `{ "type": "ERROR", "data": { "message": "Erreur serveur lors du traitement du message" } }` |

### Messages automatiques du serveur

| Type | Description | Structure JSON |
|------|-------------|----------------|
| `QUEUE_UPDATE` | Mise à jour de la file d'attente | `{ "type": "QUEUE_UPDATE", "data": { "position": 2, "playersNeeded": 4 } }` |
| `GAME_STARTING` | Démarrage d'une partie | `{ "type": "GAME_STARTING", "data": { "gridSize": 50, "countdown": 3, "players": [{ "pseudo": "player1", "color": "#FF0000", "position": { "x": 5, "y": 5 }, "direction": "RIGHT" }, ...] } }` |
| `TURN` | Changement de direction d'un joueur | `{ "type": "TURN", "data": { "pseudo": "player1", "direction": "LEFT" } }` |
| `COLLISION` | Collision d'un joueur | `{ "type": "COLLISION", "data": { "pseudo": "player2", "byWho": "WALL" } }` |
| `GAME_END` | Fin de partie | `{ "type": "GAME_END", "data": { "duration": 45, "ranking": [{ "rank": 1, "pseudo": "player1", "score": 450, "kills": 2, "winner": true }, ...] } }` |

### Détails des valeurs

#### Valeurs de `byWho` dans `COLLISION` :
- `"WALL"` : collision avec un mur
- `"SELF"` : collision avec sa propre trace
- `"DISCONNECT"` : déconnexion du joueur
- `"pseudo"` (ex: `"player1"`) : collision avec la trace d'un autre joueur

#### Directions valides :
- `"UP"` : Haut
- `"DOWN"` : Bas
- `"LEFT"` : Gauche
- `"RIGHT"` : Droite

**Note:** Les demi-tours (180°) sont automatiquement refusés.

---

## Logique du jeu

### Configuration

| Paramètre | Valeur | Description |
|-----------|--------|-------------|
| Joueurs par partie | 4 | Nombre de joueurs requis pour démarrer |
| Taille de la grille | 50×50 | Taille par défaut de la grille |
| Vitesse de jeu | 10 ticks/sec | 100ms par tick |
| Compte à rebours | 3 secondes | Avant le démarrage de la partie |

### Grille

- **Valeurs:**
  - `0` : case vide
  - `1-4` : trace du joueur (index + 1)

### Scoring

- **Score = Temps de survie (secondes) + Kills × 100**
- Le temps commence au démarrage de la partie
- Un kill est attribué quand un joueur entre en collision avec la trace d'un autre joueur

### Positions de départ

| Joueur | Position | Direction initiale |
|--------|----------|-------------------|
| Joueur 1 | Haut-gauche | → DROITE |
| Joueur 2 | Haut-droite | ← GAUCHE |
| Joueur 3 | Bas-gauche | ↑ HAUT |
| Joueur 4 | Bas-droite | ↓ BAS |

### Fin de partie

La partie se termine quand il reste **1 ou 0 joueur vivant**. Le gagnant est celui avec le **meilleur score**.

---

## Flux typique d'une partie

1. **Connexion** : Client se connecte au WebSocket
2. **LOGIN** : Client envoie ses identifiants
3. **JOIN_QUEUE** : Client rejoint la file d'attente
4. **QUEUE_UPDATE** : Client reçoit des mises à jour de la file
5. **GAME_STARTING** : 4 joueurs trouvés, informations de la partie envoyées
6. **Countdown** : Attente de 3 secondes avant le démarrage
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
