# WeatherSecureApp
 
Application mobile React Native (Expo) affichant des données météorologiques en temps réel, avec authentification sécurisée Firebase, validation de formulaires Joi et persistance locale SQLite.
 
---
 
## Fonctionnalités
 
- **Authentification complète** : Inscription, Connexion, Déconnexion et Réinitialisation du mot de passe via Firebase Authentication
- **Validation des formulaires** : Validation stricte avec Joi avant tout appel à Firebase (format email, mot de passe fort)
- **Météo en temps réel** : Appel à l'API OpenWeather avec `fetch` (température, humidité, vent, conditions)
- **Historique local** : Les 5 dernières villes recherchées sont sauvegardées en SQLite
- **Favoris persistants** : Ajout/suppression de villes favorites, affichés sur l'écran Profil
- **Protection des routes** : Les écrans météo sont inaccessibles sans être connecté
 
---
 
## Architecture — Les 5 écrans
 
| Écran | Description |
|---|---|
| **Authentification** | Connexion / Inscription avec validation Joi + Firebase |
| **Dashboard** | Météo de Paris affichée par défaut au chargement |
| **Recherche** | Saisie d'une ville + historique des recherches récentes |
| **Détails Météo** | Température, humidité, vent, condition + gestion des favoris |
| **Profil** | Email de l'utilisateur, liste des favoris, bouton déconnexion |
 
---
 
## Stack technique
 
- **React Native** avec **Expo** (SDK 54)
- **React Navigation** (Stack Navigator) pour la navigation et la protection des routes
- **Firebase Authentication** pour la gestion des sessions utilisateurs
- **Joi** pour la validation des formulaires côté client
- **expo-sqlite** pour le stockage local (historique + favoris)
- **OpenWeather API** pour les données météorologiques
 
---
 
## Prérequis
 
- Node.js (v18 ou supérieur)
- npm
- Expo Go installé sur votre téléphone **ou** un émulateur Android (Android Studio)
 
---
 
## Installation
 
**1. Cloner le dépôt**
```bash
git clone <url-du-repo>
cd WeatherSecureApp
```
 
**2. Installer les dépendances**
```bash
npm install
```
 
**3. Configurer les clés API** (voir section suivante)
 
**4. Lancer l'application**
```bash
npx expo start
```
 
Puis scanner le QR code avec Expo Go (téléphone sur le même réseau Wi-Fi) ou appuyer sur `a` pour ouvrir sur l'émulateur Android.
 
> Si vous êtes sous WSL, utilisez le mode tunnel :
> ```bash
> npx expo start --tunnel
> ```
 
---
 
## Configuration des clés
 
### Clé OpenWeather
 
1. Créer un compte sur [openweathermap.org](https://openweathermap.org)
2. Générer une clé API gratuite dans votre tableau de bord
3. Dans `App.js`, remplacer la valeur de `API_KEY` dans `SearchScreen` et `DashboardScreen` :
 
```js
const API_KEY = "VOTRE_CLE_OPENWEATHER";
```
 
### Clé Firebase
 
1. Créer un projet sur [console.firebase.google.com](https://console.firebase.google.com)
2. Activer **Authentication > Email/Mot de passe** dans les méthodes de connexion
3. Ajouter une application Web et copier la configuration
4. Dans `App.js`, remplacer le bloc `firebaseConfig` :
 
```js
const firebaseConfig = {
  apiKey: "VOTRE_API_KEY",
  authDomain: "VOTRE_PROJECT.firebaseapp.com",
  projectId: "VOTRE_PROJECT_ID",
  storageBucket: "VOTRE_PROJECT.firebasestorage.app",
  messagingSenderId: "VOTRE_SENDER_ID",
  appId: "VOTRE_APP_ID"
};
```
 
---
 
## Utilisation de Joi — Validation des formulaires
 
Joi est utilisé dans `LoginScreen` pour valider les données **avant** tout appel réseau (Firebase ou API).
 
**Règles appliquées :**
 
```js
const schema = Joi.object({
  email: Joi.string()
    .email({ tlds: { allow: false } })
    .required(),
  password: Joi.string()
    .min(8)           // Au moins 8 caractères
    .pattern(/[A-Z]/) // Au moins une majuscule
    .pattern(/[0-9]/) // Au moins un chiffre
    .required()
});
```
 
**Exemples de mots de passe :**
- `test` → ❌ Refusé (trop court, pas de majuscule, pas de chiffre)
- `motdepasse` → ❌ Refusé (pas de majuscule, pas de chiffre)
- `Motdepasse1` → ✅ Accepté
 
---
 
## Utilisation de SQLite — Stockage local
 
Deux tables sont créées automatiquement au premier lancement :
 
```sql
CREATE TABLE IF NOT EXISTS historique (
  id   INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE
);
 
CREATE TABLE IF NOT EXISTS favoris (
  id   INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE
);
```
 
- **`historique`** : alimentée automatiquement à chaque recherche réussie (5 dernières villes)
- **`favoris`** : gérée manuellement depuis l'écran Détails (ajout/suppression)
 
Les données persistent après fermeture complète de l'application.
 
---
 
## Tester l'application
 
**1. Créer un compte**
- Lancer l'app → écran Authentification
- Basculer sur "Inscription"
- Email : `test@example.com`
- Mot de passe : `MonPass1` (8 caractères, 1 majuscule, 1 chiffre)
 
**2. Tester la validation Joi**
- Essayer `test` comme mot de passe → message d'erreur en français
- Essayer un email invalide `abc` → message d'erreur
 
**3. Tester la météo**
- Depuis le Dashboard : météo de Paris s'affiche automatiquement
- Aller dans Recherche → taper `London` → voir les détails
 
**4. Tester les favoris**
- Sur l'écran Détails → cliquer "Ajouter aux favoris"
- Aller dans Profil → la ville apparaît dans la liste
- Le favori persiste après avoir fermé et relancé l'app
 
**5. Tester l'historique**
- Rechercher plusieurs villes → elles apparaissent sous le champ de recherche
- Cliquer sur une ville de l'historique → elle se remet dans le champ
 
**6. Tester le reset de mot de passe**
- Écran Connexion → entrer votre email → cliquer "Mot de passe oublié ?"
- Vérifier votre boîte mail
 
---
 
## Structure du projet
 
```
WeatherSecureApp/
├── App.js          # Code source complet (tous les écrans)
├── index.js        # Point d'entrée Expo
├── app.json        # Configuration Expo
├── package.json    # Dépendances
└── README.md       # Ce fichier
```
