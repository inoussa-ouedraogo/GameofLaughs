import React, { useEffect, useRef, useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { LinearGradient } from "expo-linear-gradient";

import { Background } from "../components/Background";
import { Confetti } from "../components/Confetti";
import { DarkButton } from "../components/DarkButton";
import { GoldButton } from "../components/GoldButton";
import { PulsingButton } from "../components/PulsingButton";
import { RootStackParamList } from "../navigation/types";
import {
  deleteRecording,
  startRecording,
  stopRecording,
} from "../services/audioService";
import { CALIBRATION_REQUIRED_SAMPLES } from "../services/calibrationService";
import {
  extractFeatures,
  normalizeFeatures,
} from "../services/featureExtractor";
import {
  addCalibrationSample,
  clearCalibrationProfile,
  loadCalibrationProfile,
} from "../storage/localStore";
import { colors, glassCard, radii, shadows, spacing, typography } from "../theme";
import { clamp } from "../utils/math";

type Props = NativeStackScreenProps<RootStackParamList, "Calibration">;

const ENCOURAGEMENT = [
  "Nice one! 🔥",
  "That's the spirit! 😂",
  "Your laugh is unique! ✨",
  "Getting to know you! 🎯",
  "Almost there! 💪",
  "One more! You got this! 🚀",
];

const LEVEL_NAMES = ["Rookie", "Apprentice", "Ready!"];

export const CalibrationScreen = ({ navigation }: Props) => {
  const [phase, setPhase] = useState<"idle" | "countdown" | "recording" | "saving">(
    "idle"
  );
  const [countdown, setCountdown] = useState(3);
  const [liveDb, setLiveDb] = useState(-60);
  const [sampleCount, setSampleCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [lastMessage, setLastMessage] = useState<string | null>(null);
  const countdownTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  const progressAnim = useRef(new Animated.Value(0)).current;
  const messageAnim = useRef(new Animated.Value(0)).current;

  const loadProfile = async () => {
    const profile = await loadCalibrationProfile();
    const count = profile?.sampleCount ?? 0;
    setSampleCount(count);
    Animated.timing(progressAnim, {
      toValue: Math.min(count, CALIBRATION_REQUIRED_SAMPLES) / CALIBRATION_REQUIRED_SAMPLES,
      duration: 500,
      useNativeDriver: false,
    }).start();
  };

  useEffect(() => {
    void loadProfile();
    return () => {
      if (countdownTimer.current) {
        clearInterval(countdownTimer.current);
      }
    };
  }, []);

  const ready = sampleCount >= CALIBRATION_REQUIRED_SAMPLES;
  const remaining = Math.max(CALIBRATION_REQUIRED_SAMPLES - sampleCount, 0);
  const levelIndex = Math.min(
    Math.floor((sampleCount / CALIBRATION_REQUIRED_SAMPLES) * LEVEL_NAMES.length),
    LEVEL_NAMES.length - 1
  );

  const startCountdown = () => {
    if (ready || phase !== "idle") {
      return;
    }
    setError(null);
    setLastMessage(null);
    setCountdown(3);
    setPhase("countdown");
    let current = 3;
    countdownTimer.current = setInterval(async () => {
      current -= 1;
      if (current <= 0) {
        if (countdownTimer.current) {
          clearInterval(countdownTimer.current);
        }
        setCountdown(0);
        setPhase("recording");
        try {
          await startRecording((db) => setLiveDb(db));
        } catch (err) {
          setPhase("idle");
          setError(err instanceof Error ? err.message : "Recording error.");
        }
        return;
      }
      setCountdown(current);
    }, 1000);
  };

  const cancelCountdown = () => {
    if (countdownTimer.current) {
      clearInterval(countdownTimer.current);
      countdownTimer.current = null;
    }
    setPhase("idle");
    setCountdown(3);
  };

  const stopAndSave = async () => {
    setPhase("saving");
    try {
      const recording = await stopRecording();
      const raw = extractFeatures(recording.samples, recording.durationMs);
      const normalized = normalizeFeatures(raw);
      await deleteRecording(recording.uri);
      const next = await addCalibrationSample(normalized);
      setSampleCount(next.sampleCount);

      // Animate progress
      Animated.timing(progressAnim, {
        toValue: Math.min(next.sampleCount, CALIBRATION_REQUIRED_SAMPLES) / CALIBRATION_REQUIRED_SAMPLES,
        duration: 500,
        useNativeDriver: false,
      }).start();

      // Show encouragement
      const msg = ENCOURAGEMENT[Math.min(next.sampleCount - 1, ENCOURAGEMENT.length - 1)];
      setLastMessage(msg);
      messageAnim.setValue(0);
      Animated.spring(messageAnim, {
        toValue: 1,
        friction: 5,
        tension: 100,
        useNativeDriver: true,
      }).start();

      setPhase("idle");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Calibration error.");
      setPhase("idle");
    }
  };

  const handleHoldStart = () => {
    if (phase === "idle") {
      startCountdown();
    }
  };

  const handleHoldEnd = async () => {
    if (phase === "countdown") {
      cancelCountdown();
      return;
    }
    if (phase === "recording") {
      await stopAndSave();
    }
  };

  const resetCalibration = async () => {
    await clearCalibrationProfile();
    await loadProfile();
    setError(null);
    setLastMessage(null);
    setPhase("idle");
  };

  const liveLevel = clamp((liveDb + 60) / 55, 0, 1);

  return (
    <Background>
      {ready && <Confetti />}
      <SafeAreaView style={styles.safe}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Text style={styles.kicker}>🎯 CALIBRATION</Text>
            <Text style={styles.title}>
              {ready ? "You're All Set! 🎉" : "Train Your Laugh"}
            </Text>
            <Text style={styles.subtitle}>
              {ready
                ? "Scoring now adapts to YOUR unique laugh!"
                : "Record short natural laughs so we learn your style."}
            </Text>
          </View>

          {/* Progress card */}
          <View style={styles.card}>
            <View style={styles.levelRow}>
              <Text style={styles.levelEmoji}>
                {ready ? "🏆" : sampleCount === 0 ? "🌱" : "📈"}
              </Text>
              <Text style={styles.levelName}>
                {ready ? "Calibrated!" : LEVEL_NAMES[levelIndex]}
              </Text>
            </View>

            <Text style={styles.progressValue}>
              {`${Math.min(sampleCount, CALIBRATION_REQUIRED_SAMPLES)}/${CALIBRATION_REQUIRED_SAMPLES}`}
            </Text>

            {/* Animated progress bar */}
            <View style={styles.progressTrack}>
              <Animated.View
                style={[
                  styles.progressFillWrap,
                  {
                    width: progressAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: ["0%", "100%"],
                    }),
                  },
                ]}
              >
                <LinearGradient
                  colors={[...colors.gradientGold]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.progressFill}
                />
              </Animated.View>
            </View>

            <Text style={styles.progressHint}>
              {ready
                ? "✅ Your personal baseline is ready!"
                : `${remaining} laugh${remaining === 1 ? "" : "s"} to go!`}
            </Text>
          </View>

          {/* Encouragement message */}
          {lastMessage && (
            <Animated.View
              style={[
                styles.messageCard,
                {
                  opacity: messageAnim,
                  transform: [{ scale: messageAnim }],
                },
              ]}
            >
              <Text style={styles.messageText}>{lastMessage}</Text>
            </Animated.View>
          )}

          {/* Recording section */}
          {!ready && (
            <View style={styles.recordSection}>
              <Text style={styles.countdown}>
                {phase === "countdown" && countdown > 0
                  ? `${countdown}...`
                  : phase === "recording"
                  ? "😂 LAUGH!"
                  : phase === "saving"
                  ? "✨ Saving..."
                  : "Ready? 🎤"}
              </Text>
              <View style={styles.liveTrack}>
                <LinearGradient
                  colors={[...colors.gradientGold]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.liveFill, { width: `${liveLevel * 100}%` }]}
                />
              </View>
              <PulsingButton
                label={phase === "recording" ? "● RECORDING" : "🎤 HOLD TO CALIBRATE"}
                onPressIn={handleHoldStart}
                onPressOut={handleHoldEnd}
                isRecording={phase === "recording"}
              />
            </View>
          )}

          {/* Actions */}
          {ready ? (
            <View style={styles.readyActions}>
              <GoldButton
                label="🎮  LET'S PLAY!"
                onPress={() => navigation.navigate("ModeSelect")}
              />
              <DarkButton label="🔄 RECALIBRATE" onPress={resetCalibration} />
            </View>
          ) : (
            <DarkButton
              label="SKIP FOR NOW →"
              onPress={() => navigation.navigate("ModeSelect")}
            />
          )}

          {error && <Text style={styles.error}>{error}</Text>}
        </View>
      </SafeAreaView>
    </Background>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  container: {
    flex: 1,
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.lg,
    paddingBottom: spacing.huge,
    gap: spacing.xl,
  },
  header: {
    gap: spacing.sm,
  },
  kicker: {
    ...typography.caption,
    color: colors.gold,
    fontSize: 12,
    letterSpacing: 2,
  },
  title: {
    ...typography.title,
  },
  subtitle: {
    ...typography.subtitle,
  },

  // Progress card
  card: {
    ...glassCard,
    padding: spacing.xl,
    gap: spacing.md,
    alignItems: "center",
  },
  levelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  levelEmoji: {
    fontSize: 24,
  },
  levelName: {
    color: colors.gold,
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  progressValue: {
    color: colors.text,
    fontSize: 42,
    fontWeight: "800",
    letterSpacing: -1,
  },
  progressTrack: {
    width: "100%",
    height: 12,
    borderRadius: radii.round,
    backgroundColor: colors.surface,
    overflow: "hidden",
  },
  progressFillWrap: {
    height: "100%",
  },
  progressFill: {
    flex: 1,
    borderRadius: radii.round,
  },
  progressHint: {
    color: colors.textSecondary,
    fontSize: 13,
    textAlign: "center",
  },

  // Message
  messageCard: {
    ...glassCard,
    padding: spacing.lg,
    alignItems: "center",
    borderColor: colors.goldGlow,
  },
  messageText: {
    color: colors.gold,
    fontSize: 16,
    fontWeight: "700",
    textAlign: "center",
  },

  // Recording
  recordSection: {
    gap: spacing.lg,
    alignItems: "center",
  },
  countdown: {
    fontSize: 28,
    fontWeight: "800",
    color: colors.gold,
    textAlign: "center",
  },
  liveTrack: {
    height: 8,
    width: "100%",
    borderRadius: radii.round,
    backgroundColor: colors.surface,
    overflow: "hidden",
  },
  liveFill: {
    height: "100%",
    borderRadius: radii.round,
  },
  readyActions: {
    gap: spacing.md,
    marginTop: "auto",
  },
  error: {
    color: colors.danger,
    textAlign: "center",
    fontSize: 13,
  },
});
