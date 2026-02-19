import React, { useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import { Audio } from "expo-av";
import { useIsFocused } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";

import templateData from "../data/template_signatures.json";
import { Background } from "../components/Background";
import { GoldButton } from "../components/GoldButton";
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
import { applyCalibration } from "../services/calibrationService";
import { getDailyDifficultyProfile } from "../services/dailyDifficultyService";
import {
  TemplateSignature,
  buildLiveImitateCoach,
  scoreDaily,
  scoreImitate,
  scoreTogether,
} from "../services/scoringService";
import {
  pickRandomTemplateAudioKey,
  playTemplateAudioByKey,
} from "../services/templateAudio";
import {
  addCalibrationSample,
  loadCalibrationProfile,
  loadHistory,
  saveHistoryEntryWithChallenge,
} from "../storage/localStore";
import { clamp } from "../utils/math";
import {
  colors,
  glassCard,
  radii,
  shadows,
  spacing,
  typography,
} from "../theme";
import { PulsingButton } from "../components/PulsingButton";
import {
  CalibrationProfile,
  DailyDifficultyProfile,
  NormalizedFeatures,
} from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "Record">;

const templates = templateData.templates as TemplateSignature[];

const buildCoachHint = (
  user: NormalizedFeatures,
  target: NormalizedFeatures
): string => {
  const deltas = [
    {
      label: "Energy",
      value: user.avgEnergy - target.avgEnergy,
      positive: "A bit louder.",
      negative: "A bit softer.",
    },
    {
      label: "Rhythm",
      value: user.laughBurstRate - target.laughBurstRate,
      positive: "Slow down slightly.",
      negative: "Speed up slightly.",
    },
    {
      label: "Pitch",
      value: user.avgPitch - target.avgPitch,
      positive: "Lower pitch a little.",
      negative: "Raise pitch a little.",
    },
  ];
  const top = deltas.sort((a, b) => Math.abs(b.value) - Math.abs(a.value))[0];
  if (Math.abs(top.value) < 0.06) {
    return "Great match. Keep this pattern.";
  }
  return `${top.label}: ${top.value > 0 ? top.positive : top.negative}`;
};

export const RecordScreen = ({ navigation, route }: Props) => {
  const isFocused = useIsFocused();
  const { mode, templateId, templateAudioKey } = route.params;
  const [phase, setPhase] = useState<
    "idle" | "countdown" | "recording" | "scoring"
  >("idle");
  const [countdown, setCountdown] = useState(3);
  const [liveDb, setLiveDb] = useState(-60);
  const [liveCoach, setLiveCoach] = useState({
    energy: 0,
    rhythm: 0,
    pitch: 0,
  });
  const [liveHint, setLiveHint] = useState(
    "Hold to start. Live coaching appears while recording."
  );
  const [error, setError] = useState<string | null>(null);
  const [calibrationProfile, setCalibrationProfile] =
    useState<CalibrationProfile | null>(null);
  const [dailyDifficulty, setDailyDifficulty] =
    useState<DailyDifficultyProfile>(() => getDailyDifficultyProfile([]));
  const countdownTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const soundRef = useRef<Audio.Sound | null>(null);
  const liveSamplesRef = useRef<{ t: number; db: number }[]>([]);
  const lastCoachUpdateRef = useRef(0);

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
  const [selectedAudioKey] = useState<string | null>(() => {
    if (mode !== "Imitate") {
      return null;
    }
    if (templateAudioKey) {
      return templateAudioKey;
    }
    if (!templateId) {
      return null;
    }
    try {
      return pickRandomTemplateAudioKey(templateId);
    } catch {
      return null;
    }
  });

  const selectedTemplate = useMemo(
    () => templates.find((item) => item.id === templateId) ?? templates[0],
    [templateId]
  );

  useEffect(() => {
    return () => {
      if (countdownTimer.current) {
        clearInterval(countdownTimer.current);
      }
      void stopSound();
    };
  }, []);

  useEffect(() => {
    if (!isFocused) {
      void stopSound();
    }
  }, [isFocused]);

  useEffect(() => {
    const load = async () => {
      const [profile, history] = await Promise.all([
        loadCalibrationProfile(),
        loadHistory(),
      ]);
      setCalibrationProfile(profile);
      setDailyDifficulty(getDailyDifficultyProfile(history));
    };
    void load();
  }, []);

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
        liveSamplesRef.current = [];
        lastCoachUpdateRef.current = 0;
        setLiveCoach({ energy: 0, rhythm: 0, pitch: 0 });
        setLiveHint("Match the template in real time.");
        try {
          await startRecording((db, t) => {
            setLiveDb(db);
            if (mode !== "Imitate" || !selectedTemplate) {
              return;
            }
            liveSamplesRef.current.push({ t, db });
            if (t < 400 || t - lastCoachUpdateRef.current < 250) {
              return;
            }
            lastCoachUpdateRef.current = t;
            const rawLive = extractFeatures(liveSamplesRef.current, t);
            const normalizedLive = normalizeFeatures(rawLive);
            const calibratedLive = applyCalibration(
              normalizedLive,
              calibrationProfile
            );
            const calibratedTemplate = applyCalibration(
              selectedTemplate.features,
              calibrationProfile
            );
            setLiveCoach(
              buildLiveImitateCoach(calibratedLive, calibratedTemplate)
            );
            setLiveHint(buildCoachHint(calibratedLive, calibratedTemplate));
          });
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
    setLiveHint("Hold to start. Live coaching appears while recording.");
  };

  const stopAndScore = async () => {
    setPhase("scoring");
    try {
      const recording = await stopRecording();
      const raw = extractFeatures(recording.samples, recording.durationMs);
      const normalized = normalizeFeatures(raw);
      let templateName: string | undefined;
      let result;

      if (mode === "Imitate") {
        if (!selectedTemplate) {
          throw new Error("Template missing.");
        }
        templateName = selectedTemplate.name;
        result = scoreImitate(
          normalized,
          selectedTemplate,
          raw,
          calibrationProfile
        );
      } else if (mode === "Together") {
        result = scoreTogether(raw, normalized, calibrationProfile);
      } else {
        result = scoreDaily(
          normalized,
          new Date(),
          raw,
          calibrationProfile,
          dailyDifficulty
        );
      }

      await deleteRecording(recording.uri);
      const nextCalibration = await addCalibrationSample(normalized);
      setCalibrationProfile(nextCalibration);
      const entry = {
        id: `${Date.now()}`,
        mode,
        templateName,
        score: result.score,
        breakdown: result.breakdown,
        createdAt: new Date().toISOString(),
      };
      const challengeState = await saveHistoryEntryWithChallenge(entry);
      setDailyDifficulty(getDailyDifficultyProfile(challengeState.history));
      navigation.replace("Results", {
        result,
        mode,
        templateName,
        templateId: selectedTemplate?.id,
        templateAudioKey: selectedAudioKey ?? undefined,
        weeklyChallenge: challengeState.weeklyChallenge,
        unlockedBadge: challengeState.unlockedBadge,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Scoring error.");
      setPhase("idle");
      setLiveHint("Hold to try again.");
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

  const handlePlayTemplate = async () => {
    if (!selectedAudioKey) {
      setError("Template audio missing.");
      return;
    }
    try {
      const sound = await playTemplateAudioByKey(
        selectedAudioKey,
        soundRef.current
      );
      soundRef.current = sound;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Audio error.");
    }
  };

  const liveLevel = clamp((liveDb + 60) / 55, 0, 1);

  return (
    <Background>
      <SafeAreaView style={styles.safe}>
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.kicker}>{mode.toUpperCase()} MODE</Text>
            <Text style={styles.subtitle}>
              {mode === "Imitate"
                ? "Mimic the laugh you hear."
                : mode === "Together"
                ? "Laugh as long as you can."
                : "Today's challenge. Laugh anyway."}
            </Text>
          </View>

          {/* Center recording area */}
          <View style={styles.center}>
            <Text style={styles.countdown}>
              {phase === "countdown" && countdown > 0
                ? `${countdown}...`
                : phase === "recording"
                ? "😂 GO GO GO!"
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

            {mode === "Imitate" && (
              <View style={styles.coachCard}>
                <Text style={styles.coachTitle}>LIVE COACH</Text>
                {[
                  { label: "Energy", value: liveCoach.energy },
                  { label: "Rhythm", value: liveCoach.rhythm },
                  { label: "Pitch", value: liveCoach.pitch },
                ].map((item) => (
                  <View key={item.label} style={styles.coachRow}>
                    <Text style={styles.coachLabel}>{item.label}</Text>
                    <View style={styles.coachTrack}>
                      <LinearGradient
                        colors={[...colors.gradientGold]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={[
                          styles.coachFill,
                          { width: `${item.value}%` },
                        ]}
                      />
                    </View>
                    <Text style={styles.coachValue}>{item.value}%</Text>
                  </View>
                ))}
                <Text style={styles.coachHint}>{liveHint}</Text>
              </View>
            )}
          </View>

          {mode === "Imitate" && (
            <GoldButton
              label="🔊  LISTEN AGAIN"
              onPress={handlePlayTemplate}
              compact
            />
          )}

          {/* Hold button */}
          <PulsingButton
            label={phase === "recording" ? "● RECORDING" : "🎤 HOLD TO LAUGH"}
            onPressIn={handleHoldStart}
            onPressOut={handleHoldEnd}
            isRecording={phase === "recording"}
          />

          {error && <Text style={styles.error}>{error}</Text>}

          {phase === "idle" && (
            <GoldButton
              label="BACK TO MODES"
              onPress={() => navigation.navigate("ModeSelect")}
              compact
            />
          )}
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
    paddingBottom: spacing.huge,
    gap: spacing.xl,
    justifyContent: "space-between",
  },
  header: {
    gap: spacing.sm,
    alignItems: "center",
    paddingTop: spacing.lg,
  },
  kicker: {
    ...typography.heading,
    letterSpacing: 2,
  },
  subtitle: {
    ...typography.subtitle,
    textAlign: "center",
  },
  center: {
    alignItems: "center",
    gap: spacing.xxl,
  },
  countdown: {
    fontSize: 52,
    fontWeight: "800",
    color: colors.gold,
    letterSpacing: 2,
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
  coachCard: {
    ...glassCard,
    width: "100%",
    padding: spacing.lg,
    gap: spacing.sm,
  },
  coachTitle: {
    ...typography.caption,
    color: colors.gold,
    textAlign: "center",
  },
  coachRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  coachLabel: {
    color: colors.muted,
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    width: 50,
  },
  coachTrack: {
    flex: 1,
    height: 6,
    borderRadius: radii.round,
    backgroundColor: colors.surface,
    overflow: "hidden",
  },
  coachFill: {
    height: "100%",
    borderRadius: radii.round,
  },
  coachValue: {
    color: colors.textSecondary,
    fontSize: 11,
    width: 34,
    textAlign: "right",
  },
  coachHint: {
    color: colors.textSecondary,
    fontSize: 12,
    textAlign: "center",
    lineHeight: 18,
    marginTop: spacing.xs,
  },
  holdButton: {
    alignSelf: "center",
    paddingVertical: spacing.xl,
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
});
