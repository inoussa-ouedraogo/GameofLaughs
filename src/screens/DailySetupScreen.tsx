import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import { Audio } from "expo-av";
import { useIsFocused } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";

import { Background } from "../components/Background";
import { DarkButton } from "../components/DarkButton";
import { DAILY_MOODS } from "../data/daily_moods";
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
import { getDailyDifficultyProfile } from "../services/dailyDifficultyService";
import { scoreDaily } from "../services/scoringService";
import {
  pickRandomDailyAudioKey,
  playTemplateAudioByKey,
} from "../services/templateAudio";
import {
  addCalibrationSample,
  loadCalibrationProfile,
  loadHistory,
  ScoreEntry,
  saveHistoryEntryWithChallenge,
} from "../storage/localStore";
import {
  colors,
  glassCard,
  radii,
  shadows,
  spacing,
  typography,
} from "../theme";
import { PulsingButton } from "../components/PulsingButton";
import { CalibrationProfile, DailyDifficultyProfile } from "../types";
import { clamp } from "../utils/math";

type Props = NativeStackScreenProps<RootStackParamList, "DailySetup">;

export const DailySetupScreen = ({ navigation }: Props) => {
  const isFocused = useIsFocused();
  const [moodId, setMoodId] = useState(DAILY_MOODS[0]?.id ?? "happy");
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<
    "idle" | "countdown" | "recording" | "scoring"
  >("idle");
  const [countdown, setCountdown] = useState(3);
  const [liveDb, setLiveDb] = useState(-60);
  const countdownTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);
  const [selectedAudioKey, setSelectedAudioKey] = useState<string | null>(null);
  const [calibrationProfile, setCalibrationProfile] =
    useState<CalibrationProfile | null>(null);
  const [difficultyProfile, setDifficultyProfile] =
    useState<DailyDifficultyProfile>(() => getDailyDifficultyProfile([]));

  const moodIcons: Record<string, number> = {
    happy: require("../../assets/icons/mood_happy.png"),
    calm: require("../../assets/icons/mood_calm.png"),
    chaos: require("../../assets/icons/mood_chaos.png"),
    sad: require("../../assets/icons/mood_sad.png"),
    exhausted: require("../../assets/icons/mood_exhausted.png"),
  };

  const selectedMood = useMemo(
    () => DAILY_MOODS.find((mood) => mood.id === moodId),
    [moodId]
  );

  const stopSound = async () => {
    if (!soundRef.current) {
      return;
    }
    const current = soundRef.current;
    soundRef.current = null;
    try {
      await current.unloadAsync();
    } catch {
      // Ignore unload errors when navigation changes quickly.
    }
  };

  useEffect(() => {
    return () => {
      if (countdownTimer.current) {
        clearInterval(countdownTimer.current);
      }
      void stopSound();
    };
  }, []);

  useEffect(() => {
    const load = async () => {
      const [profile, history] = await Promise.all([
        loadCalibrationProfile(),
        loadHistory(),
      ]);
      setCalibrationProfile(profile);
      setDifficultyProfile(getDailyDifficultyProfile(history));
    };
    void load();
  }, []);

  useEffect(() => {
    if (!isFocused) {
      void stopSound();
      return;
    }
    if (!moodId) {
      return;
    }
    let active = true;
    const run = async () => {
      try {
        const audioKey = pickRandomDailyAudioKey(moodId);
        setSelectedAudioKey(audioKey);
        const sound = await playTemplateAudioByKey(
          audioKey,
          soundRef.current,
          {
            loop: true,
          }
        );
        if (!active) {
          await sound.unloadAsync();
          return;
        }
        soundRef.current = sound;
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Audio error.");
        }
      }
    };
    run();
    return () => {
      active = false;
    };
  }, [moodId, isFocused]);

  const startCountdown = () => {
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
      const result = scoreDaily(
        normalized,
        new Date(),
        raw,
        calibrationProfile,
        difficultyProfile
      );

      await deleteRecording(recording.uri);
      const nextCalibration = await addCalibrationSample(normalized);
      setCalibrationProfile(nextCalibration);
      const entry: ScoreEntry = {
        id: `${Date.now()}`,
        mode: "Daily",
        templateName: selectedMood?.label,
        score: result.score,
        breakdown: result.breakdown,
        createdAt: new Date().toISOString(),
      };
      const challengeState = await saveHistoryEntryWithChallenge(entry);
      setDifficultyProfile(getDailyDifficultyProfile(challengeState.history));
      navigation.replace("Results", {
        result,
        mode: "Daily",
        templateName: selectedMood?.label,
        templateAudioKey: selectedAudioKey ?? undefined,
        weeklyChallenge: challengeState.weeklyChallenge,
        unlockedBadge: challengeState.unlockedBadge,
      });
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

  const liveLevel = clamp((liveDb + 60) / 55, 0, 1);

  return (
    <Background>
      <SafeAreaView style={styles.safe}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.kicker}>Daily Mode</Text>
            <Text style={styles.title}>Today's Mood</Text>
            <Text style={styles.subtitle}>
              Pick your mood. The laugh changes randomly.
            </Text>
          </View>

          {/* Difficulty info */}
          <View style={styles.difficultyCard}>
            <View style={styles.difficultyRow}>
              <View style={styles.difficultyItem}>
                <Text style={styles.difficultyValue}>
                  {difficultyProfile.level}
                </Text>
                <Text style={styles.difficultyLabel}>Level</Text>
              </View>
              <View style={styles.difficultyDivider} />
              <View style={styles.difficultyItem}>
                <Text style={styles.difficultyValue}>
                  {difficultyProfile.dailyStreak}
                </Text>
                <Text style={styles.difficultyLabel}>Streak</Text>
              </View>
              <View style={styles.difficultyDivider} />
              <View style={styles.difficultyItem}>
                <Text style={styles.difficultyValue}>
                  {difficultyProfile.recentAverage}
                </Text>
                <Text style={styles.difficultyLabel}>Avg</Text>
              </View>
            </View>
            <Text style={styles.difficultyHint}>
              {difficultyProfile.nextLevelHint}
            </Text>
          </View>

          {/* Mood card */}
          <View style={styles.card}>
            <View style={styles.characterRing}>
              <View style={styles.characterWrap}>
                <Image
                  source={
                    moodIcons[moodId] ??
                    require("../../assets/icons/daily.png")
                  }
                  style={styles.character}
                  resizeMode="contain"
                />
              </View>
            </View>

            {/* Mood chips */}
            <View style={styles.moodList}>
              {DAILY_MOODS.map((mood) => (
                <Pressable
                  key={mood.id}
                  style={[
                    styles.chip,
                    moodId === mood.id && styles.chipActive,
                  ]}
                  onPress={() => setMoodId(mood.id)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      moodId === mood.id && styles.chipTextActive,
                    ]}
                  >
                    {mood.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            {selectedMood && (
              <Text style={styles.moodHint}>{selectedMood.description}</Text>
            )}
          </View>

          {/* Recording section */}
          <View style={styles.recordSection}>
            <Text style={styles.countdown}>
              {phase === "countdown" && countdown > 0
                ? `${countdown}...`
                : phase === "recording"
                ? "😂 LAUGH IT OUT!"
                : "Ready? 🎤"}
            </Text>

            {/* Level meter */}
            <View style={styles.meterTrack}>
              <LinearGradient
                colors={[...colors.gradientGold]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.meterFill, { width: `${liveLevel * 100}%` }]}
              />
            </View>

            {/* Hold button */}
            <PulsingButton
              label={phase === "recording" ? "● RECORDING" : "🎤 HOLD TO LAUGH"}
              onPressIn={handleHoldStart}
              onPressOut={handleHoldEnd}
              isRecording={phase === "recording"}
            />
          </View>

          {error && <Text style={styles.error}>{error}</Text>}

          {/* Quick mode switch */}
          <View style={styles.quickModes}>
            <Text style={styles.quickLabel}>Switch mode</Text>
            <View style={styles.quickRow}>
              <DarkButton
                label="IMITATE"
                onPress={() => navigation.navigate("ImitateSetup")}
                style={styles.quickBtn}
              />
              <DarkButton
                label="TOGETHER"
                onPress={() => navigation.navigate("TogetherSetup")}
                style={styles.quickBtn}
              />
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Background>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  scroll: {
    flex: 1,
  },
  container: {
    paddingHorizontal: spacing.xxl,
    paddingBottom: spacing.huge,
    gap: spacing.xl,
  },
  header: {
    gap: spacing.sm,
    paddingTop: spacing.lg,
  },
  kicker: {
    ...typography.caption,
    color: colors.gold,
  },
  title: {
    ...typography.title,
  },
  subtitle: {
    ...typography.subtitle,
  },

  // Difficulty card
  difficultyCard: {
    ...glassCard,
    padding: spacing.lg,
    gap: spacing.md,
  },
  difficultyRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  difficultyItem: {
    flex: 1,
    alignItems: "center",
    gap: 2,
  },
  difficultyValue: {
    color: colors.gold,
    fontWeight: "800",
    fontSize: 22,
    letterSpacing: -0.5,
  },
  difficultyLabel: {
    ...typography.caption,
    color: colors.muted,
    fontSize: 10,
  },
  difficultyDivider: {
    width: 1,
    height: 28,
    backgroundColor: colors.glassBorder,
  },
  difficultyHint: {
    color: colors.muted,
    fontSize: 12,
    textAlign: "center",
    lineHeight: 18,
  },

  // Mood card
  card: {
    ...glassCard,
    padding: spacing.xl,
    gap: spacing.lg,
    alignItems: "center",
  },
  characterRing: {
    width: 156,
    height: 156,
    borderRadius: 78,
    borderWidth: 1,
    borderColor: "rgba(245, 200, 66, 0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  characterWrap: {
    width: 136,
    height: 136,
    borderRadius: 68,
    backgroundColor: colors.goldMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  character: {
    width: 96,
    height: 96,
  },
  moodList: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: spacing.sm,
  },
  chip: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.surface,
  },
  chipActive: {
    borderColor: colors.gold,
    backgroundColor: colors.goldMuted,
  },
  chipText: {
    color: colors.textSecondary,
    fontWeight: "600",
    fontSize: 13,
  },
  chipTextActive: {
    color: colors.gold,
  },
  moodHint: {
    color: colors.muted,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 20,
  },

  // Recording
  recordSection: {
    alignItems: "center",
    gap: spacing.lg,
  },
  countdown: {
    fontSize: 32,
    fontWeight: "800",
    color: colors.gold,
    letterSpacing: 1,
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
  holdButton: {
    paddingVertical: spacing.lg + 4,
    paddingHorizontal: spacing.huge,
    borderRadius: radii.pill,
    backgroundColor: colors.gold,
    ...shadows.gold,
  },
  holdButtonRecording: {
    backgroundColor: colors.danger,
    shadowColor: colors.danger,
  },
  holdButtonPressed: {
    transform: [{ scale: 0.95 }],
    opacity: 0.9,
  },
  holdText: {
    color: "#1a1407",
    fontWeight: "800",
    fontSize: 15,
    letterSpacing: 1.4,
  },
  holdTextRecording: {
    color: "#fff",
  },
  error: {
    color: colors.danger,
    textAlign: "center",
    fontSize: 13,
  },
  quickModes: {
    gap: spacing.sm,
  },
  quickLabel: {
    ...typography.caption,
    marginBottom: spacing.xs,
  },
  quickRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  quickBtn: {
    flex: 1,
  },
});
