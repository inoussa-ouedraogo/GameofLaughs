import React, { useEffect, useRef } from "react";
import { Animated, Image, StyleSheet, Text, View } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";

import { Background } from "../components/Background";
import { GoldButton } from "../components/GoldButton";
import { RootStackParamList } from "../navigation/types";
import { colors, spacing, typography } from "../theme";

type Props = NativeStackScreenProps<RootStackParamList, "ModeIntro">;

const modeCopy = {
  Together: {
    emoji: "🤝",
    title: "Together Mode",
    subtitle: "Laugh as long as you can.\nThe longer, the better! 💪",
    icon: require("../../assets/icons/together.png"),
  },
  Daily: {
    emoji: "🎲",
    title: "Daily Mode",
    subtitle: "Today's challenge is waiting.\nPick a mood and go! 🔥",
    icon: require("../../assets/icons/daily.png"),
  },
  Imitate: {
    emoji: "🎭",
    title: "Imitate Mode",
    subtitle: "Listen carefully, then copy\nthe laugh you hear! 🎯",
    icon: require("../../assets/characters/villain.png"),
  },
};

export const ModeIntroScreen = ({ navigation, route }: Props) => {
  const mode = route.params.mode;
  const copy = modeCopy[mode];

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const btnFade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          friction: 6,
          tension: 80,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(btnFade, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  return (
    <Background warm>
      <SafeAreaView style={styles.safe}>
        <View style={styles.container}>
          <Text style={styles.kicker}>🎮 GET READY</Text>

          <Animated.View
            style={[
              styles.hero,
              {
                opacity: fadeAnim,
                transform: [{ scale: scaleAnim }],
              },
            ]}
          >
            <View style={styles.iconRing}>
              <View style={styles.iconGlow}>
                <Image
                  source={copy.icon}
                  style={styles.emoji}
                  resizeMode="contain"
                />
              </View>
            </View>
            <Text style={styles.modeTitle}>{copy.title}</Text>
            <Text style={styles.subtitle}>{copy.subtitle}</Text>
          </Animated.View>

          <Animated.View style={{ opacity: btnFade }}>
            <GoldButton
              label="LET'S GO"
              onPress={() => {
                if (mode === "Imitate") {
                  navigation.navigate("ImitateSetup");
                  return;
                }
                if (mode === "Together") {
                  navigation.navigate("TogetherSetup");
                  return;
                }
                if (mode === "Daily") {
                  navigation.navigate("DailySetup");
                  return;
                }
                navigation.navigate("Record", { mode });
              }}
            />
          </Animated.View>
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
    justifyContent: "space-between",
  },
  kicker: {
    ...typography.caption,
    color: colors.gold,
    textAlign: "center",
    marginTop: spacing.xxl,
  },
  hero: {
    alignItems: "center",
    gap: spacing.lg,
  },
  iconRing: {
    width: 196,
    height: 196,
    borderRadius: 98,
    borderWidth: 1,
    borderColor: "rgba(245, 200, 66, 0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  iconGlow: {
    width: 172,
    height: 172,
    borderRadius: 86,
    backgroundColor: colors.goldMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  emoji: {
    width: 110,
    height: 110,
  },
  modeTitle: {
    ...typography.title,
    textAlign: "center",
  },
  subtitle: {
    ...typography.subtitle,
    textAlign: "center",
    paddingHorizontal: spacing.xxl,
    lineHeight: 24,
  },
});
