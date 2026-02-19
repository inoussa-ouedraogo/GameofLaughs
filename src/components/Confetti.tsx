import React, { useEffect, useRef } from "react";
import { Animated, Dimensions, StyleSheet, View } from "react-native";

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get("window");

const PARTICLE_COUNT = 24;
const EMOJIS = ["🎉", "✨", "🔥", "😂", "🤣", "💛", "⭐", "🎊", "💥", "😆"];

type Particle = {
  x: Animated.Value;
  y: Animated.Value;
  rotate: Animated.Value;
  scale: Animated.Value;
  opacity: Animated.Value;
  emoji: string;
};

type ConfettiProps = {
  /** Whether to show and animate confetti */
  active?: boolean;
};

export const Confetti = ({ active = true }: ConfettiProps) => {
  const particles = useRef<Particle[]>(
    Array.from({ length: PARTICLE_COUNT }, () => ({
      x: new Animated.Value(Math.random() * SCREEN_WIDTH),
      y: new Animated.Value(-40),
      rotate: new Animated.Value(0),
      scale: new Animated.Value(0),
      opacity: new Animated.Value(1),
      emoji: EMOJIS[Math.floor(Math.random() * EMOJIS.length)],
    }))
  ).current;

  useEffect(() => {
    if (!active) return;

    const animations = particles.map((p, i) => {
      const startX = Math.random() * SCREEN_WIDTH;
      const endX = startX + (Math.random() - 0.5) * 200;
      const duration = 1800 + Math.random() * 1200;
      const delay = i * 60;

      p.x.setValue(startX);
      p.y.setValue(-40);
      p.rotate.setValue(0);
      p.scale.setValue(0);
      p.opacity.setValue(1);

      return Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.timing(p.y, {
            toValue: SCREEN_HEIGHT + 40,
            duration,
            useNativeDriver: true,
          }),
          Animated.timing(p.x, {
            toValue: endX,
            duration,
            useNativeDriver: true,
          }),
          Animated.timing(p.rotate, {
            toValue: 3 + Math.random() * 4,
            duration,
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.spring(p.scale, {
              toValue: 0.6 + Math.random() * 0.6,
              friction: 4,
              tension: 120,
              useNativeDriver: true,
            }),
            Animated.timing(p.opacity, {
              toValue: 0,
              duration: duration * 0.3,
              delay: duration * 0.5,
              useNativeDriver: true,
            }),
          ]),
        ]),
      ]);
    });

    Animated.parallel(animations).start();
  }, [active]);

  if (!active) return null;

  return (
    <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
      {particles.map((p, i) => (
        <Animated.Text
          key={i}
          style={[
            styles.particle,
            {
              transform: [
                { translateX: p.x },
                { translateY: p.y },
                {
                  rotate: p.rotate.interpolate({
                    inputRange: [0, 1],
                    outputRange: ["0deg", "360deg"],
                  }),
                },
                { scale: p.scale },
              ],
              opacity: p.opacity,
            },
          ]}
        >
          {p.emoji}
        </Animated.Text>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  particle: {
    position: "absolute",
    fontSize: 22,
  },
});
