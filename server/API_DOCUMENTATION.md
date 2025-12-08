# Documentation API WebSocket - Serveur Tron

## Vue d'ensemble

Le serveur Tron gère l'authentification, les files d'attente, et les parties de jeu en temps réel via WebSocket.

**Port:** 9898  
**Protocole:** WebSocket

---

## Messages Client → Serveur

| Type | Description | Paramètres | Exemple |
|------|-------------|------------|---------|
| `REGISTER` | Créer un nouveau compte joueur | `pseudo` (string, min 4 caractères), `password` (string, min 4 caractères) | `{ "type": "REGISTER", "pseudo": "player1", "password": "1234" }` |
| `LOGIN` | Se connecter avec un compte existant | `pseudo` (string), `password` (string) | `{ "type": "LOGIN", "pseudo": "player1", "password": "1234" }` |
| `JOIN_QUEUE` | Rejoindre la file d'attente | `gameMode` (string: "SOLO", "TWO_PLAYERS", "FOUR_PLAYERS") | `{ "type": "JOIN_QUEUE", "gameMode": "SOLO" }` |
| `CHANGE_DIRECTION` | Changer la direction de déplacement | `direction` (string: "UP", "DOWN", "LEFT", "RIGHT") | `{ "type": "CHANGE_DIRECTION", "direction": "UP" }` |
| `LEADERBOARD` | Récupérer le classement des joueurs | Aucun | `{ "type": "LEADERBOARD" }` |

---

## Messages Serveur → Client

### Messages de réponse aux actions

| Type | Description | Structure JSON |
|------|-------------|----------------|
| `REGISTER_SUCCESS` | Inscription réussie | `{ "type": "REGISTER_SUCCESS", "data": { "message": "Joueur player1 créé." } }` |
| `REGISTER_ERROR` | Erreur d'inscription | `{ "type": "REGISTER_ERROR", "data": { "message": "..." } }`<br>Messages possibles :<br>- "Ce pseudo est déjà utilisé."<br>- "Le pseudo doit contenir au moins 4 caractères."<br>- "Le mot de passe doit contenir au moins 4 caractères." |
| `LOGIN_SUCCESS` | Connexion réussie | `{ "type": "LOGIN_SUCCESS", "data": { "message": "Connexion réussie." } }` |
| `LOGIN_ERROR` | Erreur de connexion | `{ "type": "LOGIN_ERROR", "data": { "message": "..." } }`<br>Messages possibles :<br>- "Pseudo introuvable."<br>- "Mot de passe incorrect."<br>- "Ce joueur est déjà connecté." |
| `JOIN_QUEUE_SUCCESS` | Ajouté à la file d'attente | `{ "type": "JOIN_QUEUE_SUCCESS" }` |
| `JOIN_QUEUE_ERROR` | Erreur lors de la jonction | `{ "type": "JOIN_QUEUE_ERROR", "data": { "message": "..." } }`<br>Messages possibles :<br>- "Vous devez être connecté pour rejoindre une partie."<br>- "Vous êtes déjà dans une partie en cours."<br>- "Vous êtes déjà dans la file d'attente."<br>- "Mode de jeu invalide." |
| `CHANGE_DIRECTION_ERROR` | Erreur de changement de direction | `{ "type": "CHANGE_DIRECTION_ERROR", "data": { "message": "..." } }`<br>Messages possibles :<br>- "Vous devez être connecté."<br>- "Direction manquante."<br>- "Direction invalide."<br>- "Impossible de changer de direction." |
| `LEADERBOARD_SUCCESS` | Réponse au classement | `{ "type": "LEADERBOARD_SUCCESS", "data": { "players": [{ "rank": 1, "pseudo": "player1", "score": 5000, "winrate": 75 }, ...] } }` |
| `ERROR` | Erreur générale du serveur | `{ "type": "ERROR", "data": { "message": "Erreur serveur lors du traitement du message" } }` |

### Messages automatiques du serveur

| Type | Description | Structure JSON |
|------|-------------|----------------|
| `GAME_STARTING` | Démarrage d'une partie | `{ "type": "GAME_STARTING", "data": { "gameMode": "SOLO", "gridSize": 50, "countdown": 3, "players": [{ "pseudo": "player1", "color": "#FF0000", "position": { "x": 5, "y": 5 }, "direction": "RIGHT" }, ...] } }` |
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

#### Modes de jeu disponibles :
- `"SOLO"` : 1 joueur contre des obstacles
- `"TWO_PLAYERS"` : 2 joueurs (PvP)
- `"FOUR_PLAYERS"` : 4 joueurs (PvP)

---

## Logique du jeu

### Configuration par mode de jeu

| Mode | Joueurs | Taille grille | Vitesse | Countdown | Condition de victoire |
|------|---------|---------------|---------|-----------|----------------------|
| SOLO | 1 | 50×50 | 10 ticks/sec | 3 sec | Survie le plus longtemps |
| TWO_PLAYERS | 2 | 50×50 | 10 ticks/sec | 3 sec | Dernier survivant |
| FOUR_PLAYERS | 4 | 50×50 | 10 ticks/sec | 3 sec | Dernier survivant |

### Grille

- **Valeurs:**
  - `0` : case vide
  - `1-4` : trace du joueur (index + 1)

### Scoring

- **Score = Temps de survie (secondes) + Kills × 100**
- Le temps commence au démarrage de la partie
- Un kill est attribué quand un joueur entre en collision avec la trace d'un autre joueur

### Positions de départ

#### Mode SOLO
| Joueur | Position | Direction initiale |
|--------|----------|-------------------|
| Joueur 1 | Centre | → DROITE |

#### Mode TWO_PLAYERS
| Joueur | Position | Direction initiale |
|--------|----------|-------------------|
| Joueur 1 | Gauche (milieu) | → DROITE |
| Joueur 2 | Droite (milieu) | ← GAUCHE |

#### Mode FOUR_PLAYERS
| Joueur | Position | Direction initiale |
|--------|----------|-------------------|
| Joueur 1 | Haut-gauche | → DROITE |
| Joueur 2 | Haut-droite | ← GAUCHE |
| Joueur 3 | Bas-gauche | ↑ HAUT |
| Joueur 4 | Bas-droite | ↓ BAS |

### Fin de partie

- **SOLO** : La partie continue jusqu'à la collision du joueur
- **TWO_PLAYERS / FOUR_PLAYERS** : La partie se termine quand il reste **1 ou 0 joueur vivant**

Le gagnant est celui avec le **meilleur score**.

---

## Flux typique d'une partie

1. **Connexion** : Client se connecte au WebSocket
2. **REGISTER** : (optionnel) Client crée un compte
3. **LOGIN** : Client envoie ses identifiants
4. **JOIN_QUEUE** : Client rejoint la file d'attente avec un mode de jeu
5. **Attente** : Client affiche "Recherche d'adversaire en cours..."
6. **GAME_STARTING** : Joueurs requis trouvés, informations de la partie envoyées
7. **Countdown** : Attente de 3 secondes avant le démarrage
8. **Boucle de jeu** :
   - Client simule le mouvement des joueurs localement
   - **CHANGE_DIRECTION** : Client envoie ses changements de direction
   - **TURN** : Client reçoit les changements de direction des autres joueurs
   - **COLLISION** : Client reçoit les notifications de collision
9. **GAME_END** : Partie terminée, classement final
10. **Retour au menu** : Client peut rejoindre une nouvelle partie

---

## Architecture serveur

### Managers

Le serveur utilise une architecture modulaire avec des managers dédiés :

- **AuthManager** : Gestion de l'authentification (register, login, déconnexion)
- **QueueManager** : Gestion des files d'attente par mode de jeu
- **GameManager** : Gestion des parties en cours (création, updates, fin)

### Workflow simplifié

1. Client → `REGISTER/LOGIN` → AuthManager
2. Client → `JOIN_QUEUE` → QueueManager → Ajoute à la file du mode choisi
3. Quand assez de joueurs → QueueManager → GameManager crée la partie
4. GameManager → `GAME_STARTING` → Tous les joueurs de la partie
5. Client → `CHANGE_DIRECTION` → GameManager → `TURN` → Autres joueurs
6. GameManager détecte collision → `COLLISION` → Tous les joueurs
7. Partie terminée → GameManager → `GAME_END` → Tous les joueurs

---

## Notes techniques

- **Persistance** : Les parties terminées sont automatiquement sauvegardées en MongoDB
- **Déconnexion** : Un joueur déconnecté pendant une partie continue tout droit jusqu'à collision
- **Nettoyage** : Les parties terminées sont nettoyées après 30 secondes
- **Timeout** : Sécurité de 10 minutes maximum par partie
- **Validations** : 
  - Pseudo minimum 4 caractères
  - Mot de passe minimum 4 caractères
  - Détection de pseudo déjà connecté
  - Vérification si joueur déjà en partie avant de rejoindre la file

---

## Messages supprimés (non supportés)

Les messages suivants ont été supprimés de l'API et ne sont plus supportés :
- ~~`QUEUE_UPDATE`~~ : Les notifications temps réel de la file ont été supprimées
- ~~`STATS`~~ : Statistiques du serveur non utilisées par le client
- ~~`PLAYER_RANK`~~ : Récupération du rang d'un joueur spécifique (non implémenté)
- ~~`ADD_GAME`~~ : Ajout manuel de partie (legacy, non utilisé)

---
