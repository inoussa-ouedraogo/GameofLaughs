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
import templateData from "../data/template_signatures.json";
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
import {
  pickRandomTemplateAudioKey,
  playTemplateAudioByKey,
} from "../services/templateAudio";
import {
  addCalibrationSample,
  loadCalibrationProfile,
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
import { CalibrationProfile } from "../types";
import { clamp } from "../utils/math";

type Props = NativeStackScreenProps<RootStackParamList, "TogetherSetup">;

const templates = templateData.templates;

export const TogetherSetupScreen = ({ navigation }: Props) => {
  const isFocused = useIsFocused();
  const [templateId, setTemplateId] = useState<string>(templates[0]?.id ?? "");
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

  const selectedTemplate = useMemo(
    () => templates.find((item) => item.id === templateId),
    [templateId]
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
      const profile = await loadCalibrationProfile();
      setCalibrationProfile(profile);
    };
    void load();
  }, []);

  useEffect(() => {
    if (!isFocused) {
      void stopSound();
      return;
    }
    if (!templateId) {
      return;
    }
    let active = true;
    const run = async () => {
      try {
        const audioKey = pickRandomTemplateAudioKey(templateId);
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
  }, [templateId, isFocused]);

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
      const result = scoreTogether(raw, normalized, calibrationProfile);

      await deleteRecording(recording.uri);
      const nextCalibration = await addCalibrationSample(normalized);
      setCalibrationProfile(nextCalibration);
      const entry: ScoreEntry = {
        id: `${Date.now()}`,
        mode: "Together",
        score: result.score,
        breakdown: result.breakdown,
        createdAt: new Date().toISOString(),
      };
      const challengeState = await saveHistoryEntryWithChallenge(entry);
      navigation.replace("Results", {
        result,
        mode: "Together",
        templateName: selectedTemplate?.name,
        templateId: selectedTemplate?.id,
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
    <Background warm>
      <SafeAreaView style={styles.safe}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.kicker}>Together Mode</Text>
            <Text style={styles.title}>Laugh Together</Text>
            <Text style={styles.subtitle}>
              Laugh as long as you can. The longer, the better!
            </Text>
          </View>

          {/* Character card */}
          <View style={styles.card}>
            <View style={styles.characterRing}>
              <View style={styles.characterWrap}>
                <Image
                  source={require("../../assets/icons/together.png")}
                  style={styles.character}
                  resizeMode="contain"
                />
              </View>
            </View>

            {/* Template chips */}
            <View style={styles.templateList}>
              {templates.map((template) => (
                <Pressable
                  key={template.id}
                  style={[
                    styles.chip,
                    templateId === template.id && styles.chipActive,
                  ]}
                  onPress={() => setTemplateId(template.id)}
                >
                  <Text
                    style={[
                      styles.chipText,
                      templateId === template.id && styles.chipTextActive,
                    ]}
                  >
                    {template.name}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Recording section */}
          <View style={styles.recordSection}>
            <Text style={styles.countdown}>
              {phase === "countdown" && countdown > 0
                ? `${countdown}...`
                : phase === "recording"
                ? "😂 KEEP GOING!"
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
                label="DAILY"
                onPress={() => navigation.navigate("DailySetup")}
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
    borderColor: "rgba(255, 159, 67, 0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  characterWrap: {
    width: 136,
    height: 136,
    borderRadius: 68,
    backgroundColor: colors.accentMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  character: {
    width: 96,
    height: 96,
  },
  templateList: {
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
