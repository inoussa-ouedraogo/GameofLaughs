import React, { useEffect, useRef, useState } from "react";
import { Animated, Image, StyleSheet, Text, View } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";

import { Background } from "../components/Background";
import { GoldButton } from "../components/GoldButton";
import { RootStackParamList } from "../navigation/types";
import { getMicOnboarded } from "../storage/localStore";
import { colors, spacing, typography } from "../theme";

type Props = NativeStackScreenProps<RootStackParamList, "Welcome">;

const FLOATING_EMOJIS = ["😂", "🤣", "😆", "💀", "😹"];

export const WelcomeScreen = ({ navigation }: Props) => {
  const [hasMic, setHasMic] = useState<boolean | null>(null);

  // Entrance animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(40)).current;
  const logoScale = useRef(new Animated.Value(0.3)).current;
  const logoRotate = useRef(new Animated.Value(-0.1)).current;
  const btnFade = useRef(new Animated.Value(0)).current;
  const btnSlide = useRef(new Animated.Value(30)).current;

  // Floating emoji animations
  const emojiAnims = useRef(
    FLOATING_EMOJIS.map(() => ({
      y: new Animated.Value(0),
      opacity: new Animated.Value(0),
    }))
  ).current;

  useEffect(() => {
    const load = async () => {
      const onboarded = await getMicOnboarded();
      setHasMic(onboarded);
    };
    load();

    // Staggered entrance
    Animated.sequence([
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.spring(logoScale, {
          toValue: 1,
          friction: 4,
          tension: 60,
          useNativeDriver: true,
        }),
        Animated.spring(logoRotate, {
          toValue: 0,
          friction: 4,
          tension: 60,
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 350,
          useNativeDriver: true,
        }),
        Animated.timing(btnFade, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(btnSlide, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ]),
    ]).start();

    // Floating emojis — continuous bounce
    emojiAnims.forEach((anim, i) => {
      Animated.sequence([
        Animated.delay(800 + i * 200),
        Animated.timing(anim.opacity, {
          toValue: 0.6,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();

      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 300),
          Animated.timing(anim.y, {
            toValue: -12,
            duration: 1200 + i * 200,
            useNativeDriver: true,
          }),
          Animated.timing(anim.y, {
            toValue: 12,
            duration: 1200 + i * 200,
            useNativeDriver: true,
          }),
        ])
      ).start();
    });
  }, []);

  const handleStart = async () => {
    const onboarded = hasMic ?? (await getMicOnboarded());
    setHasMic(onboarded);
    navigation.navigate(onboarded ? "ModeSelect" : "Permission");
  };

  const emojiPositions = [
    { top: "15%", left: "8%" },
    { top: "22%", right: "10%" },
    { top: "55%", left: "5%" },
    { top: "60%", right: "8%" },
    { top: "38%", right: "3%" },
  ];

  return (
    <Background>
      <SafeAreaView style={styles.safe}>
        <View style={styles.container}>
          {/* Floating emojis */}
          {FLOATING_EMOJIS.map((emoji, i) => (
            <Animated.Text
              key={i}
              style={[
                styles.floatingEmoji,
                emojiPositions[i] as any,
                {
                  opacity: emojiAnims[i].opacity,
                  transform: [{ translateY: emojiAnims[i].y }],
                },
              ]}
            >
              {emoji}
            </Animated.Text>
          ))}

          {/* Top spacer */}
          <View style={styles.spacer} />

          {/* Hero section */}
          <Animated.View
            style={[
              styles.hero,
              {
                opacity: fadeAnim,
                transform: [
                  { scale: logoScale },
                  {
                    rotate: logoRotate.interpolate({
                      inputRange: [-0.1, 0],
                      outputRange: ["-10deg", "0deg"],
                    }),
                  },
                ],
              },
            ]}
          >
            <View style={styles.logoRing}>
              <View style={styles.logoGlow}>
                <Image
                  source={require("../../assets/icons/logo.png")}
                  style={styles.logo}
                  resizeMode="contain"
                />
              </View>
            </View>
          </Animated.View>

          <Animated.View
            style={[
              styles.textSection,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
            <Text style={styles.title}>Whatever, Laugh. 😤</Text>
            <Text style={styles.subtitle}>
              Life's a mess.{"\n"}Laugh anyway. It's a game now.
            </Text>
          </Animated.View>

          {/* Bottom CTA */}
          <Animated.View
            style={[
              styles.bottom,
              {
                opacity: btnFade,
                transform: [{ translateY: btnSlide }],
              },
            ]}
          >
            <GoldButton label="🎮  LET'S PLAY" onPress={handleStart} />
            <Text style={styles.hint}>Your laugh is your controller</Text>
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
  },
  spacer: {
    flex: 0.15,
  },
  hero: {
    alignItems: "center",
    justifyContent: "center",
  },
  logoRing: {
    width: 170,
    height: 170,
    borderRadius: 85,
    borderWidth: 2,
    borderColor: "rgba(245, 200, 66, 0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.lg,
  },
  logoGlow: {
    width: 146,
    height: 146,
    borderRadius: 73,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(245, 200, 66, 0.08)",
  },
  logo: {
    width: 108,
    height: 108,
  },
  textSection: {
    alignItems: "center",
    gap: spacing.md,
    marginTop: spacing.xl,
    flex: 1,
  },
  title: {
    ...typography.hero,
    fontSize: 34,
    textAlign: "center",
  },
  subtitle: {
    ...typography.subtitle,
    textAlign: "center",
    fontSize: 17,
    lineHeight: 26,
    opacity: 0.7,
  },
  bottom: {
    gap: spacing.md,
    paddingTop: spacing.xxl,
  },
  hint: {
    ...typography.caption,
    textAlign: "center",
    opacity: 0.4,
  },
  floatingEmoji: {
    position: "absolute",
    fontSize: 28,
    zIndex: 0,
  },
});
