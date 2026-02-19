import { Mode, WeeklyChallengeProgress, UnlockedBadge } from "../types";

type ScoreEntryLike = {
  mode: Mode;
  score: number;
  createdAt: string;
};

type WeeklyChallengeDefinition = {
  id: string;
  title: string;
  description: string;
  badgeLabel: string;
  target: number;
  matches: (entry: ScoreEntryLike) => boolean;
};

const WEEKLY_CHALLENGES: WeeklyChallengeDefinition[] = [
  {
    id: "weekly_volume",
    title: "Laugh Marathon 🏃",
    description: "Log 10 laughs this week. Quantity is king!",
    badgeLabel: "🏃 MARATHON",
    target: 10,
    matches: () => true,
  },
  {
    id: "weekly_daily",
    title: "Daily Devotee 📅",
    description: "Complete 5 Daily runs this week.",
    badgeLabel: "📅 DAILY",
    target: 5,
    matches: (entry) => entry.mode === "Daily",
  },
  {
    id: "weekly_imitate",
    title: "Copycat King 🎭",
    description: "Complete 4 Imitate runs this week.",
    badgeLabel: "🎭 COPYCAT",
    target: 4,
    matches: (entry) => entry.mode === "Imitate",
  },
  {
    id: "weekly_highscore",
    title: "Score Crusher 💥",
    description: "Hit 80+ score 3 times this week.",
    badgeLabel: "💥 80+",
    target: 3,
    matches: (entry) => entry.score >= 80,
  },
  {
    id: "weekly_together",
    title: "Endurance Beast 💪",
    description: "Complete 4 Together runs this week.",
    badgeLabel: "💪 ENDURANCE",
    target: 4,
    matches: (entry) => entry.mode === "Together",
  },
  {
    id: "weekly_variety",
    title: "Mode Explorer 🗺️",
    description: "Play all 3 modes at least once this week.",
    badgeLabel: "🗺️ EXPLORER",
    target: 3,
    matches: () => true,
  },
  {
    id: "weekly_perfectionist",
    title: "Perfectionist 🎯",
    description: "Score 90+ once this week. Aim for S rank!",
    badgeLabel: "🎯 PERFECT",
    target: 1,
    matches: (entry) => entry.score >= 90,
  },
  {
    id: "weekly_warmup",
    title: "Warm-Up Week 🌱",
    description: "Log 5 laughs this week. Easy start!",
    badgeLabel: "🌱 STARTER",
    target: 5,
    matches: () => true,
  },
];

const toLocalDate = (date: Date): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

const toDateKey = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const getWeekStartDate = (date: Date): Date => {
  const local = toLocalDate(date);
  const mondayBased = (local.getDay() + 6) % 7;
  local.setDate(local.getDate() - mondayBased);
  return local;
};

export const getWeekKey = (date: Date): string => {
  return toDateKey(getWeekStartDate(date));
};

const pickChallengeForWeek = (
  weekKey: string
): WeeklyChallengeDefinition => {
  const numeric = weekKey.replace(/-/g, "");
  const hash = numeric
    .split("")
    .reduce((sum, part) => sum + Number(part || "0"), 0);
  return WEEKLY_CHALLENGES[hash % WEEKLY_CHALLENGES.length];
};

export const getWeeklyChallengeProgress = (
  history: ScoreEntryLike[],
  now: Date = new Date()
): WeeklyChallengeProgress => {
  const weekKey = getWeekKey(now);
  const challenge = pickChallengeForWeek(weekKey);
  const thisWeek = history.filter((entry) => {
    return getWeekKey(new Date(entry.createdAt)) === weekKey;
  });
  const progress = thisWeek.filter(challenge.matches).length;
  const completed = progress >= challenge.target;
  return {
    id: challenge.id,
    weekKey,
    title: challenge.title,
    description: challenge.description,
    badgeLabel: challenge.badgeLabel,
    progress,
    target: challenge.target,
    completed,
    badgeId: `${weekKey}_${challenge.id}`,
  };
};

export const buildBadgeFromProgress = (
  progress: WeeklyChallengeProgress,
  unlockedAt: string
): UnlockedBadge => {
  return {
    id: progress.badgeId,
    challengeId: progress.id,
    weekKey: progress.weekKey,
    title: progress.title,
    description: progress.description,
    badgeLabel: progress.badgeLabel,
    unlockedAt,
  };
};
