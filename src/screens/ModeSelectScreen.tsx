import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "@react-navigation/native";

import { Background } from "../components/Background";
import { RootStackParamList } from "../navigation/types";
import { CALIBRATION_REQUIRED_SAMPLES } from "../services/calibrationService";
import { getWeeklyChallengeProgress } from "../services/challengesService";
import {
  loadCalibrationProfile,
  loadHistory,
  loadUnlockedBadges,
  unlockWeeklyBadgeIfEligible,
} from "../storage/localStore";
import {
  colors,
  glassCard,
  radii,
  shadows,
  spacing,
  typography,
} from "../theme";
import { UnlockedBadge, WeeklyChallengeProgress } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "ModeSelect">;

export const ModeSelectScreen = ({ navigation }: Props) => {
  const [calibrationCount, setCalibrationCount] = useState(0);
  const [weeklyChallenge, setWeeklyChallenge] =
    useState<WeeklyChallengeProgress | null>(null);
  const [latestBadge, setLatestBadge] = useState<UnlockedBadge | null>(null);

  // Staggered card entrance
  const cardAnims = useRef(
    [0, 1, 2, 3].map(() => ({
      opacity: new Animated.Value(0),
      translateY: new Animated.Value(30),
      scale: new Animated.Value(0.9),
    }))
  ).current;
  const headerFade = useRef(new Animated.Value(0)).current;

  useFocusEffect(
    useCallback(() => {
      let active = true;
      const load = async () => {
        const [profile, history] = await Promise.all([
          loadCalibrationProfile(),
          loadHistory(),
        ]);
        await unlockWeeklyBadgeIfEligible(history);
        const badges = await loadUnlockedBadges();
        if (!active) {
          return;
        }
        setCalibrationCount(profile?.sampleCount ?? 0);
        setWeeklyChallenge(getWeeklyChallengeProgress(history));
        setLatestBadge(badges[0] ?? null);
      };
      void load();

      // Animate header
      Animated.timing(headerFade, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }).start();

      // Stagger cards
      cardAnims.forEach((anim, i) => {
        anim.opacity.setValue(0);
        anim.translateY.setValue(30);
        anim.scale.setValue(0.9);
        Animated.sequence([
          Animated.delay(200 + i * 100),
          Animated.parallel([
            Animated.timing(anim.opacity, {
              toValue: 1,
              duration: 350,
              useNativeDriver: true,
            }),
            Animated.spring(anim.translateY, {
              toValue: 0,
              friction: 6,
              tension: 80,
              useNativeDriver: true,
            }),
            Animated.spring(anim.scale, {
              toValue: 1,
              friction: 6,
              tension: 80,
              useNativeDriver: true,
            }),
          ]),
        ]).start();
      });

      return () => {
        active = false;
        headerFade.setValue(0);
      };
    }, [])
  );

  const calibrationReady = calibrationCount >= CALIBRATION_REQUIRED_SAMPLES;
  const calibrationProgress = Math.min(
    calibrationCount,
    CALIBRATION_REQUIRED_SAMPLES
  );

  const cards = [
    {
      key: "Imitate",
      emoji: "🎭",
      title: "Imitate",
      subtitle: "Copy the laugh. Nail the vibe.",
      tagline: "Can you fake it?",
      gradient: ["#f5c842", "#e8a830"] as const,
      onPress: () => navigation.navigate("ImitateSetup"),
    },
    {
      key: "Together",
      emoji: "🤝",
      title: "Together",
      subtitle: "Laugh as long as you can.",
      tagline: "Endurance mode!",
      gradient: ["#ff9f43", "#f5c842"] as const,
      onPress: () => navigation.navigate("TogetherSetup"),
    },
    {
      key: "Duel",
      emoji: "⚔️",
      title: "Duel",
      subtitle: "Pass & play. Best laugh wins.",
      tagline: "1v1 showdown!",
      gradient: ["#ff6b6b", "#f5c842"] as const,
      onPress: () => navigation.navigate("DuelSetup"),
    },
    {
      key: "Daily",
      emoji: "🎲",
      title: "Daily",
      subtitle: "Pick a mood. Random laugh.",
      tagline: "New challenge daily!",
      gradient: ["#f5c842", "#ff9f43"] as const,
      onPress: () => navigation.navigate("DailySetup"),
    },
  ];

  return (
    <Background>
      <SafeAreaView style={styles.safe}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <Animated.View style={[styles.header, { opacity: headerFade }]}>
            <Text style={styles.kicker}>🎮 GAME MODES</Text>
            <Text style={styles.title}>Pick Your Battle</Text>
            <Text style={styles.subtitle}>
              Each mode is a different way to laugh. Choose wisely. 😏
            </Text>
          </Animated.View>

          {/* Calibration banner */}
          <Pressable
            style={({ pressed }) => [
              styles.calibrationCard,
              pressed && styles.cardPressed,
            ]}
            onPress={() => navigation.navigate("Calibration")}
          >
            <View style={styles.calibrationDot}>
              <Text style={styles.calibrationEmoji}>
                {calibrationReady ? "✅" : "🎯"}
              </Text>
            </View>
            <View style={styles.calibrationText}>
              <Text style={styles.calibrationTitle}>
                {calibrationReady
                  ? "Baseline Ready!"
                  : "Calibrate Your Laugh"}
              </Text>
              <Text style={styles.calibrationSubtitle}>
                {calibrationReady
                  ? "Scores adapt to YOUR laugh range 💪"
                  : `${calibrationProgress}/${CALIBRATION_REQUIRED_SAMPLES} laughs recorded`}
              </Text>
            </View>
            <View
              style={[
                styles.calibrationPill,
                calibrationReady && styles.calibrationPillReady,
              ]}
            >
              <Text
                style={[
                  styles.calibrationPillText,
                  calibrationReady && styles.calibrationPillTextReady,
                ]}
              >
                {calibrationReady ? "✓" : "GO"}
              </Text>
            </View>
          </Pressable>

          {/* Weekly challenge */}
          {weeklyChallenge && (
            <Pressable
              style={({ pressed }) => [
                styles.challengeCard,
                pressed && styles.cardPressed,
              ]}
              onPress={() => navigation.navigate("Stats")}
            >
              <Text style={styles.challengeEmoji}>
                {weeklyChallenge.completed ? "🏆" : "⚡"}
              </Text>
              <View style={styles.challengeTextWrap}>
                <Text style={styles.challengeKicker}>WEEKLY QUEST</Text>
                <Text style={styles.challengeHeadline}>
                  {weeklyChallenge.title}
                </Text>
                <Text style={styles.challengeSubtitle}>
                  {`${Math.min(
                    weeklyChallenge.progress,
                    weeklyChallenge.target
                  )}/${weeklyChallenge.target} — ${weeklyChallenge.description}`}
                </Text>
              </View>
              <View
                style={[
                  styles.challengePill,
                  weeklyChallenge.completed && styles.challengePillDone,
                ]}
              >
                <Text
                  style={[
                    styles.challengePillText,
                    weeklyChallenge.completed && styles.challengePillTextDone,
                  ]}
                >
                  {weeklyChallenge.completed ? "DONE!" : "ACTIVE"}
                </Text>
              </View>
            </Pressable>
          )}

          {/* Mode cards — 2×2 grid */}
          <View style={styles.grid}>
            {cards.map((card, i) => (
              <Animated.View
                key={card.key}
                style={{
                  flexBasis: "47%",
                  flexGrow: 1,
                  opacity: cardAnims[i].opacity,
                  transform: [
                    { translateY: cardAnims[i].translateY },
                    { scale: cardAnims[i].scale },
                  ],
                }}
              >
                <Pressable
                  style={({ pressed }) => [
                    styles.modeCard,
                    pressed && styles.modeCardPressed,
                  ]}
                  onPress={card.onPress}
                >
                  {/* Gradient accent top */}
                  <LinearGradient
                    colors={[...card.gradient]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.modeAccent}
                  />

                  <Text style={styles.modeEmoji}>{card.emoji}</Text>
                  <Text style={styles.modeTitle}>{card.title}</Text>
                  <Text style={styles.modeSubtitle}>{card.subtitle}</Text>
                  <Text style={styles.modeTagline}>{card.tagline}</Text>
                </Pressable>
              </Animated.View>
            ))}
          </View>

          {/* Stats row */}
          <Pressable
            style={({ pressed }) => [
              styles.statsCard,
              pressed && styles.cardPressed,
            ]}
            onPress={() => navigation.navigate("Stats")}
          >
            <Text style={styles.statsEmoji}>📊</Text>
            <View style={styles.statsText}>
              <Text style={styles.statsTitle}>Your Stats & Badges</Text>
              <Text style={styles.statsSubtitle}>
                Track your laugh journey
              </Text>
            </View>
            <Text style={styles.statsArrow}>→</Text>
          </Pressable>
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
    paddingTop: spacing.lg,
    paddingBottom: spacing.huge,
    gap: spacing.xl,
  },
  header: {
    gap: spacing.xs,
    marginBottom: spacing.sm,
  },
  kicker: {
    ...typography.caption,
    color: colors.gold,
    fontSize: 12,
    letterSpacing: 2,
  },
  title: {
    ...typography.title,
    fontSize: 32,
  },
  subtitle: {
    ...typography.subtitle,
    fontSize: 15,
    lineHeight: 22,
  },

  // Calibration
  calibrationCard: {
    ...glassCard,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
  },
  calibrationDot: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.goldMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  calibrationEmoji: {
    fontSize: 18,
  },
  calibrationText: {
    flex: 1,
    gap: 2,
  },
  calibrationTitle: {
    color: colors.text,
    fontWeight: "700",
    fontSize: 14,
    letterSpacing: 0.3,
  },
  calibrationSubtitle: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  calibrationPill: {
    backgroundColor: colors.goldMuted,
    borderWidth: 1,
    borderColor: colors.goldGlow,
    borderRadius: radii.round,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  calibrationPillReady: {
    backgroundColor: colors.successMuted,
    borderColor: "rgba(81, 207, 102, 0.25)",
  },
  calibrationPillText: {
    color: colors.gold,
    fontWeight: "800",
    fontSize: 12,
    letterSpacing: 0.8,
  },
  calibrationPillTextReady: {
    color: colors.success,
  },

  // Challenge
  challengeCard: {
    ...glassCard,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
  },
  challengeEmoji: {
    fontSize: 28,
  },
  challengeTextWrap: {
    flex: 1,
    gap: 3,
  },
  challengeKicker: {
    ...typography.caption,
    color: colors.gold,
    fontSize: 10,
    letterSpacing: 2,
  },
  challengeHeadline: {
    color: colors.text,
    fontWeight: "700",
    fontSize: 14,
  },
  challengeSubtitle: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  challengePill: {
    backgroundColor: colors.goldMuted,
    borderWidth: 1,
    borderColor: colors.goldGlow,
    borderRadius: radii.round,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
  },
  challengePillDone: {
    backgroundColor: colors.successMuted,
    borderColor: "rgba(81, 207, 102, 0.25)",
  },
  challengePillText: {
    color: colors.gold,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  challengePillTextDone: {
    color: colors.success,
  },

  // Mode grid
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
  },
  modeCard: {
    ...glassCard,
    padding: spacing.lg,
    paddingTop: spacing.xxl,
    gap: spacing.xs,
    alignItems: "center",
    overflow: "hidden",
    minHeight: 170,
  },
  modeCardPressed: {
    transform: [{ scale: 0.95 }],
    opacity: 0.85,
  },
  modeAccent: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    borderTopLeftRadius: radii.xxl,
    borderTopRightRadius: radii.xxl,
  },
  modeEmoji: {
    fontSize: 36,
    marginBottom: spacing.xs,
  },
  modeTitle: {
    color: colors.text,
    fontWeight: "800",
    fontSize: 17,
    letterSpacing: 0.3,
  },
  modeSubtitle: {
    color: colors.textSecondary,
    fontSize: 11,
    textAlign: "center",
    lineHeight: 16,
  },
  modeTagline: {
    color: colors.gold,
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.5,
    marginTop: spacing.xs,
  },

  // Shared
  cardPressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.85,
  },

  // Stats
  statsCard: {
    ...glassCard,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    padding: spacing.lg,
    backgroundColor: colors.surfaceElevated,
  },
  statsEmoji: {
    fontSize: 24,
  },
  statsText: {
    flex: 1,
    gap: 2,
  },
  statsTitle: {
    color: colors.text,
    fontWeight: "600",
    fontSize: 14,
  },
  statsSubtitle: {
    color: colors.muted,
    fontSize: 12,
  },
  statsArrow: {
    color: colors.gold,
    fontSize: 20,
    fontWeight: "600",
  },
});
