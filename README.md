# MeduBot Mobile App 🪼🤖

Application mobile React Native / Expo Go pour le dashboard MeduBot.

## Structure du projet

```
MeduBotApp/
├── App.js                        # Navigation principale (Bottom Tabs)
├── app.json                      # Config Expo
├── package.json
├── babel.config.js
└── screens/
    ├── DashboardScreen.js        # Page principale (carte bot, capteurs, vidéo, météo, carte)
    ├── HistoriqueScreen.js       # Historique des collectes
    ├── ProfilScreen.js           # Profil utilisateur
    └── ChatScreen.js             # Chat avec le bot
```

## Installation

### Prérequis
- Node.js 18+
- Application Expo Go sur votre téléphone (iOS ou Android)

### Étapes

```bash
# 1. Installer les dépendances
npm install

# 2. Lancer le serveur Expo
npx expo start

# 3. Scanner le QR code avec Expo Go
```

## Fonctionnalités

| Écran | Fonctionnalité |
|-------|----------------|
| **Dashboard** | Données MeduBot D01, capteurs eau, vidéo live, météo, carte GPS |
| **Historique** | Statistiques et sessions passées |
| **Profil** | Infos utilisateur, paramètres, déconnexion |
| **Chat** | Messagerie avec l'assistant MeduBot |

## Intégration temps réel

Pour connecter les vrais capteurs, remplacez les `LoadingText` dans `DashboardScreen.js` :

```js
// Exemple avec MQTT ou WebSocket
useEffect(() => {
  const ws = new WebSocket('ws://votre-serveur/medubot');
  ws.onmessage = (e) => {
    const data = JSON.parse(e.data);
    setWaterTemp(data.temperature);
    setTurbidity(data.turbidity);
  };
  return () => ws.close();
}, []);
```

## Technologies
- React Native 0.74
- Expo SDK 51
- React Navigation (Bottom Tabs)
- react-native-maps (carte GPS)
- expo-location (géolocalisation)
