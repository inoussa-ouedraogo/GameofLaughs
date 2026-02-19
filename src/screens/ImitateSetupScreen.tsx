import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Image,
  StyleSheet,
  Text,
  View,
  Pressable,
  ScrollView,
} from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import { Audio } from "expo-av";
import { useIsFocused } from "@react-navigation/native";
import { LinearGradient } from "expo-linear-gradient";

import templateData from "../data/template_signatures.json";
import { Background } from "../components/Background";
import { GoldButton } from "../components/GoldButton";
import { DarkButton } from "../components/DarkButton";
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
import {
  buildLiveImitateCoach,
  scoreImitate,
} from "../services/scoringService";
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
import { CalibrationProfile, NormalizedFeatures } from "../types";
import { clamp } from "../utils/math";

type Props = NativeStackScreenProps<RootStackParamList, "ImitateSetup">;

const templates = templateData.templates;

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

export const ImitateSetupScreen = ({ navigation }: Props) => {
  const isFocused = useIsFocused();
  const [templateId, setTemplateId] = useState<string>(templates[0]?.id ?? "");
  const [error, setError] = useState<string | null>(null);
  const [selectedAudioKey, setSelectedAudioKey] = useState<string | null>(null);
  const [calibrationProfile, setCalibrationProfile] =
    useState<CalibrationProfile | null>(null);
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
    "Hold to start. Live coaching will appear while recording."
  );
  const soundRef = useRef<Audio.Sound | null>(null);
  const countdownTimer = useRef<ReturnType<typeof setInterval> | null>(null);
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
            loop: false,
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

  const selectedTemplate = useMemo(
    () => templates.find((item) => item.id === templateId),
    [templateId]
  );

  const handlePlay = async () => {
    if (!selectedAudioKey) {
      setError("Template audio missing.");
      return;
    }
    try {
      const sound = await playTemplateAudioByKey(
        selectedAudioKey,
        soundRef.current,
        { loop: false }
      );
      soundRef.current = sound;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Audio error.");
    }
  };

  const startCountdown = () => {
    if (!selectedTemplate) {
      setError("Template missing.");
      return;
    }
    void stopSound();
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
            if (!selectedTemplate) {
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
    setLiveHint("Hold to start. Live coaching will appear while recording.");
  };

  const stopAndScore = async () => {
    if (!selectedTemplate) {
      setError("Template missing.");
      return;
    }
    setPhase("scoring");
    try {
      const recording = await stopRecording();
      const raw = extractFeatures(recording.samples, recording.durationMs);
      const normalized = normalizeFeatures(raw);
      const result = scoreImitate(
        normalized,
        selectedTemplate,
        raw,
        calibrationProfile
      );

      await deleteRecording(recording.uri);
      const nextCalibration = await addCalibrationSample(normalized);
      setCalibrationProfile(nextCalibration);
      const entry: ScoreEntry = {
        id: `${Date.now()}`,
        mode: "Imitate",
        templateName: selectedTemplate.name,
        score: result.score,
        breakdown: result.breakdown,
        createdAt: new Date().toISOString(),
      };
      const challengeState = await saveHistoryEntryWithChallenge(entry);
      navigation.replace("Results", {
        result,
        mode: "Imitate",
        templateName: selectedTemplate.name,
        templateId: selectedTemplate.id,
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
            <Text style={styles.kicker}>Imitate Mode</Text>
            <Text style={styles.title}>Mimic the Laugh</Text>
            <Text style={styles.subtitle}>
              Listen, then copy it as closely as you can!
            </Text>
          </View>

          {/* Character card */}
          <View style={styles.card}>
            <View style={styles.characterRing}>
              <View style={styles.characterWrap}>
                <Image
                  source={require("../../assets/characters/villain.png")}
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

            <DarkButton label="🔊  LISTEN AGAIN" onPress={handlePlay} />
          </View>

          {error && <Text style={styles.error}>{error}</Text>}

          {/* Recording section */}
          <View style={styles.recordSection}>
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

            {/* Hold button */}
            <PulsingButton
              label={phase === "recording" ? "● RECORDING" : "🎤 HOLD TO LAUGH"}
              onPressIn={handleHoldStart}
              onPressOut={handleHoldEnd}
              isRecording={phase === "recording"}
            />
          </View>

          {/* Quick mode switch */}
          <View style={styles.quickModes}>
            <Text style={styles.quickLabel}>Switch mode</Text>
            <View style={styles.quickRow}>
              <DarkButton
                label="TOGETHER"
                onPress={() => navigation.navigate("TogetherSetup")}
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
  error: {
    color: colors.danger,
    textAlign: "center",
    fontSize: 13,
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
