import React, { useEffect, useRef, useState } from "react";
import { Animated, ScrollView, StyleSheet, Text, View } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import * as Sharing from "expo-sharing";
import { captureRef } from "react-native-view-shot";

import { Background } from "../components/Background";
import { Confetti } from "../components/Confetti";
import { GoldButton } from "../components/GoldButton";
import { DarkButton } from "../components/DarkButton";
import { RootStackParamList } from "../navigation/types";
import {
  colors,
  glassCard,
  radii,
  shadows,
  spacing,
  typography,
} from "../theme";

type Props = NativeStackScreenProps<RootStackParamList, "Results">;

const FUN_MESSAGES: Record<string, string[]> = {
  top: [
    "You're a laugh LEGEND! 🏆",
    "That was INSANE! 🔥🔥🔥",
    "Laugh god status unlocked! 👑",
    "The neighbors are concerned 😂",
  ],
  good: [
    "Solid laugh game! 💪",
    "You've got the giggles! 😄",
    "Not bad, not bad at all! 🎯",
    "Your laugh muscles are growing! 💛",
  ],
  ok: [
    "Getting there! Keep going! 🚀",
    "Warm-up round complete! 😏",
    "Your laugh is loading... ⏳",
    "Practice makes perfect! 🎮",
  ],
  low: [
    "Everyone starts somewhere! 💪",
    "That was... a laugh? 🤔😂",
    "Try again, you got this! 🎲",
    "Your laugh needs coffee ☕",
  ],
};

const getScoreEmoji = (score: number) => {
  if (score >= 80) return "🔥";
  if (score >= 60) return "😄";
  if (score >= 40) return "🙂";
  return "💪";
};

const getScoreTier = (score: number) => {
  if (score >= 80) return "top";
  if (score >= 60) return "good";
  if (score >= 40) return "ok";
  return "low";
};

const getRandomMessage = (score: number): string => {
  const tier = getScoreTier(score);
  const messages = FUN_MESSAGES[tier];
  return messages[Math.floor(Math.random() * messages.length)];
};

const getScoreRank = (score: number) => {
  if (score >= 90) return "S";
  if (score >= 80) return "A";
  if (score >= 70) return "B";
  if (score >= 60) return "C";
  if (score >= 40) return "D";
  return "F";
};

export const ResultsScreen = ({ navigation, route }: Props) => {
  const {
    result,
    mode,
    templateName,
    templateId,
    templateAudioKey,
    weeklyChallenge,
    unlockedBadge,
  } = route.params;
  const shareCardRef = useRef<View | null>(null);
  const [isSharing, setIsSharing] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const [funMessage] = useState(() => getRandomMessage(result.score));

  // Entrance animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scoreScale = useRef(new Animated.Value(0.3)).current;
  const rankScale = useRef(new Animated.Value(0)).current;
  const messageSlide = useRef(new Animated.Value(20)).current;
  const messageFade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.spring(scoreScale, {
          toValue: 1,
          friction: 4,
          tension: 80,
          useNativeDriver: true,
        }),
      ]),
      Animated.spring(rankScale, {
        toValue: 1,
        friction: 3,
        tension: 120,
        useNativeDriver: true,
      }),
      Animated.parallel([
        Animated.timing(messageFade, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(messageSlide, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }, []);

  const handleShareCard = async () => {
    if (isSharing) {
      return;
    }
    setShareError(null);
    setIsSharing(true);
    try {
      if (!shareCardRef.current) {
        throw new Error("Share card is not ready.");
      }
      const shareAvailable = await Sharing.isAvailableAsync();
      if (!shareAvailable) {
        throw new Error("Native sharing is not available on this device.");
      }
      const uri = await captureRef(shareCardRef.current, {
        format: "png",
        quality: 1,
        result: "tmpfile",
      });
      await Sharing.shareAsync(uri, {
        dialogTitle: "Share your score card",
        mimeType: "image/png",
        UTI: "public.png",
      });
    } catch (err) {
      setShareError(err instanceof Error ? err.message : "Share failed.");
    } finally {
      setIsSharing(false);
    }
  };

  const showConfetti = result.score >= 60;

  return (
    <Background warm={result.score >= 80}>
      {showConfetti && <Confetti />}
      <SafeAreaView style={styles.safe}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <Text style={styles.kicker}>
            {result.score >= 80 ? "🎉 INCREDIBLE!" : result.score >= 60 ? "✨ NICE!" : "🎮 RESULTS"}
          </Text>

          {/* Score card */}
          <Animated.View
            style={[styles.scoreCardOuter, { opacity: fadeAnim }]}
          >
            <View
              ref={shareCardRef}
              collapsable={false}
              style={styles.scoreCard}
            >
              {/* Rank badge */}
              <Animated.View
                style={[
                  styles.rankBadge,
                  { transform: [{ scale: rankScale }] },
                ]}
              >
                <Text style={styles.rankText}>{getScoreRank(result.score)}</Text>
              </Animated.View>

              <Animated.View
                style={{ transform: [{ scale: scoreScale }] }}
              >
                <Text style={styles.score}>{result.score}</Text>
              </Animated.View>

              <Text style={styles.scoreEmoji}>
                {getScoreEmoji(result.score)}
              </Text>

              <Animated.Text
                style={[
                  styles.funMessage,
                  {
                    opacity: messageFade,
                    transform: [{ translateY: messageSlide }],
                  },
                ]}
              >
                {funMessage}
              </Animated.Text>

              <Text style={styles.modeLabel}>{mode.toUpperCase()} MODE</Text>
              {templateName && (
                <Text style={styles.templateLabel}>{templateName}</Text>
              )}

              {/* Breakdown bars */}
              <View style={styles.breakdownSection}>
                {[
                  { label: "Energy", value: result.breakdown.energy, emoji: "⚡" },
                  { label: "Rhythm", value: result.breakdown.rhythm, emoji: "🥁" },
                  { label: "Pitch", value: result.breakdown.pitch, emoji: "🎵" },
                ].map((item) => (
                  <View key={item.label} style={styles.breakdownRow}>
                    <Text style={styles.breakdownEmoji}>{item.emoji}</Text>
                    <Text style={styles.breakdownLabel}>{item.label}</Text>
                    <View style={styles.breakdownTrack}>
                      <LinearGradient
                        colors={[...colors.gradientGold]}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={[
                          styles.breakdownFill,
                          { width: `${item.value}%` },
                        ]}
                      />
                    </View>
                    <Text style={styles.breakdownValue}>{item.value}%</Text>
                  </View>
                ))}
              </View>

              {/* Insights */}
              {result.insights && result.insights.length > 0 && (
                <View style={styles.insightsWrap}>
                  {result.insights.map((line) => (
                    <Text key={line} style={styles.insight}>
                      💡 {line}
                    </Text>
                  ))}
                </View>
              )}

              {weeklyChallenge && (
                <View style={styles.challengeCard}>
                  <Text style={styles.challengeTitle}>⚡ WEEKLY QUEST</Text>
                  <Text style={styles.challengeText}>
                    {weeklyChallenge.title}
                  </Text>
                  <Text style={styles.challengeTextSecondary}>
                    {`${Math.min(weeklyChallenge.progress, weeklyChallenge.target)}/${weeklyChallenge.target} — ${weeklyChallenge.description}`}
                  </Text>
                  {unlockedBadge && (
                    <View style={styles.badgePill}>
                      <Text style={styles.badgePillText}>
                        {`🏆 Badge Unlocked: ${unlockedBadge.badgeLabel}`}
                      </Text>
                    </View>
                  )}
                </View>
              )}
            </View>
          </Animated.View>

          {/* Actions */}
          <View style={styles.actions}>
            <GoldButton
              label="🔄  TRY AGAIN"
              onPress={() => {
                if (mode === "Imitate") {
                  navigation.replace("ImitateSetup");
                  return;
                }
                if (mode === "Together") {
                  navigation.replace("TogetherSetup");
                  return;
                }
                if (mode === "Daily") {
                  navigation.replace("DailySetup");
                  return;
                }
                navigation.replace("Record", {
                  mode,
                  templateId,
                  templateAudioKey,
                });
              }}
            />
            <DarkButton
              label={isSharing ? "SHARING..." : "📤  SHARE CARD"}
              onPress={handleShareCard}
              disabled={isSharing}
            />
            <DarkButton
              label="🏅  VIEW SCORE CARD"
              onPress={() =>
                navigation.navigate("Score", {
                  result,
                  mode,
                  templateName,
                  templateId,
                  templateAudioKey,
                  weeklyChallenge,
                  unlockedBadge,
                })
              }
            />
            <DarkButton
              label="📊  VIEW STATS"
              onPress={() => navigation.navigate("Stats")}
            />
            {shareError && <Text style={styles.shareError}>{shareError}</Text>}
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
  kicker: {
    ...typography.caption,
    color: colors.gold,
    textAlign: "center",
    paddingTop: spacing.lg,
    fontSize: 14,
    letterSpacing: 2,
  },
  scoreCardOuter: {
    ...shadows.md,
  },
  scoreCard: {
    ...glassCard,
    padding: spacing.xxl,
    alignItems: "center",
    gap: spacing.sm,
  },
  rankBadge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.goldMuted,
    borderWidth: 2,
    borderColor: colors.gold,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.xs,
  },
  rankText: {
    color: colors.gold,
    fontSize: 24,
    fontWeight: "900",
  },
  score: {
    fontSize: 80,
    fontWeight: "800",
    color: colors.gold,
    letterSpacing: -2,
  },
  scoreEmoji: {
    fontSize: 32,
    marginTop: -spacing.sm,
  },
  funMessage: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
    textAlign: "center",
    marginVertical: spacing.sm,
  },
  modeLabel: {
    ...typography.label,
    color: colors.textSecondary,
  },
  templateLabel: {
    color: colors.text,
    fontWeight: "600",
    fontSize: 14,
  },
  breakdownSection: {
    width: "100%",
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  breakdownRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  breakdownEmoji: {
    fontSize: 14,
    width: 20,
  },
  breakdownLabel: {
    color: colors.muted,
    fontSize: 12,
    width: 46,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  breakdownTrack: {
    flex: 1,
    height: 10,
    borderRadius: radii.round,
    backgroundColor: colors.surface,
    overflow: "hidden",
  },
  breakdownFill: {
    height: "100%",
    borderRadius: radii.round,
  },
  breakdownValue: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: "700",
    width: 36,
    textAlign: "right",
  },
  insightsWrap: {
    marginTop: spacing.md,
    gap: spacing.xs,
  },
  insight: {
    color: colors.textSecondary,
    fontSize: 12,
    textAlign: "center",
    lineHeight: 18,
  },
  challengeCard: {
    marginTop: spacing.md,
    width: "100%",
    padding: spacing.lg,
    borderRadius: radii.xl,
    borderWidth: 1,
    borderColor: colors.glassBorder,
    backgroundColor: colors.surface,
    gap: spacing.xs,
  },
  challengeTitle: {
    ...typography.caption,
    color: colors.gold,
    letterSpacing: 2,
  },
  challengeText: {
    color: colors.text,
    fontWeight: "700",
    fontSize: 13,
  },
  challengeTextSecondary: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  badgePill: {
    marginTop: spacing.sm,
    alignSelf: "flex-start",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.goldGlow,
    backgroundColor: colors.goldMuted,
  },
  badgePillText: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.3,
  },
  actions: {
    gap: spacing.md,
  },
  shareError: {
    color: colors.danger,
    textAlign: "center",
    fontSize: 12,
  },
});
