import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  FlatList,
  StyleSheet,
  Text,
  View,
  ViewToken,
} from "react-native";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";

import { Background } from "../components/Background";
import { DarkButton } from "../components/DarkButton";
import { GoldButton } from "../components/GoldButton";
import { RootStackParamList } from "../navigation/types";
import {
  deleteRecording,
  startRecording,
  stopRecording,
} from "../services/audioService";
import { setMicOnboarded } from "../storage/localStore";
import { colors, glassCard, radii, spacing, typography } from "../theme";
import { clamp } from "../utils/math";

type Props = NativeStackScreenProps<RootStackParamList, "Onboarding">;

const { width: SCREEN_WIDTH } = Dimensions.get("window");

/* ─── Onboarding slide data ─── */
type Slide = {
  id: string;
  emoji: string;
  title: string;
  body: string;
  bullets?: { emoji: string; text: string }[];
  highlight?: string;
};

const SLIDES: Slide[] = [
  {
    id: "welcome",
    emoji: "😂",
    title: "Welcome to\nWhatever, Laugh!",
    body: "This isn't just an app.\nIt's a game where YOUR laugh is the controller.",
    highlight: "The louder, the longer, the weirder — the better!",
  },
  {
    id: "how",
    emoji: "🎮",
    title: "How It Works",
    body: "Pick a mode, listen to a laugh, then try to match it — or just laugh your heart out!",
    bullets: [
      { emoji: "🎭", text: "Imitate — copy the laugh you hear" },
      { emoji: "🤝", text: "Together — laugh as long as you can" },
      { emoji: "⚔️", text: "Duel — 1v1 pass-and-play showdown" },
      { emoji: "🎲", text: "Daily — random mood, random laugh" },
    ],
  },
  {
    id: "scoring",
    emoji: "📊",
    title: "Your Score",
    body: "We analyze your real audio to score you on three dimensions:",
    bullets: [
      { emoji: "⚡", text: "Energy — how loud and stable" },
      { emoji: "🥁", text: "Rhythm — your laugh burst timing" },
      { emoji: "🎵", text: "Pitch — voice modulation pattern" },
    ],
    highlight: "Earn ranks from F to S. Can you reach Laugh Legend? 👑",
  },
  {
    id: "health",
    emoji: "💛",
    title: "Why Laughing\nIs Medicine",
    body: "Laughter isn't just fun — science says it's genuinely healing.",
    bullets: [
      { emoji: "🧠", text: "Releases endorphins — natural painkillers" },
      { emoji: "❤️", text: "Lowers cortisol & reduces stress hormones" },
      { emoji: "💪", text: "Boosts immune system & antibody production" },
      { emoji: "😌", text: "Improves mood, fights anxiety & depression" },
      { emoji: "🫁", text: "Exercises lungs & increases oxygen intake" },
      { emoji: "🤝", text: "Strengthens social bonds & empathy" },
    ],
    highlight: "Even forced laughter triggers the same benefits! 🔬",
  },
  {
    id: "science",
    emoji: "🔬",
    title: "The Science\nof Laughter",
    body: "Researchers call it \"laughter therapy\" or gelotology.",
    bullets: [
      { emoji: "📈", text: "10-15 min of laughter burns ~40 calories" },
      { emoji: "💊", text: "Used in hospitals to speed up recovery" },
      { emoji: "🧬", text: "Activates 15+ facial muscles & core" },
      { emoji: "🌙", text: "Improves sleep quality & relaxation" },
    ],
    highlight: "This game is literally good for your health. No joke. 😏",
  },
  {
    id: "mic",
    emoji: "🎤",
    title: "Quick Mic Test",
    body: "Let's make sure we can hear your beautiful laugh!",
    highlight: "Speak or laugh naturally for a few seconds.",
  },
];

const TEST_DURATION_MS = 2500;

export const OnboardingScreen = ({ navigation }: Props) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isTesting, setIsTesting] = useState(false);
  const [liveDb, setLiveDb] = useState(-60);
  const [micMessage, setMicMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const testTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const peakDbRef = useRef(-60);
  const flatListRef = useRef<FlatList>(null);

  // Page indicator animations
  const scrollX = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    return () => {
      if (testTimerRef.current) {
        clearTimeout(testTimerRef.current);
      }
      if (isTesting) {
        void stopRecording().catch(() => {});
      }
    };
  }, [isTesting]);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems.length > 0 && viewableItems[0].index != null) {
        setCurrentIndex(viewableItems[0].index);
      }
    }
  ).current;

  const viewabilityConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current;

  const goNext = () => {
    if (currentIndex < SLIDES.length - 1) {
      flatListRef.current?.scrollToIndex({
        index: currentIndex + 1,
        animated: true,
      });
    }
  };

  const goPrev = () => {
    if (currentIndex > 0) {
      flatListRef.current?.scrollToIndex({
        index: currentIndex - 1,
        animated: true,
      });
    }
  };

  const stopMicTest = async () => {
    if (!isTesting) {
      return;
    }
    setIsTesting(false);
    if (testTimerRef.current) {
      clearTimeout(testTimerRef.current);
      testTimerRef.current = null;
    }
    try {
      const recording = await stopRecording();
      await deleteRecording(recording.uri);
      const heardVoice = peakDbRef.current > -42;
      setMicMessage(
        heardVoice
          ? "✅ Mic check passed! Great signal."
          : "⚠️ Signal is low. Try louder or move closer to your mic."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Mic test failed.");
    }
  };

  const startMicTest = async () => {
    if (isTesting) {
      return;
    }
    setError(null);
    setMicMessage("🎧 Listening...");
    setIsTesting(true);
    peakDbRef.current = -60;
    setLiveDb(-60);
    try {
      await startRecording((db) => {
        setLiveDb(db);
        peakDbRef.current = Math.max(peakDbRef.current, db);
      });
      testTimerRef.current = setTimeout(() => {
        void stopMicTest();
      }, TEST_DURATION_MS);
    } catch (err) {
      setIsTesting(false);
      setError(err instanceof Error ? err.message : "Mic test failed.");
    }
  };

  const completeOnboarding = async () => {
    await setMicOnboarded(true);
    navigation.replace("Calibration");
  };

  const level = clamp((liveDb + 60) / 55, 0, 1);
  const isLastSlide = currentIndex === SLIDES.length - 1;

  const renderSlide = ({ item }: { item: Slide }) => {
    const isMicSlide = item.id === "mic";

    return (
      <View style={styles.slide}>
        <View style={styles.slideContent}>
          {/* Big emoji */}
          <Text style={styles.slideEmoji}>{item.emoji}</Text>

          {/* Title */}
          <Text style={styles.slideTitle}>{item.title}</Text>

          {/* Body */}
          <Text style={styles.slideBody}>{item.body}</Text>

          {/* Bullets */}
          {item.bullets && (
            <View style={styles.bulletList}>
              {item.bullets.map((bullet, i) => (
                <View key={i} style={styles.bulletRow}>
                  <Text style={styles.bulletEmoji}>{bullet.emoji}</Text>
                  <Text style={styles.bulletText}>{bullet.text}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Highlight */}
          {item.highlight && !isMicSlide && (
            <View style={styles.highlightCard}>
              <Text style={styles.highlightText}>{item.highlight}</Text>
            </View>
          )}

          {/* Mic test section */}
          {isMicSlide && (
            <View style={styles.micSection}>
              {micMessage && (
                <Text style={styles.micMessage}>{micMessage}</Text>
              )}
              <View style={styles.meterTrack}>
                <LinearGradient
                  colors={[...colors.gradientGold]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.meterFill, { width: `${level * 100}%` }]}
                />
              </View>
              <Text style={styles.micHint}>{item.highlight}</Text>
            </View>
          )}
        </View>
      </View>
    );
  };

  return (
    <Background>
      <SafeAreaView style={styles.safe}>
        <View style={styles.container}>
          {/* Progress dots */}
          <View style={styles.dotsRow}>
            {SLIDES.map((_, i) => {
              const inputRange = [
                (i - 1) * SCREEN_WIDTH,
                i * SCREEN_WIDTH,
                (i + 1) * SCREEN_WIDTH,
              ];
              const dotWidth = scrollX.interpolate({
                inputRange,
                outputRange: [8, 24, 8],
                extrapolate: "clamp",
              });
              const dotOpacity = scrollX.interpolate({
                inputRange,
                outputRange: [0.3, 1, 0.3],
                extrapolate: "clamp",
              });
              return (
                <Animated.View
                  key={i}
                  style={[
                    styles.dot,
                    { width: dotWidth, opacity: dotOpacity },
                    i === currentIndex && styles.dotActive,
                  ]}
                />
              );
            })}
          </View>

          {/* Slides */}
          <FlatList
            ref={flatListRef}
            data={SLIDES}
            renderItem={renderSlide}
            keyExtractor={(item) => item.id}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onScroll={Animated.event(
              [{ nativeEvent: { contentOffset: { x: scrollX } } }],
              { useNativeDriver: false }
            )}
            onViewableItemsChanged={onViewableItemsChanged}
            viewabilityConfig={viewabilityConfig}
            scrollEventThrottle={16}
          />

          {/* Bottom actions */}
          <View style={styles.actions}>
            {isLastSlide ? (
              <>
                <GoldButton
                  label={isTesting ? "🎧 TESTING..." : "🎤 RUN MIC TEST"}
                  onPress={() => void startMicTest()}
                  disabled={isTesting}
                />
                <GoldButton
                  label="🚀 START PLAYING!"
                  onPress={() => void completeOnboarding()}
                />
              </>
            ) : (
              <GoldButton label="NEXT →" onPress={goNext} />
            )}

            {currentIndex > 0 && (
              <DarkButton label="← BACK" onPress={goPrev} />
            )}

            {!isLastSlide && (
              <DarkButton
                label="SKIP TO MIC TEST"
                onPress={() => {
                  flatListRef.current?.scrollToIndex({
                    index: SLIDES.length - 1,
                    animated: true,
                  });
                }}
              />
            )}

            {error && <Text style={styles.error}>{error}</Text>}
          </View>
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
    paddingBottom: spacing.xxxl,
  },

  // Dots
  dotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: spacing.sm,
    paddingTop: spacing.lg,
    paddingBottom: spacing.md,
  },
  dot: {
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.gold,
  },
  dotActive: {
    backgroundColor: colors.gold,
  },

  // Slide
  slide: {
    width: SCREEN_WIDTH,
    paddingHorizontal: spacing.xxl,
  },
  slideContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.lg,
    paddingVertical: spacing.xl,
  },
  slideEmoji: {
    fontSize: 64,
    marginBottom: spacing.sm,
  },
  slideTitle: {
    ...typography.title,
    fontSize: 28,
    textAlign: "center",
    lineHeight: 36,
  },
  slideBody: {
    ...typography.subtitle,
    textAlign: "center",
    fontSize: 15,
    lineHeight: 24,
    paddingHorizontal: spacing.md,
  },

  // Bullets
  bulletList: {
    width: "100%",
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  bulletRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  bulletEmoji: {
    fontSize: 20,
    width: 28,
    textAlign: "center",
  },
  bulletText: {
    flex: 1,
    color: colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },

  // Highlight
  highlightCard: {
    ...glassCard,
    padding: spacing.lg,
    marginTop: spacing.sm,
    width: "100%",
  },
  highlightText: {
    color: colors.gold,
    fontSize: 14,
    fontWeight: "700",
    textAlign: "center",
    lineHeight: 22,
  },

  // Mic test
  micSection: {
    width: "100%",
    gap: spacing.md,
    marginTop: spacing.md,
  },
  micMessage: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "600",
    textAlign: "center",
  },
  meterTrack: {
    height: 10,
    borderRadius: radii.round,
    backgroundColor: colors.surface,
    overflow: "hidden",
  },
  meterFill: {
    height: "100%",
    borderRadius: radii.round,
  },
  micHint: {
    color: colors.muted,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 20,
  },

  // Actions
  actions: {
    paddingHorizontal: spacing.xxl,
    gap: spacing.md,
  },
  error: {
    color: colors.danger,
    textAlign: "center",
    fontSize: 12,
    marginTop: spacing.xs,
  },
});
