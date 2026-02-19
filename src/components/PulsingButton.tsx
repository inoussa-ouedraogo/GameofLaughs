import React, { useEffect, useRef } from "react";
import { Animated, Pressable, StyleSheet, Text, ViewStyle } from "react-native";

import { colors, radii, shadows, spacing } from "../theme";

type PulsingButtonProps = {
  label: string;
  onPressIn?: () => void;
  onPressOut?: () => void;
  isRecording?: boolean;
  style?: ViewStyle;
};

export const PulsingButton = ({
  label,
  onPressIn,
  onPressOut,
  isRecording = false,
  style,
}: PulsingButtonProps) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    if (isRecording) {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.08,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
        ])
      );
      const glow = Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnim, {
            toValue: 0.6,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(glowAnim, {
            toValue: 0.2,
            duration: 600,
            useNativeDriver: true,
          }),
        ])
      );
      pulse.start();
      glow.start();
      return () => {
        pulse.stop();
        glow.stop();
      };
    } else {
      pulseAnim.setValue(1);
      glowAnim.setValue(0.3);
    }
  }, [isRecording]);

  return (
    <Animated.View
      style={[
        styles.outerGlow,
        isRecording && styles.outerGlowRecording,
        { opacity: glowAnim, transform: [{ scale: pulseAnim }] },
        style,
      ]}
    >
      <Pressable
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        style={({ pressed }) => [
          styles.button,
          isRecording && styles.buttonRecording,
          pressed && styles.buttonPressed,
        ]}
      >
        <Text
          style={[styles.text, isRecording && styles.textRecording]}
        >
          {label}
        </Text>
      </Pressable>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  outerGlow: {
    alignSelf: "center",
    borderRadius: 80,
    padding: 6,
    backgroundColor: "rgba(245, 200, 66, 0.15)",
  },
  outerGlowRecording: {
    backgroundColor: "rgba(255, 107, 107, 0.15)",
  },
  button: {
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.huge + 8,
    borderRadius: 74,
    backgroundColor: colors.gold,
    ...shadows.gold,
    alignItems: "center",
    justifyContent: "center",
  },
  buttonRecording: {
    backgroundColor: colors.danger,
    shadowColor: colors.danger,
  },
  buttonPressed: {
    transform: [{ scale: 0.95 }],
    opacity: 0.9,
  },
  text: {
    color: "#1a1407",
    fontWeight: "800",
    fontSize: 16,
    letterSpacing: 1.6,
    textTransform: "uppercase",
  },
  textRecording: {
    color: "#fff",
  },
});
