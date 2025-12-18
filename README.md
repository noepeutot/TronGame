# Tron Game — Groupe4WebClient

Jeu Tron multijoueur (client Cordova + serveur Node.js/WebSocket + MongoDB) permettant : création de compte, connexion, partie rapide, lobbies, classement et historique.

Ce README est une notice d'installation et de lancement. La documentation complète du protocole WebSocket est dans [`server/API_DOCUMENTATION.md`](server/API_DOCUMENTATION.md).

## Contenu du dépôt

```
Groupe4WebClient/
├── www/                    # Client Cordova (HTML/CSS/JS)
│   ├── index.html
│   ├── css/
│   └── js/
│       ├── main.js         # Point d'entrée
│       ├── Controller/     # Contrôleurs
│       ├── View/           # Vues
│       └── Model/          # Modèles
└── server/                 # Serveur Node.js
    ├── Server.js           # Point d'entrée WebSocket
    ├── config/
    │   ├── db.js           # Configuration MongoDB
    │   └── init_db.js      # Script d'initialisation BD
    ├── managers/           # Logique métier (Auth, Queue, Lobby, Game, Rematch)
    ├── entities/           # Entités de jeu (Game, Player)
    ├── services/           # Services BD (leaderboard, historique)
    ├── models/             # Schémas Mongoose
    └── API_DOCUMENTATION.md
```

## Prérequis

- Node.js + npm
- MongoDB (local)
- Cordova

## Installation

```sh
npm install
cd server
npm install
```

## Démarrage

### 1. Démarrer MongoDB

Le serveur se connecte à : `mongodb://127.0.0.1:27017/tronDB`

```sh
# Windows
net start MongoDB

# macOS (Homebrew)
brew services start mongodb-community

# Linux
sudo systemctl start mongodb
```

### 2. (Optionnel) Initialiser la base de données

Le script seed supprime et recrée les données, puis injecte des joueurs/parties de test :

```sh
cd server
node config/init_db.js
```

Comptes de test : `player1` à `player8` (mot de passe : `1234`).

### 3. Lancer le serveur WebSocket

```sh
cd server
npm start
```

Le serveur écoute sur `ws://localhost:8080`.

### 4. Lancer le client Cordova

```sh
cordova platform add browser
cordova run browser
```

Sur Windows, vous pouvez utiliser le script `LaunchCordova.bat` si fourni.

## Ports

| Service           | Port |
| ----------------- | ---- |
| Serveur WebSocket | 8080 |

## Tests sur Android

### Option A : Android en USB (adb reverse)

Cette méthode redirige le port du PC vers le téléphone via USB.

```sh
# 1. Connecter le téléphone en USB (mode débogage activé)
# 2. Rediriger le port
adb reverse tcp:8080 tcp:8080

# 3. Lancer le serveur
node server/Server.js

# 4. Build et lancer sur le téléphone
cordova build android
cordova run android --device
```

Le client peut garder `ws://localhost:8080` car adb redirige vers le PC.

### Option B : Téléphone sur le même WiFi (sans USB)

Pour tester sans câble, le client doit se connecter à l'IP locale du PC.

1. **Trouver l'IP locale du PC** :

   ```sh
   # Windows
   ipconfig
   # macOS/Linux
   ifconfig | grep "inet "
   ```

   **Choisir la bonne IP** : prendre l'adresse IPv4 de l'interface **WiFi active** (commence par `192.168.x.x` ou `10.x.x.x`, pas `169.254.x.x`).  
   Exemple : `192.168.1.186`

2. **Modifier l'URL WebSocket** dans `www/js/Controller/AppController.js` :

   ```js
   this.ws = new WebSocket("ws://192.168.1.186:8080");
   ```

3. **Lancer le serveur** (il écoute déjà sur `0.0.0.0`) :

   ```sh
   node server/Server.js
   ```

4. **Build et installer l'APK** :
   ```sh
   cordova build android
   # Installer manuellement l'APK depuis platforms/android/app/build/outputs/apk/
   ```

## Tests multi-machines (même réseau WiFi)

Pour jouer à plusieurs sur différentes machines :

1. **Même modification** que l'option B : remplacer `localhost` par l'IP du serveur
2. **Tous les clients** (PC ou mobile) doivent pointer vers la même IP
3. **Vérifier le pare-feu** : autoriser les connexions entrantes sur le port 8080

## Dépannage

- **MongoDB non démarré** : le serveur affiche une erreur de connexion.
- **Port 8080 occupé** : arrêter le processus qui écoute sur le port, puis relancer.
- **Android ne se connecte pas** : vérifier que le téléphone est sur le même WiFi et que le pare-feu autorise le port 8080.

## Auteurs

Projet académique M2 MIASHS — Informatique et Cognition, Université Grenoble Alpes.

- Kadir Eramil
- Pablo Montanier
- Noé Peutot
- Célia Tropel
- Jinyang Zhang

## Licence

Ce dépôt est fourni dans le cadre d'un travail universitaire.
