import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, Button, ActivityIndicator, FlatList } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import Joi from 'joi';
import * as SQLite from 'expo-sqlite';
import { initializeApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, sendPasswordResetEmail, onAuthStateChanged } from 'firebase/auth';

// Configuration Firebase (clés du projet weatherApp)
const firebaseConfig = {
  apiKey: "AIzaSyBBR3OvbLX9p-lanWuucxOuzVaCZqKnXG8",
  authDomain: "weatherapp-86722.firebaseapp.com",
  projectId: "weatherapp-86722",
  storageBucket: "weatherapp-86722.firebasestorage.app",
  messagingSenderId: "638814073176",
  appId: "1:638814073176:web:c8e34daa03dc4e422bf52d"
};

const firebaseApp = initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp);

// Ouvre (ou crée) le fichier de base de données local
const db = SQLite.openDatabaseSync('weather_secure.db');

// Fonction pour initialiser les deux tables requises par le sujet
const initDatabase = () => {
  try {
    // Table pour l'historique des villes recherchées
    db.execSync(`
      CREATE TABLE IF NOT EXISTS historique (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE
      );
    `);
    // Table pour enregistrer les favoris de l'utilisateur
    db.execSync(`
      CREATE TABLE IF NOT EXISTS favoris (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE
      );
    `);
    console.log("Base de données initialisée !");
  } catch (error) {
    console.error("Erreur SQLite :", error);
  }
};

// -------------------------------------------------------------------------
// ÉCRAN D'AUTHENTIFICATION (Joi intégré)
// -------------------------------------------------------------------------
function LoginScreen() {
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [loading, setLoading] = useState(false);

  // Schéma Joi : email valide + mdp fort (8 car. min, 1 majuscule, 1 chiffre)
  const schema = Joi.object({
    email: Joi.string().email({ tlds: { allow: false } }).required().messages({
      'string.empty': 'L\'adresse email est obligatoire.',
      'string.email': 'Le format de l\'email n\'est pas valide.'
    }),
    password: Joi.string().min(8).pattern(/[A-Z]/).pattern(/[0-9]/).required().messages({
      'string.empty': 'Le mot de passe est obligatoire.',
      'string.min': 'Le mot de passe doit contenir au moins 8 caractères.',
      'string.pattern.base': 'Le mot de passe doit contenir au moins une majuscule et un chiffre.'
    })
  });

  const handleSubmit = async () => {
    setErrorMessage('');
    // Étape 1 : Joi valide les champs AVANT d'appeler Firebase
    const { error } = schema.validate({ email, password });
    if (error) {
      setErrorMessage(error.details[0].message);
      return;
    }
    setLoading(true);
    try {
      if (isLoginMode) {
        // Connexion avec Firebase
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        // Inscription avec Firebase
        await createUserWithEmailAndPassword(auth, email, password);
      }
      // onAuthStateChanged dans App() détecte automatiquement la connexion
    } catch (firebaseError) {
      // Traduction des erreurs Firebase en français
      if (firebaseError.code === 'auth/user-not-found' || firebaseError.code === 'auth/wrong-password' || firebaseError.code === 'auth/invalid-credential') {
        setErrorMessage('Email ou mot de passe incorrect.');
      } else if (firebaseError.code === 'auth/email-already-in-use') {
        setErrorMessage('Cet email est déjà utilisé.');
      } else if (firebaseError.code === 'auth/network-request-failed') {
        setErrorMessage('Erreur réseau. Vérifiez votre connexion.');
      } else {
        setErrorMessage('Une erreur est survenue. Veuillez réessayer.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!email) {
      setErrorMessage('Entrez votre email pour réinitialiser le mot de passe.');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email);
      setErrorMessage('Email de réinitialisation envoyé !');
    } catch {
      setErrorMessage('Impossible d\'envoyer l\'email. Vérifiez l\'adresse.');
    }
  };

  return (
    <View style={styles.center}>
      <Text style={styles.title}>{isLoginMode ? 'Connexion' : 'Inscription'}</Text>
      <TextInput style={styles.input} placeholder="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
      <TextInput style={styles.input} placeholder="Mot de passe (8 car., maj. et chiffre)" value={password} onChangeText={setPassword} secureTextEntry />
      {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}
      {loading ? (
        <ActivityIndicator size="large" color="#007AFF" style={{ marginVertical: 10 }} />
      ) : (
        <TouchableOpacity style={styles.button} onPress={handleSubmit}>
          <Text style={styles.buttonText}>{isLoginMode ? 'Se connecter' : 'Créer un compte'}</Text>
        </TouchableOpacity>
      )}
      <TouchableOpacity onPress={() => setIsLoginMode(!isLoginMode)} style={{ marginTop: 15 }}>
        <Text style={{ color: '#007AFF' }}>{isLoginMode ? "Pas de compte ? Inscrivez-vous" : "Déjà un compte ? Connectez-vous"}</Text>
      </TouchableOpacity>
      {isLoginMode && (
        <TouchableOpacity onPress={handleResetPassword} style={{ marginTop: 10 }}>
          <Text style={{ color: '#8E8E93', fontSize: 13 }}>Mot de passe oublié ?</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

// -------------------------------------------------------------------------
// ÉCRAN DASHBOARD
// -------------------------------------------------------------------------
function DashboardScreen({ navigation }) {
  const [defaultWeather, setDefaultWeather] = useState(null);
  const [loadingDefault, setLoadingDefault] = useState(true);

  useEffect(() => {
    const API_KEY = "aa3b97a30e8bd94c2f5b73488f5c1995";
    const url = `https://api.openweathermap.org/data/2.5/weather?q=Paris&appid=${API_KEY}&units=metric&lang=fr`;
    fetch(url)
      .then((res) => res.json())
      .then((data) => { setDefaultWeather(data); setLoadingDefault(false); })
      .catch(() => setLoadingDefault(false));
  }, []);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Accueil Météo</Text>

      <View style={styles.defaultWeatherBox}>
        <Text style={styles.defaultWeatherCity}>📍 Paris (par défaut)</Text>
        {loadingDefault ? (
          <ActivityIndicator color="#007AFF" />
        ) : defaultWeather ? (
          <>
            <Text style={styles.defaultWeatherTemp}>{Math.round(defaultWeather.main.temp)}°C</Text>
            <Text style={styles.defaultWeatherDesc}>{defaultWeather.weather[0].description}</Text>
          </>
        ) : (
          <Text style={{ color: '#999' }}>Impossible de charger la météo.</Text>
        )}
      </View>

      <TouchableOpacity style={[styles.button, { backgroundColor: '#34C759', marginBottom: 10 }]} onPress={() => navigation.navigate('Recherche')}>
        <Text style={styles.buttonText}>🔍 Rechercher une ville</Text>
      </TouchableOpacity>
      <TouchableOpacity style={[styles.button, { backgroundColor: '#8E8E93' }]} onPress={() => navigation.navigate('Profil')}>
        <Text style={styles.buttonText}>👤 Voir mon Profil</Text>
      </TouchableOpacity>
    </View>
  );
}

// -------------------------------------------------------------------------
// ÉCRAN RECHERCHE (Appel API OpenWeather)
// -------------------------------------------------------------------------
function SearchScreen({ navigation }) {
  const [city, setCity] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [history, setHistory] = useState([]);

  // Fonction pour lire les 5 dernières lignes de la table historique
const loadHistory = () => {
  try {
    const rows = db.getAllSync('SELECT * FROM historique ORDER BY id DESC LIMIT 5;');
    setHistory(rows); // On met à jour notre état pour rafraîchir l'écran
  } catch (err) {
    console.error("Erreur de lecture de l'historique :", err);
  }
};

// Ce hook se déclenche une seule fois à l'affichage de l'écran Recherche
useEffect(() => {
  loadHistory();
}, []);

  const searchCityWeather = async () => {
    if (!city.trim()) return;
    setLoading(true);
    setError('');

    // Remplacer ici par ta clé récupérée sur OpenWeather !
    const API_KEY = "aa3b97a30e8bd94c2f5b73488f5c1995"; 
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=${API_KEY}&units=metric&lang=fr`;

    try {
      const response = await fetch(url);
      const data = await response.json();

      if (response.ok) {
  // --- AJOUT SQLITE DEBUT ---
  try {
    // INSERT OR REPLACE évite les doublons si la ville a déjà été cherchée.
    // data.name contient le nom officiel de la ville renvoyé par OpenWeather.
    db.runSync(
      'INSERT OR REPLACE INTO historique (name) VALUES (?);', 
      [data.name]
    );

    loadHistory()
    console.log("Ville sauvegardée dans l'historique :", data.name);
  } catch (sqliteError) {
    console.error("Erreur d'écriture dans l'historique :", sqliteError);
  }
  // --- AJOUT SQLITE FIN ---

  // Si tout va bien, on envoie les données reçues à l'écran Détails
  navigation.navigate('Details', { weatherData: data });
} else {
        setError("Ville introuvable. Vérifiez l'orthographe.");
      }
    } catch (err) {
      setError("Erreur réseau. Impossible de joindre l'API.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Recherche</Text>
      <TextInput style={styles.input} placeholder="Entrez le nom d'une ville (ex: Paris)" value={city} onChangeText={setCity} />
      
      {loading ? (
        <ActivityIndicator size="large" color="#007AFF" style={{ marginVertical: 10 }} />
      ) : (
        <TouchableOpacity style={styles.button} onPress={searchCityWeather}>
          <Text style={styles.buttonText}>Rechercher</Text>
        </TouchableOpacity>
      )}

      {error ? <Text style={styles.errorText}>{error}</Text> : null}

      {history.length > 0 && (
        <>
          <Text style={styles.sectionTitle}>🕐 Recherches récentes</Text>
          <FlatList
            data={history}
            keyExtractor={(item) => item.id.toString()}
            style={{ width: '100%' }}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.historyItem}
                onPress={() => setCity(item.name)}
              >
                <Text style={styles.historyText}>{item.name}</Text>
              </TouchableOpacity>
            )}
          />
        </>
      )}
    </View>
  );
}

// -------------------------------------------------------------------------
// ÉCRAN DÉTAILS MÉTÉO
// -------------------------------------------------------------------------
function DetailsScreen({ route }) {
  // On récupère les données envoyées par l'écran précédent
  const { weatherData } = route.params;
  const [isFavorite, setIsFavorite] = useState(false);
  const [favMessage, setFavMessage] = useState('');

  // Vérifie si la ville est déjà en favori au chargement de l'écran
  useEffect(() => {
    const rows = db.getAllSync('SELECT * FROM favoris WHERE name = ?;', [weatherData.name]);
    setIsFavorite(rows.length > 0);
  }, []);

  const toggleFavorite = () => {
    if (isFavorite) {
      // Ville déjà en favori → on la supprime
      db.runSync('DELETE FROM favoris WHERE name = ?;', [weatherData.name]);
      setIsFavorite(false);
      setFavMessage('Retiré des favoris.');
    } else {
      // Ville pas encore en favori → on l'ajoute
      db.runSync('INSERT OR REPLACE INTO favoris (name) VALUES (?);', [weatherData.name]);
      setIsFavorite(true);
      setFavMessage('Ajouté aux favoris !');
    }
    setTimeout(() => setFavMessage(''), 2000);
  };

  return (
    <View style={styles.center}>
      <Text style={styles.title}>{weatherData.name}</Text>
      <Text style={styles.tempText}>{Math.round(weatherData.main.temp)}°C</Text>
      
      <View style={styles.infoBox}>
        <Text style={styles.infoItem}>☁️ Condition : {weatherData.weather[0].description}</Text>
        <Text style={styles.infoItem}>💧 Humidité : {weatherData.main.humidity}%</Text>
        <Text style={styles.infoItem}>💨 Vent : {weatherData.wind.speed} m/s</Text>
      </View>

      <TouchableOpacity
        style={[styles.button, { backgroundColor: isFavorite ? '#FF9500' : '#FF3B30', marginTop: 20 }]}
        onPress={toggleFavorite}
      >
        <Text style={styles.buttonText}>{isFavorite ? '★ Retirer des favoris' : '☆ Ajouter aux favoris'}</Text>
      </TouchableOpacity>

      {favMessage ? <Text style={{ color: '#34C759', marginTop: 10, fontWeight: '600' }}>{favMessage}</Text> : null}
    </View>
  );
}

// -------------------------------------------------------------------------
// ÉCRAN PROFIL
// -------------------------------------------------------------------------
function ProfilScreen({ onLogout, userEmail }) {
  const [favorites, setFavorites] = useState([]);

  // Charge la liste des favoris depuis SQLite à l'ouverture de l'écran
  useEffect(() => {
    const rows = db.getAllSync('SELECT * FROM favoris ORDER BY id DESC;');
    setFavorites(rows);
  }, []);

  const removeFavorite = (name) => {
    db.runSync('DELETE FROM favoris WHERE name = ?;', [name]);
    setFavorites((prev) => prev.filter((f) => f.name !== name));
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Mon Profil</Text>

      <View style={styles.infoBox}>
        <Text style={styles.infoItem}>📧 {userEmail || 'Utilisateur connecté'}</Text>
      </View>

      <Text style={styles.sectionTitle}>⭐ Mes villes favorites</Text>

      {favorites.length === 0 ? (
        <Text style={{ color: '#999', marginTop: 10 }}>Aucun favori enregistré.</Text>
      ) : (
        <FlatList
          data={favorites}
          keyExtractor={(item) => item.id.toString()}
          style={{ width: '100%' }}
          renderItem={({ item }) => (
            <View style={styles.favoriteItem}>
              <Text style={styles.historyText}>⭐ {item.name}</Text>
              <TouchableOpacity onPress={() => removeFavorite(item.name)}>
                <Text style={{ color: 'red', fontWeight: 'bold' }}>✕</Text>
              </TouchableOpacity>
            </View>
          )}
        />
      )}

      <TouchableOpacity style={[styles.button, { backgroundColor: 'red', marginTop: 30 }]} onPress={onLogout}>
        <Text style={styles.buttonText}>Se déconnecter</Text>
      </TouchableOpacity>
    </View>
  );
}

// -------------------------------------------------------------------------
// ARCHITECTURE DES ROUTES
// -------------------------------------------------------------------------
const Stack = createStackNavigator();

export default function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    initDatabase();
    // onAuthStateChanged écoute en temps réel l'état de connexion Firebase
    // Si l'utilisateur est connecté, user contient ses infos. Sinon, user = null.
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthLoading(false);
    });
    return unsubscribe; // Nécessite de désabonner le listener au démontage
  }, []);

  const handleLogout = () => signOut(auth);

  // Pendant que Firebase vérifie la session, on affiche un loader
  if (authLoading) {
    return <View style={styles.center}><ActivityIndicator size="large" color="#007AFF" /></View>;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerStyle: { backgroundColor: '#f4f4f5' } }}>
        {!user ? (
          <Stack.Screen name="Auth" component={LoginScreen} options={{ title: 'Authentification' }} />
        ) : (
          <>
            <Stack.Screen name="Dashboard" component={DashboardScreen} options={{ title: 'Accueil' }} />
            <Stack.Screen name="Recherche" component={SearchScreen} options={{ title: 'Rechercher' }} />
            <Stack.Screen name="Details" component={DetailsScreen} options={{ title: 'Météo en direct' }} />
            <Stack.Screen name="Profil" options={{ title: 'Profil' }}>
              {(props) => <ProfilScreen {...props} onLogout={handleLogout} userEmail={user.email} />}
            </Stack.Screen>
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

// Styles graphiques mis à jour
const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: '#fff' },
  container: { flex: 1, padding: 20, backgroundColor: '#fff', paddingTop: 30 },
  title: { fontSize: 26, fontWeight: 'bold', marginBottom: 20, color: '#333' },
  input: { width: '100%', height: 50, borderColor: '#ccc', borderWidth: 1, borderRadius: 8, paddingHorizontal: 15, marginBottom: 15, backgroundColor: '#fafafa' },
  button: { width: '100%', height: 50, backgroundColor: '#007AFF', justifyContent: 'center', alignItems: 'center', borderRadius: 8, paddingHorizontal: 10 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: 'bold' },
  errorText: { color: 'red', marginTop: 10, fontWeight: '500' },
  tempText: { fontSize: 64, fontWeight: '300', color: '#007AFF', marginVertical: 10 },
  infoBox: { width: '100%', backgroundColor: '#f4f4f5', borderRadius: 12, padding: 20, marginTop: 10, marginBottom: 10 },
  infoItem: { fontSize: 16, marginBottom: 10, color: '#444', fontWeight: '500' },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#333', marginTop: 25, marginBottom: 10 },
  historyItem: { width: '100%', padding: 14, backgroundColor: '#f4f4f5', borderRadius: 8, marginBottom: 8 },
  historyText: { fontSize: 15, color: '#444' },
  favoriteItem: { width: '100%', padding: 14, backgroundColor: '#fff9e6', borderRadius: 8, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: '#ffe58f' },
  defaultWeatherBox: { width: '100%', backgroundColor: '#e8f4fd', borderRadius: 12, padding: 20, marginBottom: 25, alignItems: 'center' },
  defaultWeatherCity: { fontSize: 16, fontWeight: '600', color: '#555', marginBottom: 8 },
  defaultWeatherTemp: { fontSize: 52, fontWeight: '300', color: '#007AFF' },
  defaultWeatherDesc: { fontSize: 15, color: '#666', textTransform: 'capitalize', marginTop: 4 },
});