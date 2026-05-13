import React, { useState, useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Text, View, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { onAuthStateChanged } from 'firebase/auth';

import { auth } from './firebaseConfig';
import { registerForPushNotifications, setupNotificationListeners } from './utils/notifications';
import { RobotProvider } from './context/RobotContext';
import LoginScreen      from './screens/LoginScreen';
import DashboardScreen  from './screens/DashboardScreen';
import CameraNavScreen  from './screens/CameraNavScreen';
import HistoriqueScreen from './screens/HistoriqueScreen';
import ProfilScreen     from './screens/ProfilScreen';
import ChatScreen       from './screens/ChatScreen';

const Tab = createBottomTabNavigator();

const BLUE_DARK   = '#0d1f7a';
const BLUE_ACCENT = '#5b9dff';
const WHITE_45    = 'rgba(255,255,255,0.45)';

function TabIcon({ name, focused }) {

  const icons = {
    Dashboard: 'hardware-chip',
    Caméra: 'camera',
    Historique: 'analytics',
    Profil: 'person',
    Chat: 'chatbubble-ellipses',
  };

  return (
    <View style={{ alignItems: 'center' }}>
      <Ionicons
        name={icons[name]}
        size={22}
        color={focused ? '#00D4FF' : 'gray'}
      />

      {focused && (
        <View
          style={{
            width: 5,
            height: 5,
            borderRadius: 2.5,
            backgroundColor: BLUE_ACCENT,
            marginTop: 2,
          }}
        />
      )}
    </View>
  );
}

function MainTabs() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarIcon: ({ focused }) => <TabIcon name={route.name} focused={focused} />,
          tabBarActiveTintColor: BLUE_ACCENT,
          tabBarInactiveTintColor: WHITE_45,
          tabBarStyle: {
            backgroundColor: BLUE_DARK,
            borderTopColor: 'rgba(255,255,255,0.1)',
            borderTopWidth: 1,
            height: 70,
            paddingBottom: 12,
            paddingTop: 6,
          },
          tabBarLabelStyle: { fontSize: 10, fontWeight: '600' },
        })}
      >
        <Tab.Screen name="Dashboard"  component={DashboardScreen} />
        <Tab.Screen name="Caméra"     component={CameraNavScreen} />
        <Tab.Screen name="Historique" component={HistoriqueScreen} />
        <Tab.Screen name="Profil"     component={ProfilScreen} />
        <Tab.Screen name="Chat"       component={ChatScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

export default function App() {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);

  // Écoute Firebase Auth — détecte login/logout automatiquement
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) registerForPushNotifications();
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <SafeAreaProvider>
        <View style={{ flex: 1, backgroundColor: '#1230a0', alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator size="large" color="#5b9dff" />
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <RobotProvider>
        {user
          ? <MainTabs />
          : <LoginScreen />
        }
      </RobotProvider>
    </SafeAreaProvider>
  );
}