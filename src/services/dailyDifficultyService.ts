import { DailyDifficultyProfile, Mode } from "../types";
import { clamp } from "../utils/math";

type ScoreEntryLike = {
  mode: Mode;
  score: number;
  createdAt: string;
};

const toLocalDateKey = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getDailyStreak = (dailyEntries: ScoreEntryLike[]): number => {
  if (dailyEntries.length === 0) {
    return 0;
  }

  const sorted = [...dailyEntries].sort(
    (a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const dateSet = new Set(
    sorted.map((entry) => toLocalDateKey(new Date(entry.createdAt)))
  );
  const mostRecent = new Date(sorted[0].createdAt);
  const cursor = new Date(
    mostRecent.getFullYear(),
    mostRecent.getMonth(),
    mostRecent.getDate()
  );
  let streak = 0;
  while (dateSet.has(toLocalDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
};

const average = (values: number[]): number => {
  if (values.length === 0) {
    return 0;
  }
  return values.reduce((sum, value) => sum + value, 0) / values.length;
};

const levelFromIntensity = (
  intensity: number
): DailyDifficultyProfile["level"] => {
  if (intensity < 0.22) {
    return "Easy";
  }
  if (intensity < 0.5) {
    return "Normal";
  }
  if (intensity < 0.78) {
    return "Hard";
  }
  return "Expert";
};

const buildNextLevelHint = (
  level: DailyDifficultyProfile["level"]
): string => {
  if (level === "Easy") {
    return "To reach Normal: at least 2 Daily runs and average 60+.";
  }
  if (level === "Normal") {
    return "To reach Hard: streak 3+ or average 75+.";
  }
  if (level === "Hard") {
    return "To reach Expert: streak 5+ and average 85+.";
  }
  return "Max difficulty reached.";
};

export const getDailyDifficultyProfile = (
  history: ScoreEntryLike[]
): DailyDifficultyProfile => {
  const dailyEntries = history.filter((entry) => entry.mode === "Daily");
  const sorted = [...dailyEntries].sort(
    (a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  const recentScores = sorted.slice(0, 5).map((entry) => entry.score);
  const recentAverage = Math.round(average(recentScores));
  const dailyStreak = getDailyStreak(dailyEntries);

  const performanceFactor = clamp((recentAverage - 45) / 35, 0, 1);
  const streakFactor = clamp((dailyStreak - 1) / 4, 0, 1);
  const experienceFactor = clamp((dailyEntries.length - 1) / 6, 0, 1);

  let intensity = clamp(
    performanceFactor * 0.5 + streakFactor * 0.3 + experienceFactor * 0.2,
    0,
    1
  );
  if (dailyEntries.length < 2) {
    intensity = Math.min(intensity, 0.2);
  }
  const level = levelFromIntensity(intensity);
  const toleranceScale = clamp(1.15 - intensity * 0.45, 0.7, 1.15);

  return {
    level,
    intensity,
    toleranceScale,
    dailyStreak,
    recentAverage,
    sampleCount: dailyEntries.length,
    nextLevelHint: buildNextLevelHint(level),
  };
};
