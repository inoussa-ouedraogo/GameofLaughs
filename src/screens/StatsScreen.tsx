import React, { useEffect, useMemo, useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { LinearGradient } from "expo-linear-gradient";

import { Background } from "../components/Background";
import { DarkButton } from "../components/DarkButton";
import { RootStackParamList } from "../navigation/types";
import { getWeeklyChallengeProgress } from "../services/challengesService";
import { getModeTrends } from "../services/statsService";
import {
  loadHistory,
  loadUnlockedBadges,
  ScoreEntry,
  unlockWeeklyBadgeIfEligible,
} from "../storage/localStore";
import { colors, glassCard, radii, spacing, typography } from "../theme";
import { UnlockedBadge } from "../types";

type Props = NativeStackScreenProps<RootStackParamList, "Stats">;

const getRank = (score: number) => {
  if (score >= 90) return { letter: "S", title: "Laugh Legend 👑" };
  if (score >= 80) return { letter: "A", title: "Giggle Master 🔥" };
  if (score >= 70) return { letter: "B", title: "Chuckle Champ 😄" };
  if (score >= 60) return { letter: "C", title: "Smile Warrior 🙂" };
  if (score >= 40) return { letter: "D", title: "Apprentice 🌱" };
  return { letter: "F", title: "Rookie 💪" };
};

export const StatsScreen = ({ navigation }: Props) => {
  const [history, setHistory] = useState<ScoreEntry[]>([]);
  const [badges, setBadges] = useState<UnlockedBadge[]>([]);

  useEffect(() => {
    const load = async () => {
      const stored = await loadHistory();
      await unlockWeeklyBadgeIfEligible(stored);
      const storedBadges = await loadUnlockedBadges();
      setHistory(stored);
      setBadges(storedBadges);
    };
    void load();
  }, []);

  const sortedHistory = useMemo(() => {
    return [...history].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [history]);

  const toLocalDateKey = (date: Date): string => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };

  const summary = useMemo(() => {
    const total = sortedHistory.length;
    const best = sortedHistory.reduce(
      (max, entry) => Math.max(max, entry.score),
      0
    );
    const avg =
      total === 0
        ? 0
        : Math.round(
            sortedHistory.reduce((sum, entry) => sum + entry.score, 0) / total
          );
    const lastScore = sortedHistory[0]?.score ?? 0;

    const dateSet = new Set(
      sortedHistory.map((entry) => toLocalDateKey(new Date(entry.createdAt)))
    );
    let streak = 0;
    if (sortedHistory.length > 0) {
      const mostRecent = new Date(sortedHistory[0].createdAt);
      const cursor = new Date(
        mostRecent.getFullYear(),
        mostRecent.getMonth(),
        mostRecent.getDate()
      );
      while (dateSet.has(toLocalDateKey(cursor))) {
        streak += 1;
        cursor.setDate(cursor.getDate() - 1);
      }
    }

    return { total, best, avg, lastScore, streak };
  }, [sortedHistory]);

  const weeklyChallenge = useMemo(() => {
    return getWeeklyChallengeProgress(sortedHistory);
  }, [sortedHistory]);

  const modeTrends = useMemo(() => {
    return getModeTrends(sortedHistory);
  }, [sortedHistory]);

  const bestRank = getRank(summary.best);

  return (
    <Background>
      <SafeAreaView style={styles.safe}>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Text style={styles.kicker}>📊 YOUR STATS</Text>
            <Text style={styles.title}>Laugh Dashboard</Text>
          </View>

          {/* Hero stats */}
          <View style={styles.heroCard}>
            <View style={styles.heroRow}>
              <View style={styles.heroItem}>
                <Text style={styles.heroEmoji}>🔥</Text>
                <Text style={styles.heroValue}>{summary.streak}</Text>
                <Text style={styles.heroLabel}>Day Streak</Text>
              </View>
              <View style={styles.heroDivider} />
              <View style={styles.heroItem}>
                <Text style={styles.heroEmoji}>🏆</Text>
                <Text style={styles.heroValue}>{summary.best}</Text>
                <Text style={styles.heroLabel}>Best Score</Text>
              </View>
              <View style={styles.heroDivider} />
              <View style={styles.heroItem}>
                <Text style={styles.heroEmoji}>😂</Text>
                <Text style={styles.heroValue}>{summary.total}</Text>
                <Text style={styles.heroLabel}>Total Laughs</Text>
              </View>
            </View>
          </View>

          {/* Rank card */}
          <View style={styles.rankCard}>
            <View style={styles.rankBadge}>
              <Text style={styles.rankLetter}>{bestRank.letter}</Text>
            </View>
            <View style={styles.rankText}>
              <Text style={styles.rankTitle}>{bestRank.title}</Text>
              <Text style={styles.rankSubtitle}>
                Best rank achieved • Avg score: {summary.avg}
              </Text>
            </View>
          </View>

          {/* Weekly quest */}
          <View style={styles.questCard}>
            <Text style={styles.questKicker}>⚡ WEEKLY QUEST</Text>
            <Text style={styles.questTitle}>{weeklyChallenge.title}</Text>
            <Text style={styles.questDesc}>{weeklyChallenge.description}</Text>
            <View style={styles.questProgressRow}>
              <View style={styles.questTrack}>
                <LinearGradient
                  colors={[...colors.gradientGold]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[
                    styles.questFill,
                    {
                      width: `${Math.min(
                        (weeklyChallenge.progress / weeklyChallenge.target) * 100,
                        100
                      )}%`,
                    },
                  ]}
                />
              </View>
              <Text style={styles.questProgress}>
                {`${Math.min(weeklyChallenge.progress, weeklyChallenge.target)}/${weeklyChallenge.target}`}
              </Text>
            </View>
            {weeklyChallenge.completed && (
              <Text style={styles.questDone}>✅ Quest Complete!</Text>
            )}
          </View>

          {/* Badges */}
          {badges.length > 0 && (
            <View style={styles.badgesCard}>
              <Text style={styles.sectionTitle}>🏅 BADGES</Text>
              <View style={styles.badgeGrid}>
                {badges.slice(0, 8).map((badge) => (
                  <View key={badge.id} style={styles.badgeItem}>
                    <Text style={styles.badgeLabel}>{badge.badgeLabel}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Mode breakdown */}
          <View style={styles.modesCard}>
            <Text style={styles.sectionTitle}>🎮 MODE BREAKDOWN</Text>
            {modeTrends.map((trend) => (
              <View key={trend.mode} style={styles.modeRow}>
                <Text style={styles.modeName}>{trend.mode}</Text>
                <Text style={styles.modeRuns}>{trend.totalRuns} runs</Text>
                <Text style={styles.modeAvg}>Avg {trend.averageScore}</Text>
                {trend.recentScores.length > 0 && (
                  <View style={styles.miniSparkline}>
                    {trend.recentScores.slice(-6).map((score, i) => (
                      <View
                        key={`${trend.mode}_${i}`}
                        style={[
                          styles.miniBar,
                          { height: 4 + Math.round(score * 0.2) },
                        ]}
                      />
                    ))}
                  </View>
                )}
              </View>
            ))}
          </View>

          {/* Recent laughs */}
          <View style={styles.recentCard}>
            <Text style={styles.sectionTitle}>📋 RECENT LAUGHS</Text>
            {sortedHistory.slice(0, 5).map((entry, index) => (
              <View key={entry.id} style={styles.recentRow}>
                <Text style={styles.recentIndex}>{index + 1}</Text>
                <Text style={styles.recentMode}>{entry.mode}</Text>
                <View style={styles.recentTrack}>
                  <LinearGradient
                    colors={[...colors.gradientGold]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={[
                      styles.recentFill,
                      { width: `${entry.score}%` },
                    ]}
                  />
                </View>
                <Text style={styles.recentScore}>{entry.score}</Text>
              </View>
            ))}
            {sortedHistory.length === 0 && (
              <Text style={styles.emptyText}>
                No laughs yet. Go play! 🎮
              </Text>
            )}
          </View>

          <DarkButton label="← BACK" onPress={() => navigation.goBack()} />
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
    gap: spacing.xs,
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
    fontSize: 28,
  },

  // Hero stats
  heroCard: {
    ...glassCard,
    padding: spacing.xl,
  },
  heroRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  heroItem: {
    flex: 1,
    alignItems: "center",
    gap: spacing.xs,
  },
  heroEmoji: {
    fontSize: 24,
  },
  heroValue: {
    color: colors.text,
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  heroLabel: {
    ...typography.caption,
    color: colors.muted,
    fontSize: 10,
  },
  heroDivider: {
    width: 1,
    height: 40,
    backgroundColor: colors.glassBorder,
  },

  // Rank
  rankCard: {
    ...glassCard,
    padding: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.lg,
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
  },
  rankLetter: {
    color: colors.gold,
    fontSize: 24,
    fontWeight: "900",
  },
  rankText: {
    flex: 1,
    gap: 2,
  },
  rankTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
  rankSubtitle: {
    color: colors.textSecondary,
    fontSize: 12,
  },

  // Quest
  questCard: {
    ...glassCard,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  questKicker: {
    ...typography.caption,
    color: colors.gold,
    letterSpacing: 2,
  },
  questTitle: {
    color: colors.text,
    fontWeight: "700",
    fontSize: 16,
  },
  questDesc: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 19,
  },
  questProgressRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  questTrack: {
    flex: 1,
    height: 10,
    borderRadius: radii.round,
    backgroundColor: colors.surface,
    overflow: "hidden",
  },
  questFill: {
    height: "100%",
    borderRadius: radii.round,
  },
  questProgress: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "700",
    minWidth: 36,
    textAlign: "right",
  },
  questDone: {
    color: colors.success,
    fontSize: 13,
    fontWeight: "700",
    marginTop: spacing.xs,
  },

  // Badges
  badgesCard: {
    ...glassCard,
    padding: spacing.lg,
    gap: spacing.md,
  },
  badgeGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  badgeItem: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.goldGlow,
    backgroundColor: colors.goldMuted,
  },
  badgeLabel: {
    color: colors.gold,
    fontSize: 11,
    fontWeight: "700",
  },

  // Section title
  sectionTitle: {
    ...typography.caption,
    color: colors.gold,
    letterSpacing: 2,
  },

  // Modes
  modesCard: {
    ...glassCard,
    padding: spacing.lg,
    gap: spacing.md,
  },
  modeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  modeName: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "700",
    width: 70,
  },
  modeRuns: {
    color: colors.muted,
    fontSize: 11,
    width: 50,
  },
  modeAvg: {
    color: colors.textSecondary,
    fontSize: 12,
    width: 46,
  },
  miniSparkline: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 2,
    height: 24,
  },
  miniBar: {
    width: 6,
    borderRadius: 3,
    backgroundColor: colors.gold,
  },

  // Recent
  recentCard: {
    ...glassCard,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  recentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  recentIndex: {
    color: colors.muted,
    fontSize: 11,
    width: 16,
    textAlign: "center",
  },
  recentMode: {
    color: colors.textSecondary,
    fontSize: 11,
    width: 52,
  },
  recentTrack: {
    flex: 1,
    height: 8,
    borderRadius: radii.round,
    backgroundColor: colors.surface,
    overflow: "hidden",
  },
  recentFill: {
    height: "100%",
    borderRadius: radii.round,
  },
  recentScore: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
    width: 28,
    textAlign: "right",
  },
  emptyText: {
    color: colors.muted,
    textAlign: "center",
    fontSize: 14,
    paddingVertical: spacing.xl,
  },
});
