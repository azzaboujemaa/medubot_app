import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, Image, ScrollView, StyleSheet,
  TouchableOpacity, Linking, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import MapView, { Marker } from 'react-native-maps';
import { ref, onValue } from 'firebase/database';
import { db, auth } from '../firebaseConfig';
import axios from 'axios';
import { useRobot } from '../context/RobotContext';
import {
  getFirestore, doc, onSnapshot,
  collection, query, where
} from 'firebase/firestore';

const WEATHER_API_KEY = "098250634109702806949e6b9dd9371a";

const BLUE_DARK    = '#0d1f7a';
const BLUE_PRIMARY = '#1230a0';
const BLUE_CARD    = '#1e4db7';
const BLUE_ACCENT  = '#5b9dff';
const TEAL         = '#5bf0b0';
const ORANGE       = '#f5a623';
const RED          = '#ff5a5a';
const WHITE        = '#ffffff';
const WHITE_70     = 'rgba(255,255,255,0.7)';
const WHITE_50     = 'rgba(255,255,255,0.5)';
const WHITE_10     = 'rgba(255,255,255,0.1)';

const NB_MEDUSES = 30;
const POIDS_KG   = 28;

function weatherIcon(code) {
  if (!code)       return '🌡️';
  if (code < 300)  return '⛈️';
  if (code < 500)  return '🌧️';
  if (code < 600)  return '🌧️';
  if (code < 700)  return '❄️';
  if (code < 800)  return '🌫️';
  if (code === 800) return '☀️';
  if (code < 803)  return '⛅';
  return '☁️';
}

function turbiditeColor(status) {
  if (!status) return WHITE;
  if (status.includes('claire') || status.includes('Claire')) return TEAL;
  if (status.includes('trouble') || status.includes('Trouble')) return ORANGE;
  return RED;
}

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

export default function DashboardScreen() {

  const { selectedRobot, selectedBeach, setSelectedRobot, setSelectedBeach } = useRobot();

  // SENSORS
  const [temperature, setTemperature] = useState(null);
  const [turbidite,   setTurbidite]   = useState(null);
  const [turbStatus,  setTurbStatus]  = useState(null);
  const [botLocation, setBotLocation] = useState({
    latitude:  35.83055783333333,
    longitude: 10.587394166666666,
  });
  const [botAddress, setBotAddress] = useState('');
  const [lastUpdate, setLastUpdate] = useState(null);

  // METEO
  const [meteoTemp,  setMeteoTemp]  = useState(null);
  const [meteoDesc,  setMeteoDesc]  = useState('');
  const [employeeName, setEmployeeName] = useState('');
  useEffect(() => {
  if (!auth.currentUser) return;
  const firestore = getFirestore();
  const empRef = doc(firestore, `employees/${auth.currentUser.uid}`);
  onSnapshot(empRef, (snap) => {
    if (snap.exists()) {
      setEmployeeName(snap.data().name || '');
    }
  });
}, []);
  const [meteoCode,  setMeteoCode]  = useState(null);
  const [meteoVille, setMeteoVille] = useState('');

  // MISSION
  const [missionZone,      setMissionZone]      = useState('');
  const [missionRobotId,   setMissionRobotId]   = useState('');
  const [missionStartDate, setMissionStartDate] = useState('');
  const [missionEndDate,   setMissionEndDate]   = useState('');
  const [missionStatus,    setMissionStatus]    = useState('');
  const [hasMission,       setHasMission]       = useState(false);

  const [now, setNow] = useState(new Date());
  const mapRef = useRef(null);

  // ==========================
  // MISSION TEMPS REEL
  // ==========================
  useEffect(() => {
    if (!auth.currentUser) return;

    const firestore = getFirestore();
    const empRef    = doc(firestore, `employees/${auth.currentUser.uid}`);

    const unsubEmp = onSnapshot(empRef, (snap) => {
      if (!snap.exists()) return;
      const empData = snap.data();

      if (empData.robotId) setSelectedRobot({ id: empData.robotId, name: empData.robotId });
      if (empData.zone)    setSelectedBeach({ id: empData.zone,    name: empData.zone    });

      // Écouter mission active
      const q = query(
        collection(firestore, 'mission'),
        where('employeeName', '==', empData.name)
      );

      onSnapshot(q, (mSnap) => {
        if (!mSnap.empty) {
          const md = mSnap.docs[0].data();
          setHasMission(true);
          setMissionRobotId(md.robotId    || '');
          setMissionZone(md.zone          || '');
          setMissionStartDate(md.startDate || '');
          setMissionEndDate(md.endDate     || '');
          setMissionStatus(md.status       || '');
          if (md.robotId) setSelectedRobot({ id: md.robotId, name: md.robotId });
          if (md.zone)    setSelectedBeach({ id: md.zone,    name: md.zone    });
        } else {
          setHasMission(false);
        }
      });
    });

    return () => unsubEmp();
  }, []);

  // ==========================
  // HORLOGE
  // ==========================
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  // ==========================
  // CAPTEURS FIREBASE REALTIME
  // ==========================
  useEffect(() => {
    const unsubTemp = onValue(ref(db, 'sensors/temperature'), (snap) => {
      const val = snap.val();
      if (val) {
        setTemperature(parseFloat(val.value).toFixed(1));
        if (val.timestamp) setLastUpdate(val.timestamp);
      }
    });

    const unsubTurb = onValue(ref(db, 'sensors/turbidity'), (snap) => {
      const val = snap.val();
      if (val) {
        setTurbidite(val.raw !== undefined ? val.raw : null);
        setTurbStatus(val.status || null);
      }
    });

    const unsubGps = onValue(ref(db, 'sensors/gps'), (snap) => {
      const val = snap.val();
      if (val && val.latitude && val.longitude) {
        setBotLocation({
          latitude:  parseFloat(val.latitude),
          longitude: parseFloat(val.longitude),
        });
        if (val.address) setBotAddress(val.address);
      }
    });

    return () => { unsubTemp(); unsubTurb(); unsubGps(); };
  }, []);

  // ==========================
  // METEO
  // ==========================
  useEffect(() => {
    if (!botLocation.latitude) return;
    const fetchMeteo = async () => {
      try {
        const url = `https://api.openweathermap.org/data/2.5/weather?lat=${botLocation.latitude}&lon=${botLocation.longitude}&appid=${WEATHER_API_KEY}&units=metric&lang=fr`;
        const res = await axios.get(url);
        const d   = res.data;
        setMeteoTemp(Math.round(d.main.temp));
        setMeteoDesc(d.weather[0].description);
        setMeteoCode(d.weather[0].id);
        setMeteoVille(d.name);
      } catch (e) {
        console.warn('Météo indisponible:', e.message);
      }
    };
    fetchMeteo();
    const t = setInterval(fetchMeteo, 600000);
    return () => clearInterval(t);
  }, [botLocation.latitude, botLocation.longitude]);

  const ouvrirCarteComplete = () => {
    const { latitude, longitude } = botLocation;
    Linking.openURL(`https://www.google.com/maps?q=${latitude},${longitude}&z=16`)
      .catch(() => Alert.alert('Erreur', "Impossible d'ouvrir Google Maps."));
  };

  const formatTimestamp = (ts) => {
    if (!ts) return '';
    return new Date(ts * 1000).toLocaleTimeString('fr-FR', {
      hour: '2-digit', minute: '2-digit'
    });
  };

  const dateStr = now.toLocaleDateString('fr-FR', {
    weekday: 'short', day: 'numeric', month: 'long', year: 'numeric'
  });
  const timeStr = now.toLocaleTimeString('fr-FR', {
    hour: '2-digit', minute: '2-digit'
  });

  const gaugePct = Math.min((NB_MEDUSES / 50) * 100, 100);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>

      <View style={styles.header}>
        <Image
          source={require('../assets/logo.png')}
          style={{ width: 28, height: 28, resizeMode: 'contain' }}
        />
        <Text style={styles.headerTitle}>MeduBot</Text>
       <View style={styles.headerRight}>
  <Text style={styles.headerUser}>{employeeName || '...'}</Text>
</View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >

      {/* ── CARTE ROBOT + MISSION ── */}
<View style={styles.botCard}>
  <View style={styles.botImgBox}>
    <Image
      source={require('../assets/robot.png')}
      style={{ width: 52, height: 52, resizeMode: 'contain' }}
    />
  </View>

  <View style={{ flex: 1 }}>

    {/* NOM ROBOT */}
    <Text style={styles.botName}>
      MeduBot {missionRobotId || selectedRobot?.name || '---'}
    </Text>

    {/* ZONE */}
    {missionZone ? (
      <Text style={styles.botBeach}>🏖️ {missionZone}</Text>
    ) : null}

    {/* MISSION DETAILS */}
    {hasMission ? (
      <>
        <Text style={styles.missionInfo}>
          Début : {missionStartDate}
        </Text>
        <Text style={styles.missionInfo}>
          Fin : {missionEndDate || '—'}
        </Text>
        <Text style={[styles.missionInfo, { color: statusColor(missionStatus) }]}>
          Statut : {statusLabel(missionStatus)}
        </Text>
      </>
    ) : (
      <Text style={{ color: WHITE_50, fontSize: 12, marginTop: 4 }}>
        Aucune mission active
      </Text>
    )}

    {/* STATS */}
    <Text style={[styles.botLabel, { marginTop: 8 }]}>⚖️ {POIDS_KG} kg collectés</Text>
    <Text style={styles.botBold}>🪼 {NB_MEDUSES} méduses collectées</Text>

    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}>
      <View style={styles.gaugeBox}>
        <View style={styles.gaugeTrack}>
          <View style={[styles.gaugeFill, { width: `${gaugePct}%` }]} />
        </View>
        <Text style={styles.gaugeNum}>{NB_MEDUSES}</Text>
      </View>
      <Text style={styles.gaugeLabel}>Méduses/jour</Text>
    </View>

    <View style={styles.statusRowBot}>
      <View style={styles.onlineDot} />
      <Text style={styles.onlineText}>En ligne</Text>
      {lastUpdate ? (
        <Text style={styles.botMaj}> · màj {formatTimestamp(lastUpdate)}</Text>
      ) : null}
    </View>

  </View>
</View>

        {/* ── CAPTEURS ── */}
        <View style={styles.row}>
          <View style={[styles.sensorCard, { flex: 1 }]}>
            <Text style={styles.sensorLabel}>🌡️ Température eau</Text>
            {temperature !== null ? (
              <Text style={[styles.sensorVal, { color: TEAL }]}>{temperature}</Text>
            ) : (
              <Text style={styles.sensorLoading}>Connexion…</Text>
            )}
            <Text style={styles.sensorUnit}>°C</Text>
          </View>

          <View style={[styles.sensorCard, { flex: 1 }]}>
            <Text style={styles.sensorLabel}>💧 Turbidité</Text>
            {turbidite !== null ? (
              <>
                <Text style={[styles.sensorVal, { color: turbiditeColor(turbStatus) }]}>
                  {turbidite}
                </Text>
                {turbStatus ? (
                  <View style={[styles.turbBadge, { backgroundColor: turbiditeColor(turbStatus) + '25' }]}>
                    <Text style={[styles.turbBadgeText, { color: turbiditeColor(turbStatus) }]}>
                      {turbStatus}
                    </Text>
                  </View>
                ) : null}
              </>
            ) : (
              <Text style={styles.sensorLoading}>Connexion…</Text>
            )}
            <Text style={styles.sensorUnit}>NTU</Text>
          </View>
        </View>

        {/* ── METEO ── */}
        <View style={styles.weatherCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardTitle}>
              🌤 Météo{meteoVille ? ` — ${meteoVille}` : ''}
            </Text>
            <Text style={styles.weatherTemp}>
              {meteoTemp !== null ? `${meteoTemp}°C` : '--°C'}
            </Text>
            {meteoDesc ? <Text style={styles.weatherDesc}>{meteoDesc}</Text> : null}
            <Text style={styles.weatherDate}>{dateStr}</Text>
            <Text style={styles.weatherTime}>{timeStr}</Text>
          </View>
          <Text style={{ fontSize: 52 }}>{weatherIcon(meteoCode)}</Text>
        </View>

        {/* ── CARTE GPS ── */}
        <View style={styles.mapCard}>
          <View style={styles.mapHeader}>
            <Text style={styles.cardTitle}>📍 Localisation du MEDUBOT</Text>
          </View>
          {botAddress ? (
            <Text style={styles.mapAddress} numberOfLines={2}>{botAddress}</Text>
          ) : null}
          <MapView
            ref={mapRef}
            style={styles.map}
            region={{
              latitude:       botLocation.latitude,
              longitude:      botLocation.longitude,
              latitudeDelta:  0.01,
              longitudeDelta: 0.01,
            }}
            scrollEnabled={false}
            zoomEnabled={false}
          >
            <Marker
              coordinate={botLocation}
              title={`MeduBot ${missionRobotId}`}
              description={botAddress || 'Position GPS en temps réel'}
            />
          </MapView>
          <TouchableOpacity style={styles.mapBtn} onPress={ouvrirCarteComplete}>
            <Text style={styles.mapBtnText}>Voir la carte complète →</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 20 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BLUE_PRIMARY },
  header: {
    backgroundColor: BLUE_PRIMARY, flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 16, paddingVertical: 10,
    borderBottomWidth: 1, borderBottomColor: WHITE_10,
  },
  headerTitle:  { color: WHITE, fontSize: 16, fontWeight: '700', flex: 1, marginLeft: 10 },
  headerRight:  { flexDirection: 'row', alignItems: 'center', gap: 8 },
  headerUser:   { color: WHITE_70, fontSize: 14 },
  scroll:        { flex: 1, backgroundColor: '#1a3a8f' },
  scrollContent: { padding: 14, gap: 12 },

  // BOT CARD
  botCard: {
    backgroundColor: BLUE_CARD, borderRadius: 18, padding: 14,
    flexDirection: 'row', alignItems: 'center', gap: 14,
    borderWidth: 1, borderColor: WHITE_10,
  },
  botImgBox: {
    width: 68, height: 68, borderRadius: 16,
    backgroundColor: BLUE_PRIMARY, alignItems: 'center', justifyContent: 'center',
  },
  botName:      { color: WHITE, fontSize: 16, fontWeight: '700', marginBottom: 2 },
  botBeach:     { color: TEAL, fontSize: 11, marginBottom: 2 },
  botLabel:     { color: WHITE_70, fontSize: 12, marginBottom: 2 },
  botBold:      { color: WHITE, fontSize: 13, fontWeight: '600' },
  botMaj:       { color: WHITE_50, fontSize: 11 },
  gaugeBox:     { alignItems: 'center', gap: 2 },
  gaugeTrack:   { width: 60, height: 8, backgroundColor: WHITE_10, borderRadius: 4, overflow: 'hidden' },
  gaugeFill:    { height: 8, backgroundColor: BLUE_ACCENT, borderRadius: 4 },
  gaugeNum:     { color: BLUE_ACCENT, fontSize: 12, fontWeight: '700' },
  gaugeLabel:   { color: WHITE_50, fontSize: 11 },
  statusRowBot: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  onlineDot:    { width: 8, height: 8, borderRadius: 4, backgroundColor: TEAL },
  onlineText:   { color: TEAL, fontSize: 12, fontWeight: '600' },

  missionInfo: {
  color: WHITE_70,
  fontSize: 12,
  marginTop: 2,
},
  // SENSORS
  row: { flexDirection: 'row', gap: 12 },
  sensorCard: {
    backgroundColor: BLUE_CARD, borderRadius: 14, padding: 14,
    borderWidth: 1, borderColor: WHITE_10, gap: 4,
  },
  sensorLabel:   { color: WHITE_70, fontSize: 11, marginBottom: 4 },
  sensorVal:     { fontSize: 28, fontWeight: '700' },
  sensorLoading: { color: 'rgba(255,255,255,0.35)', fontSize: 13, fontStyle: 'italic' },
  sensorUnit:    { color: WHITE_50, fontSize: 10, marginTop: 2 },
  turbBadge: {
    borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3,
    alignSelf: 'flex-start', marginTop: 4,
  },
  turbBadgeText: { fontSize: 11, fontWeight: '600' },

  // METEO
  cardTitle: { color: WHITE_70, fontSize: 11, textTransform: 'uppercase', letterSpacing: 1 },
  weatherCard: {
    backgroundColor: BLUE_CARD, borderRadius: 18, padding: 16,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    borderWidth: 1, borderColor: WHITE_10,
  },
  weatherTemp: { color: WHITE, fontSize: 40, fontWeight: '700', marginVertical: 4 },
  weatherDesc: { color: BLUE_ACCENT, fontSize: 12, textTransform: 'capitalize', marginBottom: 4 },
  weatherDate: { color: WHITE_70, fontSize: 12 },
  weatherTime: { color: WHITE_50, fontSize: 12, marginTop: 2 },

  // MAP
  mapCard: {
    backgroundColor: BLUE_CARD, borderRadius: 18, overflow: 'hidden',
    borderWidth: 1, borderColor: WHITE_10,
  },
  mapHeader:  { padding: 12, paddingBottom: 4 },
  mapAddress: { color: WHITE_50, fontSize: 11, paddingHorizontal: 12, paddingBottom: 8 },
  map:        { width: '100%', height: 180 },
  mapBtn:     { backgroundColor: '#3b6de0', margin: 12, borderRadius: 10, padding: 12, alignItems: 'center' },
  mapBtnText: { color: WHITE, fontSize: 13, fontWeight: '600' },
});