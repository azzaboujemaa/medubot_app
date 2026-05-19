import "react-native-url-polyfill/auto";
import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  PanResponder,
  Animated,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import * as ScreenOrientation from "expo-screen-orientation";
import { useFocusEffect } from "@react-navigation/native";

import mqtt from "mqtt/dist/mqtt";
import { Buffer } from "buffer";
import process from "process";

global.Buffer = Buffer;
global.process = process;

const BLUE_ACCENT = "#5b9dff";
const BLUE_DARK = "#0d1f7a";
const WHITE = "#ffffff";
const WHITE_10 = "rgba(255,255,255,0.1)";
const TEAL = "#5bf0b0";
const RED = "#ff5a5a";

const JOYSTICK_R = 60;
const THUMB_R = 26;

const TOPIC = "medubot/robot01/cmd";
const BROKER_WS = "ws://192.168.0.254:9001";

function useMQTT(brokerWsUrl, topic) {
  const [connected, setConnected] = useState(false);
  const clientRef = useRef(null);
  const clientIdRef = useRef(
    "rn_robot_" + Math.random().toString(16).substring(2, 10)
  );

  useEffect(() => {
    const client = mqtt.connect(brokerWsUrl, {
      clientId: clientIdRef.current,
      keepalive: 60,
      reconnectPeriod: 2000,
      connectTimeout: 10000,
      clean: true,
      queueQoSZero: false,
      protocolVersion: 4,
    });

    clientRef.current = client;

    client.on("connect", () => {
      console.log("✅ MQTT connecté");
      setConnected(true);
    });

    client.on("reconnect", () => {
      console.log("🔄 Reconnexion MQTT...");
      setConnected(false);
    });

    client.on("close", () => {
      console.log("🔌 MQTT fermé");
      setConnected(false);
    });

    client.on("error", (err) => {
      console.log("❌ MQTT erreur:", err.message);
    });

    return () => {
      client.end(true);
      clientRef.current = null;
    };
  }, [brokerWsUrl]);

  const publish = useCallback(
    (cmd, x = 0, y = 0) => {
      const client = clientRef.current;

      if (!client || !client.connected) {
        console.log("❌ MQTT pas connecté");
        return false;
      }

      const message = JSON.stringify({
        deviceId: "ROBOT_01",
        command: cmd,
        x,
        y,
        timestamp: Date.now(),
      });

      client.publish(topic, message, { qos: 0, retain: false });
      console.log("📤 →", cmd);
      return true;
    },
    [topic]
  );

  return { connected, publish };
}

function Joystick({ onMove, onRelease }) {
  const pos = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onStartShouldSetPanResponderCapture: () => true,
      onMoveShouldSetPanResponderCapture: () => true,

      onPanResponderMove: (_, g) => {
        const dist = Math.sqrt(g.dx * g.dx + g.dy * g.dy);
        const ratio = dist > JOYSTICK_R ? JOYSTICK_R / dist : 1;

        const nx = g.dx * ratio;
        const ny = g.dy * ratio;

        pos.setValue({ x: nx, y: ny });

        onMove({
          x: nx / JOYSTICK_R,
          y: ny / JOYSTICK_R,
        });
      },

      onPanResponderRelease: () => {
        Animated.spring(pos, {
          toValue: { x: 0, y: 0 },
          useNativeDriver: false,
        }).start();

        onRelease();
      },

      onPanResponderTerminate: () => {
        Animated.spring(pos, {
          toValue: { x: 0, y: 0 },
          useNativeDriver: false,
        }).start();

        onRelease();
      },
    })
  ).current;

  return (
    <View style={styles.joystickZone} {...panResponder.panHandlers}>
      <View style={styles.joystickOuter} />
      <View style={styles.joystickInner} />

      <Text style={[styles.arrow, { top: 6 }]}>▲</Text>
      <Text style={[styles.arrow, { bottom: 6 }]}>▼</Text>
      <Text style={[styles.arrow, { left: 6 }]}>◀</Text>
      <Text style={[styles.arrow, { right: 6 }]}>▶</Text>

      <Animated.View
        style={[
          styles.joystickThumb,
          {
            transform: [{ translateX: pos.x }, { translateY: pos.y }],
          },
        ]}
      />
    </View>
  );
}

function RoundBtn({ label, icon, color, onPress }) {
  return (
    <TouchableOpacity
      style={[styles.roundBtn, { backgroundColor: color }]}
      onPress={onPress}
      activeOpacity={0.8}
    >
      <Text style={{ fontSize: 22 }}>{icon}</Text>
      <Text style={{ color: WHITE, fontSize: 10 }}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function CameraNavScreen() {
  const [motorOn, setMotorOn] = useState(false);
  const [direction, setDirection] = useState("Arret");

  const lastSendRef = useRef(0);
  const currentDirectionRef = useRef("");

  const { connected: mqttConnected, publish } = useMQTT(BROKER_WS, TOPIC);

  useFocusEffect(
    useCallback(() => {
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);

      return () => {
        ScreenOrientation.lockAsync(
          ScreenOrientation.OrientationLock.PORTRAIT_UP
        );
      };
    }, [])
  );

  const sendCommand = useCallback(
    (cmd, x = 0, y = 0, force = false) => {
      const now = Date.now();

      if (!force && now - lastSendRef.current < 250) {
        return;
      }

      lastSendRef.current = now;
      publish(cmd, x, y);
    },
    [publish]
  );

  const handleMove = useCallback(
    ({ x, y }) => {
      if (Math.abs(x) < 0.15 && Math.abs(y) < 0.15) {
        setDirection("Arret");
        return;
      }

      let cmd;

      if (Math.abs(y) > Math.abs(x)) {
        cmd = y < 0 ? "FORWARD" : "BACKWARD";
        setDirection(y < 0 ? "Avant" : "Arriere");
      } else {
        cmd = x < 0 ? "LEFT" : "RIGHT";
        setDirection(x < 0 ? "Gauche" : "Droite");
      }

      if (cmd === currentDirectionRef.current) return;

      currentDirectionRef.current = cmd;
      sendCommand(cmd, x, y, true);
    },
    [sendCommand]
  );

  const handleRelease = useCallback(() => {
    setDirection("Arret");
    currentDirectionRef.current = "";
    
  }, []);

  const toggleMotor = () => {
    setMotorOn((v) => {
      const next = !v;
      sendCommand(next ? "START" : "STOP", 0, 0, true);
      return next;
    });
  };

  const emergencyStop = () => {
    setMotorOn(false);
    setDirection("Arret");
    currentDirectionRef.current = "";
    sendCommand("EMERGENCY_STOP", 0, 0, true);
    Alert.alert("STOP", "Robot arrêté !");
  };

  return (
    <SafeAreaView style={styles.safe}>
      <WebView
        source={{ uri: "http://192.168.0.254:8000" }}
        style={styles.fullScreenCam}
        pointerEvents="none"
      />

      <View style={styles.topOverlay} pointerEvents="box-none">
        <Text style={styles.headerText}>Camera</Text>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: motorOn ? TEAL : RED },
            ]}
          />

          <Text style={{ color: WHITE }}>{motorOn ? "Actif" : "Off"}</Text>

          <Text style={{ color: mqttConnected ? TEAL : RED, marginLeft: 10 }}>
            MQTT {mqttConnected ? "OK" : "OFF"}
          </Text>
        </View>
      </View>

      <View style={styles.directionBox} pointerEvents="none">
        <Text style={{ color: WHITE }}>{direction}</Text>
      </View>

      <View style={styles.leftButtons}>
        <RoundBtn
          icon={motorOn ? "⏹" : "▶"}
          label={motorOn ? "Stop" : "Start"}
          color={motorOn ? "rgba(255,0,0,0.4)" : "rgba(0,72,255,0.4)"}
          onPress={toggleMotor}
        />

        <RoundBtn
          icon="⛔"
          label="Emergency"
          color="rgba(255,0,0,0.6)"
          onPress={emergencyStop}
        />
      </View>

      <View style={styles.joystickPosition}>
        <Joystick onMove={handleMove} onRelease={handleRelease} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: "black",
  },

  fullScreenCam: {
    position: "absolute",
    width: "100%",
    height: "100%",
    zIndex: 0,
  },

  topOverlay: {
    position: "absolute",
    top: 40,
    left: 20,
    right: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    zIndex: 20,
    elevation: 20,
  },

  headerText: {
    color: BLUE_DARK,
    fontSize: 16,
    fontWeight: "bold",
  },

  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },

  joystickPosition: {
    position: "absolute",
    bottom: 30,
    right: 20,
    zIndex: 50,
    elevation: 50,
  },

  leftButtons: {
    position: "absolute",
    bottom: 30,
    left: 20,
    justifyContent: "space-between",
    gap: 15,
    zIndex: 50,
    elevation: 50,
  },

  directionBox: {
    position: "absolute",
    top: 80,
    alignSelf: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
    padding: 8,
    borderRadius: 10,
    zIndex: 40,
    elevation: 40,
  },

  joystickZone: {
    width: JOYSTICK_R * 2 + 20,
    height: JOYSTICK_R * 2 + 20,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    zIndex: 60,
    elevation: 60,
  },

  joystickOuter: {
    position: "absolute",
    width: JOYSTICK_R * 2 + 20,
    height: JOYSTICK_R * 2 + 20,
    borderRadius: JOYSTICK_R + 10,
    backgroundColor: "rgba(14,20,213,0.05)",
    borderWidth: 2,
    borderColor: WHITE_10,
  },

  joystickInner: {
    position: "absolute",
    width: JOYSTICK_R,
    height: JOYSTICK_R,
    borderRadius: JOYSTICK_R / 2,
    backgroundColor: "rgba(13,10,212,0.06)",
    borderWidth: 1,
    borderColor: WHITE_10,
  },

  arrow: {
    position: "absolute",
    color: "rgba(144,183,237,0.3)",
    fontSize: 12,
    alignSelf: "center",
  },

  joystickThumb: {
    width: THUMB_R * 2,
    height: THUMB_R * 2,
    borderRadius: THUMB_R,
    backgroundColor: BLUE_ACCENT,
    borderWidth: 3,
    borderColor: WHITE,
    elevation: 70,
    zIndex: 70,
  },

  roundBtn: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
  },
});