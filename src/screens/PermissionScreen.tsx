import React, { useEffect, useRef, useState } from "react";
import { Animated, Image, StyleSheet, Text, View } from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";

import { Background } from "../components/Background";
import { GoldButton } from "../components/GoldButton";
import { DarkButton } from "../components/DarkButton";
import { RootStackParamList } from "../navigation/types";
import { requestAudioPermissions } from "../services/audioService";
import { colors, glassCard, radii, spacing, typography } from "../theme";

type Props = NativeStackScreenProps<RootStackParamList, "Permission">;

export const PermissionScreen = ({ navigation }: Props) => {
  const [error, setError] = useState<string | null>(null);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(24)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handleAllow = async () => {
    setError(null);
    const granted = await requestAudioPermissions();
    if (!granted) {
      setError("Microphone permission required to record.");
      return;
    }
    navigation.navigate("Onboarding");
  };

  return (
    <Background>
      <SafeAreaView style={styles.safe}>
        <Animated.View
          style={[
            styles.container,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }],
            },
          ]}
        >
          {/* Hero */}
          <View style={styles.hero}>
            <View style={styles.iconRing}>
              <View style={styles.iconGlow}>
                <Image
                  source={require("../../assets/icons/mic.png")}
                  style={styles.icon}
                  resizeMode="contain"
                />
              </View>
            </View>
            <Text style={styles.title}>Microphone Access</Text>
            <Text style={styles.subtitle}>
              To make you laugh, we need to hear you.{"\n"}Your audio stays on
              your device.
            </Text>
          </View>

          {/* Info card */}
          <View style={styles.infoCard}>
            <View style={styles.infoIcon}>
              <Text style={styles.infoIconText}>🔒</Text>
            </View>
            <Text style={styles.infoText}>
              Audio is processed locally and never uploaded.
            </Text>
          </View>

          {/* Actions */}
          <View style={styles.actions}>
            <GoldButton label="ALLOW ACCESS" onPress={handleAllow} />
            <DarkButton
              label="NOT NOW"
              onPress={() => navigation.navigate("ModeSelect")}
            />
            {error && <Text style={styles.error}>{error}</Text>}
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
    justifyContent: "space-between",
  },
  hero: {
    alignItems: "center",
    marginTop: spacing.massive,
    gap: spacing.lg,
  },
  iconRing: {
    width: 136,
    height: 136,
    borderRadius: 68,
    borderWidth: 1,
    borderColor: "rgba(245, 200, 66, 0.12)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  iconGlow: {
    width: 116,
    height: 116,
    borderRadius: 58,
    backgroundColor: colors.goldMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  icon: {
    width: 56,
    height: 56,
  },
  title: {
    ...typography.title,
    textAlign: "center",
  },
  subtitle: {
    ...typography.subtitle,
    textAlign: "center",
    paddingHorizontal: spacing.lg,
    lineHeight: 24,
  },
  infoCard: {
    ...glassCard,
    padding: spacing.lg,
    borderRadius: radii.xxl,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  infoIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.goldMuted,
    alignItems: "center",
    justifyContent: "center",
  },
  infoIconText: {
    fontSize: 16,
  },
  infoText: {
    flex: 1,
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
  },
  actions: {
    gap: spacing.md,
  },
  error: {
    color: colors.danger,
    textAlign: "center",
    fontSize: 13,
    marginTop: spacing.xs,
  },
});
