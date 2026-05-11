import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { signOut } from 'firebase/auth';
import { auth } from '../firebaseConfig';
import {
  getFirestore, collection, query,
  where, onSnapshot, updateDoc, doc
} from 'firebase/firestore';

const BLUE_PRIMARY = '#1230a0';
const BLUE_DARK    = '#0d1f7a';
const BLUE_CARD    = '#1e4db7';
const BLUE_ACCENT  = '#5b9dff';
const WHITE        = '#ffffff';
const WHITE_70     = 'rgba(255,255,255,0.7)';
const WHITE_50     = 'rgba(255,255,255,0.5)';
const WHITE_10     = 'rgba(255,255,255,0.1)';
const TEAL         = '#5bf0b0';

function statusColor(s) {
  if (s === 'ACTIVE')    return TEAL;
  if (s === 'COMPLETED') return BLUE_ACCENT;
  if (s === 'CANCELLED') return '#ff6b6b';
  return WHITE;
}

function statusLabel(s) {
  if (s === 'ACTIVE')    return 'En cours';
  if (s === 'COMPLETED') return 'Terminée';
  if (s === 'CANCELLED') return 'Annulée';
  return s;
}

export default function ProfilScreen() {
  const user = auth.currentUser;

  const [profile,        setProfile]        = useState(null);
  const [missionDocId,   setMissionDocId]   = useState('');
  const [missionStatus,  setMissionStatus]  = useState('ACTIVE');
  const [missionEndDate, setMissionEndDate] = useState('');
  const [missionZone,    setMissionZone]    = useState('');
  const [missionRobotId, setMissionRobotId] = useState('');
  const [missionStart,   setMissionStart]   = useState('');
  const [saving,         setSaving]         = useState(false);

  // ==========================
  // LOAD PROFILE + MISSION
  // ==========================
  useEffect(() => {
    if (!user) return;

    const firestore = getFirestore();
    const empRef    = doc(firestore, `employees/${user.uid}`);

    const unsubProfile = onSnapshot(empRef, (snap) => {
      if (!snap.exists()) return;
      const data = snap.data();
      setProfile({ id: snap.id, ...data });

      // Écouter mission en temps réel
      const q = query(
        collection(firestore, 'mission'),
        where('employeeName', '==', data.name)
      );

      onSnapshot(q, (mSnap) => {
        if (!mSnap.empty) {
          const m  = mSnap.docs[0];
          const md = m.data();
          setMissionDocId(m.id);
          setMissionStatus(md.status    || 'ACTIVE');
          setMissionEndDate(md.endDate  || '');
          setMissionZone(md.zone        || '');
          setMissionRobotId(md.robotId  || '');
          setMissionStart(md.startDate  || '');
        } else {
          setMissionDocId('');
        }
      });
    });

    return () => unsubProfile();
  }, [user]);

  // ==========================
  // CHANGER STATUT
  // ==========================
 const handleStatusChange = (s) => {
  setMissionStatus(s);
  if (s === 'COMPLETED') {
    const now = new Date();
    const date = now.toISOString().split('T')[0]; // 2026-05-10
    const time = now.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    }); // 09:18
    setMissionEndDate(`${date} ${time}`);
  } else {
    setMissionEndDate('');
  }
};
  // ==========================
  // SAUVEGARDER
  // ==========================
  const saveMission = async () => {
    if (!missionDocId) {
      Alert.alert('Attention', 'Aucune mission trouvée.');
      return;
    }

    setSaving(true);
    try {
      const firestore = getFirestore();
      await updateDoc(doc(firestore, `mission/${missionDocId}`), {
        status:  missionStatus,
        endDate: missionEndDate || null,
      });
      Alert.alert('✅ Succès', 'Mission mise à jour !');
    } catch (e) {
      console.error(e);
      Alert.alert('❌ Erreur', 'Impossible de mettre à jour.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    try { await signOut(auth); }
    catch (e) { console.log(e); }
  };

  if (!profile) {
    return (
      <SafeAreaView style={styles.safe}>
        <ActivityIndicator
          size="large"
          color={BLUE_ACCENT}
          style={{ marginTop: 40 }}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>

      <View style={styles.header}>
        <Text style={styles.headerTitle}>👤 Profil</Text>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >

        {/* ── CARTE PROFIL ── */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={{ fontSize: 32 }}>👩‍💻</Text>
          </View>
          <Text style={styles.profileName}>{profile.name || 'Utilisateur'}</Text>
          <Text style={styles.profileEmail}>{profile.email || ''}</Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleText}>Opérateur MeduBot</Text>
          </View>
        </View>

        {/* ── INFOS MISSION (lecture seule) ── */}
        <View style={styles.formCard}>
          <Text style={styles.formTitle}>📋 Ma mission</Text>

          {missionDocId ? (
            <>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Robot</Text>
                <Text style={styles.infoVal}>MeduBot {missionRobotId}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Zone</Text>
                <Text style={styles.infoVal}>{missionZone}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Début</Text>
                <Text style={styles.infoVal}>{missionStart}</Text>
              </View>
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Fin</Text>
                <Text style={styles.infoVal}>{missionEndDate || '—'}</Text>
              </View>
              <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
                <Text style={styles.infoLabel}>Statut</Text>
                <Text style={[styles.infoVal, { color: statusColor(missionStatus) }]}>
                  {statusLabel(missionStatus)}
                </Text>
              </View>
            </>
          ) : (
            <Text style={{ color: WHITE_50, textAlign: 'center', paddingVertical: 12 }}>
              Aucune mission active
            </Text>
          )}
        </View>

        {/* ── MODIFIER STATUT ── */}
        {missionDocId ? (
          <View style={styles.formCard}>
            <Text style={styles.formTitle}>⚙️ Modifier ma mission</Text>

            {/* STATUT */}
            <Text style={styles.fieldLabel}>Statut</Text>
            <View style={styles.statusRow}>
              {['ACTIVE', 'COMPLETED', 'CANCELLED'].map(s => (
                <TouchableOpacity
                  key={s}
                  style={[
                    styles.statusBtn,
                    missionStatus === s && {
                      backgroundColor: statusColor(s) + '30',
                      borderColor:     statusColor(s)
                    }
                  ]}
                  onPress={() => handleStatusChange(s)}
                >
                  <Text style={[
                    styles.statusBtnText,
                    missionStatus === s && {
                      color:      statusColor(s),
                      fontWeight: '700'
                    }
                  ]}>
                    {statusLabel(s)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* DATE FIN AUTOMATIQUE */}
            {missionStatus === 'COMPLETED' && (
              <View style={styles.endDateBox}>
                <Text style={styles.fieldLabel}>Date de fin</Text>
                <Text style={styles.endDateVal}>✅ {missionEndDate}</Text>
              </View>
            )}

            {/* BOUTON ENREGISTRER */}
            <TouchableOpacity
              style={[styles.saveBtn, saving && { opacity: 0.6 }]}
              onPress={saveMission}
              disabled={saving}
            >
              <Text style={styles.saveBtnText}>
                {saving ? 'Enregistrement...' : 'Enregistrer'}
              </Text>
            </TouchableOpacity>

          </View>
        ) : null}

        {/* ── LOGOUT ── */}
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutText}>↩ Déconnexion</Text>
        </TouchableOpacity>

        <View style={{ height: 20 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: BLUE_PRIMARY },
  header: {
    backgroundColor: BLUE_PRIMARY,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: WHITE_10,
  },
  headerTitle:   { color: WHITE, fontSize: 18, fontWeight: '700' },
  scroll:        { flex: 1, backgroundColor: '#1a3a8f' },
  scrollContent: { padding: 14, gap: 14 },

  // PROFIL
  profileCard: {
    backgroundColor: BLUE_CARD, borderRadius: 20, padding: 24,
    alignItems: 'center', gap: 8,
    borderWidth: 1, borderColor: WHITE_10,
  },
  avatar: {
    width: 80, height: 80, borderRadius: 40,
    backgroundColor: BLUE_PRIMARY,
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: BLUE_ACCENT, marginBottom: 4,
  },
  profileName:  { color: WHITE, fontSize: 20, fontWeight: '700' },
  profileEmail: { color: WHITE_70, fontSize: 13 },
  roleBadge: {
    backgroundColor: 'rgba(91,157,255,0.2)',
    borderRadius: 8, paddingHorizontal: 12,
    paddingVertical: 4, marginTop: 4,
  },
  roleText: { color: BLUE_ACCENT, fontSize: 12, fontWeight: '600' },

  // FORM CARD
  formCard: {
    backgroundColor: BLUE_CARD, borderRadius: 18, padding: 16,
    borderWidth: 1, borderColor: WHITE_10, gap: 8,
  },
  formTitle:  { color: WHITE, fontSize: 15, fontWeight: '700', marginBottom: 4 },
  fieldLabel: {
    color: WHITE_70, fontSize: 12,
    textTransform: 'uppercase', letterSpacing: 0.8,
  },

  // INFO ROWS (lecture seule)
  infoRow: {
    flexDirection: 'row', justifyContent: 'space-between',
    alignItems: 'center', paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: WHITE_10,
  },
  infoLabel: { color: WHITE_70, fontSize: 13 },
  infoVal:   { color: WHITE, fontSize: 13, fontWeight: '600' },

  // STATUT BUTTONS
  statusRow: { flexDirection: 'row', gap: 8, marginTop: 4 },
  statusBtn: {
    flex: 1, paddingVertical: 10, borderRadius: 10,
    borderWidth: 1, borderColor: WHITE_10,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  statusBtnText: { color: WHITE_70, fontSize: 12 },

  // DATE FIN AUTO
  endDateBox: {
    backgroundColor: 'rgba(91,240,176,0.08)',
    borderRadius: 12, padding: 12,
    borderWidth: 1, borderColor: 'rgba(91,240,176,0.2)',
    marginTop: 4, alignItems: 'center',
  },
  endDateVal: {
    color: TEAL, fontSize: 15,
    fontWeight: '700', marginTop: 4,
  },

  // SAVE
  saveBtn: {
    backgroundColor: BLUE_ACCENT, borderRadius: 12,
    padding: 14, alignItems: 'center', marginTop: 4,
  },
  saveBtnText: { color: WHITE, fontSize: 14, fontWeight: '700' },

  // LOGOUT
  logoutBtn: {
    backgroundColor: 'rgba(255,100,100,0.15)',
    borderRadius: 14, padding: 16, alignItems: 'center',
    borderWidth: 1, borderColor: 'rgba(255,100,100,0.3)',
  },
  logoutText: { color: '#ff7070', fontSize: 15, fontWeight: '600' },
});