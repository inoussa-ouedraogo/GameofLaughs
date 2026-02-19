import React from "react";
import { Pressable, StyleSheet, Text, ViewStyle } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { colors, radii, shadows, spacing } from "../theme";

type GoldButtonProps = {
  label: string;
  onPress?: () => void;
  style?: ViewStyle;
  compact?: boolean;
  disabled?: boolean;
};

export const GoldButton = ({
  label,
  onPress,
  style,
  compact = false,
  disabled = false,
}: GoldButtonProps) => {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.wrapper,
        compact && styles.wrapperCompact,
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <LinearGradient
        colors={[...colors.gradientGold]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.gradient, compact && styles.gradientCompact]}
      >
        <Text style={[styles.text, compact && styles.textCompact]}>
          {label}
        </Text>
      </LinearGradient>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    alignSelf: "stretch",
    borderRadius: radii.pill,
    ...shadows.gold,
  },
  wrapperCompact: {
    alignSelf: "center",
  },
  gradient: {
    paddingHorizontal: spacing.xxxl,
    paddingVertical: spacing.lg + 2,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  gradientCompact: {
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.md,
  },
  pressed: {
    transform: [{ scale: 0.96 }],
    opacity: 0.9,
  },
  disabled: {
    opacity: 0.5,
  },
  text: {
    color: "#1a1407",
    fontWeight: "800",
    fontSize: 15,
    letterSpacing: 1.4,
    textTransform: "uppercase",
  },
  textCompact: {
    fontSize: 13,
    letterSpacing: 1,
  },
});
