import { initializeApp, getApps, getApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCmcIu_BsglsV9prk_rCT9GqCZDPzZPe_s",
  authDomain: "medubot-dd193.firebaseapp.com",
  databaseURL: "https://medubot-dd193-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "medubot-dd193",
  storageBucket: "medubot-dd193.firebasestorage.app",
  messagingSenderId: "176423599708",
  appId: "1:176423599708:web:d16d5cb8dfd7d3a39cb099"
};


// ✅ Init une seule fois — résout l'erreur duplicate-app
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

export const db        = getDatabase(app);
export const auth      = getAuth(app);
export const firestore = getFirestore(app);
export default app;