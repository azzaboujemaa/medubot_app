import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { ref, set, onValue, off } from 'firebase/database';
import { onAuthStateChanged } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { db, auth } from '../firebaseConfig';

const STORAGE_KEY = '@medubot_selection';

const RobotContext = createContext({
  selectedRobot:    null,
  selectedBeach:    null,
  setSelectedRobot: () => {},
  setSelectedBeach: () => {},
  saveSelection:    async () => {},
});

export function RobotProvider({ children }) {
  const [selectedRobot, setSelectedRobot] = useState(null);
  const [selectedBeach, setSelectedBeach] = useState(null);

  // ✅ 1. Au démarrage → charger depuis AsyncStorage (instantané, hors ligne)
  useEffect(() => {
    const loadFromCache = async () => {
      try {
        const cached = await AsyncStorage.getItem(STORAGE_KEY);
        if (cached) {
          const { robot, beach } = JSON.parse(cached);
          if (robot) setSelectedRobot(robot);
          if (beach) setSelectedBeach(beach);
        }
      } catch (e) {
        console.warn('AsyncStorage load error:', e.message);
      }
    };
    loadFromCache();
  }, []);

  // ✅ 2. Quand Firebase Auth est prêt → écouter Firebase en temps réel
  useEffect(() => {
    let dbRef = null;

    const unsubAuth = onAuthStateChanged(auth, (user) => {
      if (dbRef) off(dbRef);
      if (!user?.email) return;

      const key = user.email.replace(/[.@]/g, '_');
      dbRef = ref(db, `profil/${key}`);

      onValue(dbRef, async (snap) => {
        const val = snap.val();
        if (val) {
          if (val.robot) setSelectedRobot(val.robot);
          if (val.beach) setSelectedBeach(val.beach);

          // ✅ Mettre à jour le cache local aussi
          try {
            await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({
              robot: val.robot || null,
              beach: val.beach || null,
            }));
          } catch (e) {
            console.warn('AsyncStorage save error:', e.message);
          }
        }
      });
    });

    return () => {
      unsubAuth();
      if (dbRef) off(dbRef);
    };
  }, []);

  // ✅ 3. Sauvegarder → AsyncStorage + Firebase
  const saveSelection = useCallback(async (robot, beach, userEmail) => {
    // Mise à jour immédiate locale
    setSelectedRobot(robot);
    setSelectedBeach(beach);

    // Sauvegarde AsyncStorage (persiste hors ligne)
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ robot, beach }));
    } catch (e) {
      console.warn('AsyncStorage save error:', e.message);
    }

    // Sauvegarde Firebase (sync web + mobile)
    try {
      const key = userEmail?.replace(/[.@]/g, '_') || 'user';
      await set(ref(db, `profil/${key}`), {
        robot:     robot || null,
        beach:     beach || null,
        timestamp: Date.now(),
      });
    } catch (e) {
      console.warn('Firebase save error:', e.message);
    }
  }, []);

  return (
    <RobotContext.Provider value={{
      selectedRobot,
      selectedBeach,
      setSelectedRobot,
      setSelectedBeach,
      saveSelection,
    }}>
      {children}
    </RobotContext.Provider>
  );
}

export const useRobot = () => useContext(RobotContext);