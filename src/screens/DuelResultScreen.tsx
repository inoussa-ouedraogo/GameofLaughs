import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";

import { Background } from "../components/Background";
import { Confetti } from "../components/Confetti";
import { DarkButton } from "../components/DarkButton";
import { GoldButton } from "../components/GoldButton";
import { RootStackParamList } from "../navigation/types";
import { resolveDuelWinner } from "../services/duelService";
import { colors, glassCard, radii, shadows, spacing, typography } from "../theme";

type Props = NativeStackScreenProps<RootStackParamList, "DuelResult">;

const WINNER_MESSAGES = [
  "Absolute DOMINATION! 🔥",
  "That laugh was LETHAL! 💀",
  "Laugh champion crowned! 👑",
  "Victory tastes like giggles! 😂",
];

const TIE_MESSAGES = [
  "Perfectly matched! 🤝",
  "Two legends, one battle! ⚔️",
  "Can't separate these laughs! 😱",
];

const getWinnerEmoji = (winner: string) => {
  if (winner === "tie") return "🤝";
  return "👑";
};

const getRandomMessage = (winner: string) => {
  if (winner === "tie") {
    return TIE_MESSAGES[Math.floor(Math.random() * TIE_MESSAGES.length)];
  }
  return WINNER_MESSAGES[Math.floor(Math.random() * WINNER_MESSAGES.length)];
};

export const DuelResultScreen = ({ navigation, route }: Props) => {
  const { playerOneScore, playerTwoScore } = route.params;
  const winner = resolveDuelWinner(playerOneScore, playerTwoScore);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const p1Scale = useRef(new Animated.Value(0.5)).current;
  const p2Scale = useRef(new Animated.Value(0.5)).current;
  const crownScale = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
      Animated.parallel([
        Animated.spring(p1Scale, {
          toValue: 1,
          friction: 4,
          tension: 80,
          useNativeDriver: true,
        }),
        Animated.spring(p2Scale, {
          toValue: 1,
          friction: 4,
          tension: 80,
          delay: 200,
          useNativeDriver: true,
        }),
      ]),
      Animated.spring(crownScale, {
        toValue: 1,
        friction: 3,
        tension: 120,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const winnerText =
    winner === "tie"
      ? "It's a TIE!"
      : winner === "player1"
      ? "Player 1 WINS!"
      : "Player 2 WINS!";

  return (
    <Background warm>
      <Confetti />
      <SafeAreaView style={styles.safe}>
        <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
          {/* Crown / Result */}
          <View style={styles.header}>
            <Animated.Text
              style={[styles.crownEmoji, { transform: [{ scale: crownScale }] }]}
            >
              {getWinnerEmoji(winner)}
            </Animated.Text>
            <Text style={styles.title}>{winnerText}</Text>
            <Text style={styles.funMessage}>{getRandomMessage(winner)}</Text>
          </View>

          {/* Score cards */}
          <View style={styles.scoresWrap}>
            <Animated.View
              style={[
                styles.scoreCard,
                winner === "player1" && styles.scoreCardWinner,
                { transform: [{ scale: p1Scale }] },
              ]}
            >
              {winner === "player1" && (
                <Text style={styles.winnerBadge}>👑 WINNER</Text>
              )}
              <Text style={styles.playerEmoji}>🥊</Text>
              <Text style={styles.playerLabel}>PLAYER 1</Text>
              <Text style={styles.scoreText}>{playerOneScore}</Text>
            </Animated.View>

            <Text style={styles.vsText}>VS</Text>

            <Animated.View
              style={[
                styles.scoreCard,
                winner === "player2" && styles.scoreCardWinner,
                { transform: [{ scale: p2Scale }] },
              ]}
            >
              {winner === "player2" && (
                <Text style={styles.winnerBadge}>👑 WINNER</Text>
              )}
              <Text style={styles.playerEmoji}>🥋</Text>
              <Text style={styles.playerLabel}>PLAYER 2</Text>
              <Text style={styles.scoreText}>{playerTwoScore}</Text>
            </Animated.View>
          </View>

          {/* Actions */}
          <View style={styles.actions}>
            <GoldButton
              label="⚔️  REMATCH!"
              onPress={() => navigation.replace("DuelSetup")}
            />
            <DarkButton
              label="← BACK TO MODES"
              onPress={() => navigation.navigate("ModeSelect")}
            />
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
    justifyContent: "space-between",
  },
  header: {
    gap: spacing.sm,
    paddingTop: spacing.xl,
    alignItems: "center",
  },
  crownEmoji: {
    fontSize: 56,
  },
  title: {
    ...typography.title,
    fontSize: 30,
    textAlign: "center",
  },
  funMessage: {
    color: colors.textSecondary,
    fontSize: 15,
    textAlign: "center",
    fontWeight: "600",
  },
  scoresWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  scoreCard: {
    ...glassCard,
    flex: 1,
    padding: spacing.xl,
    alignItems: "center",
    gap: spacing.sm,
  },
  scoreCardWinner: {
    borderColor: colors.gold,
    borderWidth: 2,
    backgroundColor: colors.goldMuted,
  },
  winnerBadge: {
    color: colors.gold,
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1,
  },
  playerEmoji: {
    fontSize: 32,
  },
  playerLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    letterSpacing: 1.5,
  },
  scoreText: {
    color: colors.gold,
    fontSize: 48,
    fontWeight: "800",
    letterSpacing: -1,
  },
  vsText: {
    color: colors.muted,
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: 2,
  },
  actions: {
    gap: spacing.md,
  },
});
