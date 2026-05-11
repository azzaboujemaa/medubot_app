import React from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const BLUE_PRIMARY = '#1230a0';
const BLUE_CARD = '#1e4db7';
const WHITE = '#ffffff';
const WHITE_70 = 'rgba(255,255,255,0.7)';
const WHITE_50 = 'rgba(255,255,255,0.5)';
const WHITE_10 = 'rgba(255,255,255,0.1)';
const TEAL = '#5bf0b0';

const fakeHistory = [
  { date: '12 Avr 2026', meduses: 30, kg: 28, status: 'Terminé' },
  { date: '11 Avr 2026', meduses: 25, kg: 22, status: 'Terminé' },
  { date: '10 Avr 2026', meduses: 18, kg: 16, status: 'Terminé' },
  { date: '09 Avr 2026', meduses: 35, kg: 31, status: 'Terminé' },
  { date: '08 Avr 2026', meduses: 12, kg: 10, status: 'Annulé' },
  { date: '07 Avr 2026', meduses: 28, kg: 25, status: 'Terminé' },
];

export default function HistoriqueScreen() {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🕐 Historique</Text>
      </View>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>148</Text>
            <Text style={styles.statLabel}>Total méduses</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>132 kg</Text>
            <Text style={styles.statLabel}>Total collecté</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNum}>5</Text>
            <Text style={styles.statLabel}>Sessions</Text>
          </View>
        </View>

        {fakeHistory.map((item, i) => (
          <View key={i} style={styles.histCard}>
            <View style={styles.histLeft}>
              <Text style={styles.histDate}>{item.date}</Text>
              <Text style={styles.histDetail}>🪼 {item.meduses} méduses · ⚖️ {item.kg} kg</Text>
            </View>
            <View
              style={[
                styles.badge,
                { backgroundColor: item.status === 'Terminé' ? 'rgba(91,240,176,0.15)' : 'rgba(255,100,100,0.15)' },
              ]}
            >
              <Text
                style={[
                  styles.badgeText,
                  { color: item.status === 'Terminé' ? TEAL : '#ff7070' },
                ]}
              >
                {item.status}
              </Text>
            </View>
          </View>
        ))}
        <View style={{ height: 20 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BLUE_PRIMARY },
  header: {
    backgroundColor: BLUE_PRIMARY,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: WHITE_10,
  },
  headerTitle: { color: WHITE, fontSize: 18, fontWeight: '700' },
  scroll: { flex: 1, backgroundColor: '#1a3a8f' },
  scrollContent: { padding: 14, gap: 12 },
  statsRow: { flexDirection: 'row', gap: 10 },
  statBox: {
    flex: 1,
    backgroundColor: BLUE_CARD,
    borderRadius: 14,
    padding: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: WHITE_10,
  },
  statNum: { color: WHITE, fontSize: 18, fontWeight: '700' },
  statLabel: { color: WHITE_50, fontSize: 10, marginTop: 2, textAlign: 'center' },
  histCard: {
    backgroundColor: BLUE_CARD,
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: WHITE_10,
  },
  histLeft: { gap: 4 },
  histDate: { color: WHITE, fontSize: 14, fontWeight: '600' },
  histDetail: { color: WHITE_70, fontSize: 12 },
  badge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  badgeText: { fontSize: 12, fontWeight: '600' },
});
