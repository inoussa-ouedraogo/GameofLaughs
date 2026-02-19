import React, { useEffect, useRef, useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";

import { Background } from "../components/Background";
import { Confetti } from "../components/Confetti";
import { GoldButton } from "../components/GoldButton";
import { DarkButton } from "../components/DarkButton";
import { RootStackParamList } from "../navigation/types";
import { loadHistory } from "../storage/localStore";
import {
  colors,
  glassCard,
  radii,
  shadows,
  spacing,
  typography,
} from "../theme";

type Props = NativeStackScreenProps<RootStackParamList, "Score">;

const RANK_TITLES: Record<string, string> = {
  S: "Laugh Legend 👑",
  A: "Giggle Master 🔥",
  B: "Chuckle Champion 😄",
  C: "Smile Warrior 🙂",
  D: "Laugh Apprentice 🌱",
  F: "Laugh Rookie 💪",
};

const getRank = (score: number) => {
  if (score >= 90) return "S";
  if (score >= 80) return "A";
  if (score >= 70) return "B";
  if (score >= 60) return "C";
  if (score >= 40) return "D";
  return "F";
};

export const ScoreScreen = ({ navigation, route }: Props) => {
  const { result, mode, templateId, templateAudioKey } = route.params;
  const [streak, setStreak] = useState(0);
  const rank = getRank(result.score);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const cardScale = useRef(new Animated.Value(0.7)).current;
  const rankBounce = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const toLocalDateKey = (date: Date): string => {
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      const day = String(date.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    };

    const load = async () => {
      const history = await loadHistory();
      const sorted = [...history].sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      const dateSet = new Set(
        sorted.map((entry) => toLocalDateKey(new Date(entry.createdAt)))
      );
      let value = 0;
      if (sorted.length > 0) {
        const mostRecent = new Date(sorted[0].createdAt);
        const cursor = new Date(
          mostRecent.getFullYear(),
          mostRecent.getMonth(),
          mostRecent.getDate()
        );
        while (dateSet.has(toLocalDateKey(cursor))) {
          value += 1;
          cursor.setDate(cursor.getDate() - 1);
        }
      }
      setStreak(value);
    };

    load();

    Animated.sequence([
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.spring(cardScale, {
          toValue: 1,
          friction: 4,
          tension: 60,
          useNativeDriver: true,
        }),
      ]),
      Animated.spring(rankBounce, {
        toValue: 1,
        friction: 3,
        tension: 120,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <Background warm>
      {result.score >= 70 && <Confetti />}
      <SafeAreaView style={styles.safe}>
        <Animated.View
          style={[
            styles.container,
            { opacity: fadeAnim },
          ]}
        >
          {/* Brand header */}
          <View style={styles.header}>
            <Text style={styles.brand}>Whatever, Laugh. 😤</Text>
            <Text style={styles.tagline}>Life's a mess. Laugh.</Text>
          </View>

          {/* Score card */}
          <Animated.View
            style={[
              styles.scoreCard,
              { transform: [{ scale: cardScale }] },
            ]}
          >
            <Text style={styles.scoreLabel}>YOUR SCORE</Text>
            <Text style={styles.score}>{result.score}</Text>

            {/* Rank badge */}
            <Animated.View
              style={[
                styles.rankBadge,
                { transform: [{ scale: rankBounce }] },
              ]}
            >
              <Text style={styles.rankLetter}>{rank}</Text>
            </Animated.View>
            <Text style={styles.rankTitle}>{RANK_TITLES[rank]}</Text>

            <View style={styles.divider} />
            <Text style={styles.mode}>{mode.toUpperCase()} MODE</Text>
            {result.insights?.map((line) => (
              <Text key={line} style={styles.insight}>
                💡 {line}
              </Text>
            ))}
          </Animated.View>

          {/* Streak badge */}
          <View style={styles.streakBadge}>
            <Text style={styles.streakText}>
              🔥 {streak} DAY STREAK
            </Text>
          </View>

          <Text style={styles.footer}>Whatever. I laughed anyway. 😏</Text>

          <View style={styles.actions}>
            <GoldButton
              label="🔄  LAUGH AGAIN"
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
            <DarkButton label="BACK" onPress={() => navigation.goBack()} />
          </View>
        </Animated.View>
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
    alignItems: "center",
    justifyContent: "center",
  },
  header: {
    alignItems: "center",
    gap: spacing.xs,
  },
  brand: {
    ...typography.title,
    textAlign: "center",
  },
  tagline: {
    ...typography.subtitle,
    textAlign: "center",
    opacity: 0.7,
  },
  scoreCard: {
    ...glassCard,
    ...shadows.lg,
    paddingVertical: spacing.xxxl,
    paddingHorizontal: spacing.huge,
    alignItems: "center",
    gap: spacing.sm,
  },
  scoreLabel: {
    ...typography.caption,
    color: colors.muted,
    letterSpacing: 2,
  },
  score: {
    fontSize: 84,
    fontWeight: "800",
    color: colors.gold,
    letterSpacing: -2,
  },
  rankBadge: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.goldMuted,
    borderWidth: 2,
    borderColor: colors.gold,
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing.sm,
  },
  rankLetter: {
    color: colors.gold,
    fontSize: 26,
    fontWeight: "900",
  },
  rankTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "700",
  },
  divider: {
    width: 48,
    height: 2,
    backgroundColor: colors.glassBorder,
    borderRadius: 1,
    marginVertical: spacing.sm,
  },
  mode: {
    color: colors.text,
    fontWeight: "700",
    fontSize: 14,
    letterSpacing: 1.2,
  },
  insight: {
    color: colors.muted,
    fontSize: 12,
    textAlign: "center",
    lineHeight: 18,
  },
  streakBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.goldMuted,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm + 2,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.goldGlow,
  },
  streakText: {
    color: colors.gold,
    fontWeight: "700",
    fontSize: 14,
    letterSpacing: 1,
  },
  footer: {
    color: colors.muted,
    fontSize: 14,
    fontStyle: "italic",
  },
  actions: {
    width: "100%",
    gap: spacing.md,
  },
});
