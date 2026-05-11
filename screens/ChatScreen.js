import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TextInput,
  TouchableOpacity, ScrollView, KeyboardAvoidingView,
  Platform, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  collection, addDoc, onSnapshot,
  orderBy, query, serverTimestamp,
  updateDoc, doc,
} from 'firebase/firestore';
import { firestore, auth } from '../firebaseConfig';

const BLUE_PRIMARY = '#1230a0';
const BLUE_CARD    = '#1e4db7';
const BLUE_ACCENT  = '#5b9dff';
const TEAL         = '#5bf0b0';
const WHITE        = '#ffffff';
const WHITE_70     = 'rgba(255,255,255,0.7)';
const WHITE_10     = 'rgba(255,255,255,0.1)';

const adminId = "mtiUdBvjUeU5B69O3T8fmHzUAkO2";

export default function ChatScreen() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);

  const scrollRef = useRef();

  const user = auth.currentUser;

  // ✅ fonction convId propre
  const getConvId = (uid1, uid2) => {
    return uid1 < uid2
      ? `${uid1}_${uid2}`
      : `${uid2}_${uid1}`;
  };

  const convId = user ? getConvId(adminId, user.uid) : null;

  // 🔥 Écoute messages
  useEffect(() => {
    if (!convId) return;

    console.log("convId mobile:", convId);

    const q = query(
      collection(firestore, `chats/${convId}/messages`),
      orderBy('timestamp', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snap) => {
      const msgs = snap.docs.map(d => ({
        id: d.id,
        ...d.data()
      }));

      setMessages(msgs);
      setLoading(false);

      // ✅ marquer admin comme lus
      snap.docs.forEach(async (d) => {
        const data = d.data();
        if (data.senderRole === 'ADMIN' && !data.read) {
          await updateDoc(
            doc(firestore, `chats/${convId}/messages`, d.id),
            { read: true }
          );
        }
      });

      setTimeout(() => {
        scrollRef.current?.scrollToEnd({ animated: true });
      }, 100);
    });

    return () => unsubscribe();
  }, [convId]);

  // 🔥 envoyer message
  const sendMessage = async () => {
    if (!input.trim() || !convId || !user) return;

    const text = input.trim();
    setInput('');

    try {
      await addDoc(
        collection(firestore, `chats/${convId}/messages`),
        {
          text,
          senderId: user.uid,
          senderName:
            user.displayName ||
            user.email?.split('@')[0] ||
            'Employee',
          senderRole: "EMPLOYEE",
          timestamp: serverTimestamp(),
          read: false,
        }
      );
    } catch (e) {
      console.warn('Send error:', e.message);
    }
  };

  const formatTime = (ts) => {
    if (!ts?.toDate) return '';
    return ts.toDate().toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <SafeAreaView style={styles.safe}>
      
      {/* HEADER */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Admin MeduBot</Text>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >

        {/* MESSAGES */}
        <ScrollView
          ref={scrollRef}
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
        >
          {loading ? (
            <ActivityIndicator color={BLUE_ACCENT} />
          ) : messages.length === 0 ? (
            <Text style={styles.emptyText}>
              Aucun message
            </Text>
          ) : (
            messages.map((msg) => {
              const isMe = msg.senderRole === 'EMPLOYEE';

              return (
                <View
                  key={msg.id}
                  style={[
                    styles.msgRow,
                    isMe ? styles.rowMe : styles.rowOther
                  ]}
                >
                  <View
                    style={[
                      styles.bubble,
                      isMe ? styles.bubbleMe : styles.bubbleOther
                    ]}
                  >
                    <Text style={styles.bubbleText}>
                      {msg.text}
                    </Text>

                    <Text style={styles.time}>
                      {formatTime(msg.timestamp)}
                    </Text>
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>

        {/* INPUT */}
        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder="Écrire..."
            placeholderTextColor={WHITE_70}
          />

          <TouchableOpacity
            style={styles.sendBtn}
            onPress={sendMessage}
          >
            <Text style={{ color: WHITE }}>➤</Text>
          </TouchableOpacity>
        </View>

      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: BLUE_PRIMARY },

  header: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: WHITE_10
  },

  headerTitle: {
    color: WHITE,
    fontSize: 16,
    fontWeight: 'bold'
  },

  scroll: { flex: 1 },
  scrollContent: { padding: 10 },

  emptyText: {
    color: WHITE,
    textAlign: 'center',
    marginTop: 20
  },

  msgRow: { marginVertical: 5 },
  rowMe: { alignItems: 'flex-end' },
  rowOther: { alignItems: 'flex-start' },

  bubble: {
    padding: 10,
    borderRadius: 10,
    maxWidth: '70%'
  },

  bubbleMe: {
    backgroundColor: BLUE_ACCENT
  },

  bubbleOther: {
    backgroundColor: BLUE_CARD
  },

  bubbleText: { color: WHITE },

  time: {
    fontSize: 10,
    color: WHITE_70,
    marginTop: 4
  },

  inputBar: {
    flexDirection: 'row',
    padding: 10
  },

  input: {
    flex: 1,
    backgroundColor: BLUE_CARD,
    color: WHITE,
    padding: 10,
    borderRadius: 20
  },

  sendBtn: {
    marginLeft: 10,
    backgroundColor: BLUE_ACCENT,
    padding: 10,
    borderRadius: 20
  }
});