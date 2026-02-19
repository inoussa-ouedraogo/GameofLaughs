import React from "react";
import { Pressable, StyleSheet, Text, ViewStyle } from "react-native";

import { colors, glassCard, radii, spacing } from "../theme";

type DarkButtonProps = {
  label: string;
  onPress?: () => void;
  style?: ViewStyle;
  disabled?: boolean;
};

export const DarkButton = ({
  label,
  onPress,
  style,
  disabled = false,
}: DarkButtonProps) => {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.button,
        pressed && styles.buttonPressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <Text style={styles.text}>{label}</Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  button: {
    ...glassCard,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.md + 2,
    alignSelf: "stretch",
  },
  buttonPressed: {
    transform: [{ scale: 0.97 }],
    opacity: 0.75,
    backgroundColor: colors.surfaceHover,
  },
  disabled: {
    opacity: 0.4,
  },
  text: {
    color: colors.text,
    fontWeight: "600",
    fontSize: 14,
    textAlign: "center",
    letterSpacing: 0.8,
    textTransform: "uppercase",
  },
});
