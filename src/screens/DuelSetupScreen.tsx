import React, { useEffect, useRef, useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";

import { Background } from "../components/Background";
import { DarkButton } from "../components/DarkButton";
import { GoldButton } from "../components/GoldButton";
import { PulsingButton } from "../components/PulsingButton";
import { RootStackParamList } from "../navigation/types";
import {
  deleteRecording,
  startRecording,
  stopRecording,
} from "../services/audioService";
import {
  extractFeatures,
  normalizeFeatures,
} from "../services/featureExtractor";
import { scoreTogether } from "../services/scoringService";
import { loadCalibrationProfile } from "../storage/localStore";
import { colors, glassCard, radii, shadows, spacing, typography } from "../theme";
import { CalibrationProfile } from "../types";
import { clamp } from "../utils/math";

type Props = NativeStackScreenProps<RootStackParamList, "DuelSetup">;

type DuelPhase = "idle" | "countdown" | "recording" | "scoring" | "swap";

const PLAYER_EMOJIS = ["🥊", "🥋"];
const SWAP_MESSAGES = [
  "Pass the phone! 📱",
  "Your turn is over! Hand it over! 🤝",
  "Player 2, get ready to LAUGH! 😂",
];

export const DuelSetupScreen = ({ navigation }: Props) => {
  const [phase, setPhase] = useState<DuelPhase>("idle");
  const [currentPlayer, setCurrentPlayer] = useState<1 | 2>(1);
  const [playerOneScore, setPlayerOneScore] = useState<number | null>(null);
  const [countdown, setCountdown] = useState(3);
  const [liveDb, setLiveDb] = useState(-60);
  const [error, setError] = useState<string | null>(null);
  const [calibrationProfile, setCalibrationProfile] =
    useState<CalibrationProfile | null>(null);
  const countdownTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  // Animations
  const vsScale = useRef(new Animated.Value(0)).current;
  const swapFade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const load = async () => {
      const profile = await loadCalibrationProfile();
      setCalibrationProfile(profile);
    };
    void load();

    Animated.spring(vsScale, {
      toValue: 1,
      friction: 4,
      tension: 80,
      useNativeDriver: true,
    }).start();
  }, []);

  useEffect(() => {
    return () => {
      if (countdownTimer.current) {
        clearInterval(countdownTimer.current);
      }
    };
  }, []);

  useEffect(() => {
    if (phase === "swap") {
      swapFade.setValue(0);
      Animated.timing(swapFade, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start();
    }
  }, [phase]);

  const startCountdown = () => {
    if (phase !== "idle") {
      return;
    }
    setError(null);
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

  const stopAndScore = async () => {
    setPhase("scoring");
    try {
      const recording = await stopRecording();
      const raw = extractFeatures(recording.samples, recording.durationMs);
      const normalized = normalizeFeatures(raw);
      const result = scoreTogether(raw, normalized, calibrationProfile);
      await deleteRecording(recording.uri);

      if (currentPlayer === 1) {
        setPlayerOneScore(result.score);
        setCurrentPlayer(2);
        setPhase("swap");
      } else {
        navigation.replace("DuelResult", {
          playerOneScore: playerOneScore ?? 0,
          playerTwoScore: result.score,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Scoring error.");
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
      await stopAndScore();
    }
  };

  const handleSwapReady = () => {
    setPhase("idle");
    setError(null);
    setCountdown(3);
  };

  const liveLevel = clamp((liveDb + 60) / 55, 0, 1);
  const playerEmoji = PLAYER_EMOJIS[currentPlayer - 1];

  return (
    <Background warm>
      <SafeAreaView style={styles.safe}>
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.kicker}>⚔️ DUEL MODE</Text>
            <Text style={styles.title}>1v1 Showdown!</Text>
          </View>

          {/* VS Card */}
          <Animated.View
            style={[styles.vsCard, { transform: [{ scale: vsScale }] }]}
          >
            {phase === "swap" ? (
              <Animated.View
                style={[styles.swapContent, { opacity: swapFade }]}
              >
                <Text style={styles.swapEmoji}>📱</Text>
                <Text style={styles.swapTitle}>Pass the Phone!</Text>
                <Text style={styles.swapSubtitle}>
                  {SWAP_MESSAGES[Math.floor(Math.random() * SWAP_MESSAGES.length)]}
                </Text>
                {playerOneScore !== null && (
                  <View style={styles.p1ScoreWrap}>
                    <Text style={styles.p1ScoreLabel}>Player 1 scored</Text>
                    <Text style={styles.p1Score}>{playerOneScore}</Text>
                  </View>
                )}
              </Animated.View>
            ) : (
              <>
                <Text style={styles.playerEmoji}>{playerEmoji}</Text>
                <Text style={styles.playerLabel}>
                  PLAYER {currentPlayer}
                </Text>
                <Text style={styles.playerHint}>
                  {currentPlayer === 1
                    ? "You go first! Give it your best laugh!"
                    : "Beat Player 1's score! 💪"}
                </Text>
                {playerOneScore !== null && (
                  <Text style={styles.targetScore}>
                    Target to beat: {playerOneScore} 🎯
                  </Text>
                )}
              </>
            )}
          </Animated.View>

          {/* Recording section */}
          {phase !== "swap" && (
            <View style={styles.recordSection}>
              <Text style={styles.countdown}>
                {phase === "countdown" && countdown > 0
                  ? `${countdown}...`
                  : phase === "recording"
                  ? "😂 LAUGH!"
                  : phase === "scoring"
                  ? "⏳ Scoring..."
                  : "Ready? 🎤"}
              </Text>
              <View style={styles.meterTrack}>
                <LinearGradient
                  colors={[...colors.gradientGold]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.meterFill, { width: `${liveLevel * 100}%` }]}
                />
              </View>
            </View>
          )}

          {/* Actions */}
          {phase !== "swap" ? (
            <PulsingButton
              label={
                phase === "recording"
                  ? "● RECORDING"
                  : `🎤 PLAYER ${currentPlayer} — HOLD TO LAUGH`
              }
              onPressIn={handleHoldStart}
              onPressOut={handleHoldEnd}
              isRecording={phase === "recording"}
            />
          ) : (
            <GoldButton
              label={`🥋 PLAYER 2 — I'M READY!`}
              onPress={handleSwapReady}
            />
          )}

          {error && <Text style={styles.error}>{error}</Text>}

          <DarkButton
            label="← BACK TO MODES"
            onPress={() => navigation.navigate("ModeSelect")}
          />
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
    paddingBottom: spacing.xxxl,
    gap: spacing.xl,
    justifyContent: "space-between",
  },
  header: {
    gap: spacing.xs,
    alignItems: "center",
    paddingTop: spacing.lg,
  },
  kicker: {
    ...typography.caption,
    color: colors.gold,
    fontSize: 12,
    letterSpacing: 2,
  },
  title: {
    ...typography.title,
    textAlign: "center",
    fontSize: 28,
  },

  // VS Card
  vsCard: {
    ...glassCard,
    padding: spacing.xxl,
    alignItems: "center",
    gap: spacing.md,
  },
  playerEmoji: {
    fontSize: 48,
  },
  playerLabel: {
    color: colors.gold,
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: 2,
  },
  playerHint: {
    color: colors.textSecondary,
    fontSize: 14,
    textAlign: "center",
  },
  targetScore: {
    color: colors.gold,
    fontSize: 16,
    fontWeight: "700",
    marginTop: spacing.sm,
  },

  // Swap
  swapContent: {
    alignItems: "center",
    gap: spacing.md,
  },
  swapEmoji: {
    fontSize: 56,
  },
  swapTitle: {
    ...typography.title,
    textAlign: "center",
  },
  swapSubtitle: {
    color: colors.textSecondary,
    fontSize: 14,
    textAlign: "center",
  },
  p1ScoreWrap: {
    alignItems: "center",
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  p1ScoreLabel: {
    ...typography.caption,
    color: colors.muted,
  },
  p1Score: {
    color: colors.gold,
    fontSize: 36,
    fontWeight: "800",
  },

  // Recording
  recordSection: {
    alignItems: "center",
    gap: spacing.lg,
  },
  countdown: {
    fontSize: 34,
    fontWeight: "800",
    color: colors.gold,
    letterSpacing: 1.4,
  },
  meterTrack: {
    height: 8,
    width: "100%",
    borderRadius: radii.round,
    backgroundColor: colors.surface,
    overflow: "hidden",
  },
  meterFill: {
    height: "100%",
    borderRadius: radii.round,
  },
  error: {
    color: colors.danger,
    textAlign: "center",
    fontSize: 13,
  },
});
