import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

// 🔥 Firebase
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../firebaseConfig';

const { width } = Dimensions.get('window');

const BLUE_DARK   = '#0d1f7a';
const BLUE_PRIMARY = '#1230a0';
const BLUE_CARD   = '#1e4db7';
const BLUE_ACCENT = '#5b9dff';
const WHITE       = '#ffffff';
const WHITE_70    = 'rgba(255,255,255,0.7)';
const WHITE_30    = 'rgba(255,255,255,0.3)';
const WHITE_10    = 'rgba(255,255,255,0.1)';

export default function LoginScreen({ onLogin }) {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState('');

  // 🔥 LOGIN FIREBASE
  const handleLogin = async () => {
    if (!email.trim() || !password.trim()) {
      setError('Veuillez remplir tous les champs.');
      return;
    }

    setError('');
    setLoading(true);

   try {
  await signInWithEmailAndPassword(auth, email, password);
  onLogin && onLogin(); // ← ajouter cette ligne
} catch (err) {
  console.log(err);
  setError('Email ou mot de passe incorrect.');
}

    setLoading(false);
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.kav}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Logo */}
        <View style={styles.brandWrap}>
          <View style={styles.logoCircle}>
             <Image
              source={require('../assets/logo.png')}
              style={{ width: 80, height: 80, resizeMode: 'contain' }}
              />
          </View>
          <Text style={styles.brandTitle}>MeduBot</Text>
          <Text style={styles.brandSub}>Système de collecte de méduses</Text>
        </View>

        {/* Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Connexion</Text>

          {/* Email */}
          <View style={styles.fieldWrap}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="admin@medubot.tn"
              placeholderTextColor={WHITE_30}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
          </View>

          {/* Password */}
          <View style={styles.fieldWrap}>
            <Text style={styles.label}>Mot de passe</Text>
            <TextInput
              style={styles.input}
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              placeholderTextColor={WHITE_30}
              secureTextEntry
            />
          </View>

          {/* Error */}
          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          {/* Button */}
          <TouchableOpacity
            style={[styles.btn, loading && { opacity: 0.7 }]}
            onPress={handleLogin}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color={WHITE} />
            ) : (
              <Text style={styles.btnText}>Se connecter →</Text>
            )}
          </TouchableOpacity>

          <Text style={styles.hint}>
            Utilisez votre compte Firebase
          </Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BLUE_PRIMARY },

  kav: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    gap: 28,
  },

  brandWrap: { alignItems: 'center', gap: 10 },

  logoCircle: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: BLUE_DARK,
    borderWidth: 3,
    borderColor: BLUE_ACCENT,
    alignItems: 'center',
    justifyContent: 'center',
  },

  logoEmoji: { fontSize: 44 },

  brandTitle: {
    color: WHITE,
    fontSize: 32,
    fontWeight: '800',
    letterSpacing: 1,
  },

  brandSub: {
    color: WHITE_70,
    fontSize: 13,
    textAlign: 'center',
  },

  card: {
    width: '100%',
    backgroundColor: BLUE_CARD,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: WHITE_10,
    gap: 16,
  },

  cardTitle: {
    color: WHITE,
    fontSize: 20,
    fontWeight: '700',
  },

  fieldWrap: { gap: 6 },

  label: {
    color: WHITE_70,
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },

  input: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: WHITE_10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: WHITE,
    fontSize: 15,
  },

  errorText: {
    color: '#ff7070',
    fontSize: 13,
    textAlign: 'center',
  },

  btn: {
    backgroundColor: BLUE_ACCENT,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },

  btnText: {
    color: WHITE,
    fontSize: 16,
    fontWeight: '700',
  },

  hint: {
    color: WHITE_30,
    fontSize: 11,
    textAlign: 'center',
  },
});