import React, { ReactNode } from "react";
import { Image, StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { colors } from "../theme";

const rays = require("../../assets/textures/rays.png");
const noise = require("../../assets/textures/noise.png");

type BackgroundProps = {
  children: ReactNode;
  /** Show the ambient glow orbs (default true) */
  glow?: boolean;
  /** Use a warmer accent glow instead of default gold */
  warm?: boolean;
};

export const Background = ({
  children,
  glow = true,
  warm = false,
}: BackgroundProps) => {
  return (
    <View style={styles.root}>
      {/* Deep gradient base */}
      <LinearGradient
        colors={[...colors.gradientBackground]}
        locations={[0, 0.45, 1]}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Subtle radial light rays */}
      <Image source={rays} style={styles.rays} resizeMode="cover" />

      {/* Film-grain noise overlay — very subtle */}
      <Image source={noise} style={styles.noise} resizeMode="repeat" />

      {/* Ambient glow orbs */}
      {glow && (
        <>
          <View
            style={[
              styles.glowTopRight,
              warm && styles.glowTopRightWarm,
            ]}
          />
          <View
            style={[
              styles.glowBottomLeft,
              warm && styles.glowBottomLeftWarm,
            ]}
          />
          <View style={styles.glowCenter} />
        </>
      )}

      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  glowTopRight: {
    position: "absolute",
    top: -120,
    right: -100,
    width: 320,
    height: 320,
    borderRadius: 999,
    backgroundColor: "rgba(245, 200, 66, 0.08)",
  },
  glowTopRightWarm: {
    backgroundColor: "rgba(255, 159, 67, 0.08)",
  },
  glowBottomLeft: {
    position: "absolute",
    bottom: -140,
    left: -120,
    width: 360,
    height: 360,
    borderRadius: 999,
    backgroundColor: "rgba(255, 159, 67, 0.05)",
  },
  glowBottomLeftWarm: {
    backgroundColor: "rgba(245, 200, 66, 0.05)",
  },
  glowCenter: {
    position: "absolute",
    top: "40%",
    left: "15%",
    width: 240,
    height: 240,
    borderRadius: 999,
    backgroundColor: "rgba(245, 200, 66, 0.03)",
  },
  rays: {
    position: "absolute",
    top: -120,
    left: -80,
    right: -80,
    height: 600,
    opacity: 0.08,
  },
  noise: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    opacity: 0.12,
  },
});
