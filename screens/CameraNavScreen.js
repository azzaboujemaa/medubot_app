import React, { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  PanResponder,
  Animated,
  Alert,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { WebView } from "react-native-webview";
import * as ScreenOrientation from "expo-screen-orientation";
import { useNavigation, useFocusEffect } from "@react-navigation/native";

const { width } = Dimensions.get("window");

const BLUE_ACCENT = "#5b9dff";
const BLUE_DARK = "#0d1f7a";
const WHITE = "#ffffff";
const WHITE_10 = "rgba(255,255,255,0.1)";
const TEAL = "#5bf0b0";
const RED = "#ff5a5a";

const JOYSTICK_R = 60;
const THUMB_R = 26;

function Joystick({ onMove, onRelease }) {
  const pos = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const posVal = useRef({ x: 0, y: 0 });

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,

      onPanResponderMove: (_, g) => {
        const dist = Math.sqrt(g.dx * g.dx + g.dy * g.dy);
        const ratio = dist > JOYSTICK_R ? JOYSTICK_R / dist : 1;

        const nx = g.dx * ratio;
        const ny = g.dy * ratio;

        pos.setValue({ x: nx, y: ny });

        posVal.current = {
          x: nx / JOYSTICK_R,
          y: ny / JOYSTICK_R,
        };

        onMove && onMove(posVal.current);
      },

      onPanResponderRelease: () => {
        Animated.spring(pos, {
          toValue: { x: 0, y: 0 },
          useNativeDriver: false,
        }).start();

        posVal.current = { x: 0, y: 0 };
        onRelease && onRelease();
      },
    })
  ).current;

  return (
    <View style={styles.joystickZone}>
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
        {...panResponder.panHandlers}
      />
    </View>
  );
}

function RoundBtn({ label, icon, color, onPress }) {
  return (
    <TouchableOpacity
      style={[styles.roundBtn, { backgroundColor: color }]}
      onPress={onPress}
    >
      <Text style={{ fontSize: 22 }}>{icon}</Text>
      <Text style={{ color: WHITE, fontSize: 10 }}>{label}</Text>
    </TouchableOpacity>
  );
}

export default function CameraNavScreen() {
  const [motorOn, setMotorOn] = useState(false);
  const [direction, setDirection] = useState("Arrêt");

  const navigation = useNavigation();

  useFocusEffect(
    useCallback(() => {
      ScreenOrientation.lockAsync(
        ScreenOrientation.OrientationLock.LANDSCAPE
      );

      return () => {
        ScreenOrientation.lockAsync(
          ScreenOrientation.OrientationLock.PORTRAIT_UP
        );
      };
    }, [])
  );

  const handleMove = ({ x, y }) => {
    if (!motorOn) return;

    if (Math.abs(x) < 0.2 && Math.abs(y) < 0.2) {
      setDirection("Arrêt");
      return;
    }

    if (Math.abs(y) > Math.abs(x)) {
      if (y < 0) {
        setDirection("⬆ Avant");
      } else {
        setDirection("⬇ Arrière");
      }
    } else {
      if (x < 0) {
        setDirection("⬅ Gauche");
      } else {
        setDirection("➡ Droite");
      }
    }
  };

  const handleRelease = () => {
    setDirection("Arrêt");
  };

  const toggleMotor = () => {
    setMotorOn((v) => !v);
  };

  const emergencyStop = () => {
    setMotorOn(false);
    setDirection("Arrêt");
    Alert.alert("STOP", "Robot arrêté !");
  };

  return (
    <SafeAreaView style={styles.safe}>
      <WebView
        source={{ uri: "http://192.168.0.254:8000" }}
        style={styles.fullScreenCam}
      />

      <View style={styles.topOverlay}>
        <Text style={styles.headerText}>Caméra</Text>

        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: motorOn ? TEAL : RED },
            ]}
          />
          <Text style={{ color: WHITE }}>
            {motorOn ? "Actif" : "Off"}
          </Text>
        </View>
      </View>

      <View style={styles.joystickPosition}>
        <Joystick onMove={handleMove} onRelease={handleRelease} />
      </View>

      <View style={styles.leftButtons}>
        <RoundBtn
          icon={motorOn ? "⏹" : "▶"}
          label={motorOn ? "Stop" : "Start"}
          color={
            motorOn
              ? "rgba(255,0,0,0.4)"
              : "rgba(0, 72, 255, 0.4)"
          }
          onPress={toggleMotor}
        />

        <RoundBtn
          icon="⚠"
          label="Emergency"
          color="rgba(255,0,0,0.6)"
          onPress={emergencyStop}
        />
      </View>

      <View style={styles.directionBox}>
        <Text style={{ color: WHITE }}>{direction}</Text>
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
  },

  topOverlay: {
    position: "absolute",
    top: 40,
    left: 20,
    right: 20,
    flexDirection: "row",
    justifyContent: "space-between",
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
  },

  leftButtons: {
    position: "absolute",
    bottom: 30,
    left: 20,
    justifyContent: "space-between",
    gap: 15,
  },

  directionBox: {
    position: "absolute",
    top: 80,
    alignSelf: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
    padding: 8,
    borderRadius: 10,
  },

  joystickZone: {
    width: JOYSTICK_R * 2 + 20,
    height: JOYSTICK_R * 2 + 20,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },

  joystickOuter: {
    position: "absolute",
    width: JOYSTICK_R * 2 + 20,
    height: JOYSTICK_R * 2 + 20,
    borderRadius: JOYSTICK_R + 10,
    backgroundColor: "rgba(14, 20, 213, 0.05)",
    borderWidth: 2,
    borderColor: WHITE_10,
  },

  joystickInner: {
    position: "absolute",
    width: JOYSTICK_R,
    height: JOYSTICK_R,
    borderRadius: JOYSTICK_R / 2,
    backgroundColor: "rgba(13, 10, 212, 0.06)",
    borderWidth: 1,
    borderColor: WHITE_10,
  },

  arrow: {
    position: "absolute",
    color: "rgba(144, 183, 237, 0.3)",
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
    elevation: 6,
  },

  roundBtn: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: "center",
    alignItems: "center",
  },
});