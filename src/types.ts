export type MeterSample = {
  t: number;
  db: number;
};

export type RawFeatures = {
  avgEnergy: number;
  energyVariance: number;
  laughBurstRate: number;
  avgPitch: number;
  durationSec: number;
};

export type NormalizedFeatures = {
  avgEnergy: number;
  energyVariance: number;
  laughBurstRate: number;
  avgPitch: number;
};

export type CalibrationProfile = {
  sampleCount: number;
  min: NormalizedFeatures;
  max: NormalizedFeatures;
  updatedAt: string;
};

export type ScoreBreakdown = {
  energy: number;
  rhythm: number;
  pitch: number;
};

export type ScoreResult = {
  score: number;
  similarity: number;
  breakdown: ScoreBreakdown;
  summary: string;
  insights?: string[];
};

export type Mode = "Imitate" | "Together" | "Daily";

export type WeeklyChallengeProgress = {
  id: string;
  weekKey: string;
  title: string;
  description: string;
  badgeLabel: string;
  progress: number;
  target: number;
  completed: boolean;
  badgeId: string;
};

export type UnlockedBadge = {
  id: string;
  challengeId: string;
  weekKey: string;
  title: string;
  description: string;
  badgeLabel: string;
  unlockedAt: string;
};

export type DailyDifficultyProfile = {
  level: "Easy" | "Normal" | "Hard" | "Expert";
  intensity: number;
  toleranceScale: number;
  dailyStreak: number;
  recentAverage: number;
  sampleCount: number;
  nextLevelHint: string;
};
