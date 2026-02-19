import {
  CalibrationProfile,
  DailyDifficultyProfile,
  NormalizedFeatures,
  RawFeatures,
  ScoreBreakdown,
  ScoreResult,
} from "../types";
import { applyCalibration } from "./calibrationService";
import { clamp, cosineSimilarity } from "../utils/math";
import { mulberry32, seedDaily } from "../utils/dailySeed";

export type TemplateSignature = {
  id: string;
  name: string;
  features: NormalizedFeatures;
};

const toVector = (features: NormalizedFeatures): number[] => [
  features.avgEnergy,
  features.energyVariance,
  features.laughBurstRate,
  features.avgPitch,
];

const FEATURE_WEIGHTS = {
  avgEnergy: 0.3,
  energyVariance: 0.2,
  laughBurstRate: 0.3,
  avgPitch: 0.2,
};

const gaussianSimilarity = (a: number, b: number, sigma = 0.25): number => {
  const diff = a - b;
  const denom = 2 * sigma * sigma;
  if (denom === 0) {
    return 0;
  }
  return Math.exp(-(diff * diff) / denom);
};

const componentSimilarity = (a: number, b: number, sigma = 0.23): number => {
  return gaussianSimilarity(a, b, sigma);
};

const weightedSimilarity = (
  user: NormalizedFeatures,
  target: NormalizedFeatures,
  sigma = 0.23
): number => {
  const energy = componentSimilarity(user.avgEnergy, target.avgEnergy, sigma);
  const variance = componentSimilarity(
    user.energyVariance,
    target.energyVariance,
    sigma
  );
  const rhythm = componentSimilarity(
    user.laughBurstRate,
    target.laughBurstRate,
    sigma
  );
  const pitch = componentSimilarity(user.avgPitch, target.avgPitch, sigma);

  const totalWeight =
    FEATURE_WEIGHTS.avgEnergy +
    FEATURE_WEIGHTS.energyVariance +
    FEATURE_WEIGHTS.laughBurstRate +
    FEATURE_WEIGHTS.avgPitch;

  const weighted =
    energy * FEATURE_WEIGHTS.avgEnergy +
    variance * FEATURE_WEIGHTS.energyVariance +
    rhythm * FEATURE_WEIGHTS.laughBurstRate +
    pitch * FEATURE_WEIGHTS.avgPitch;

  return totalWeight === 0 ? 0 : weighted / totalWeight;
};

const qualityMultiplier = (
  user: NormalizedFeatures,
  raw?: RawFeatures
): number => {
  if (!raw) {
    return 1;
  }
  const durationScore = clamp((raw.durationSec - 0.8) / 2.5, 0, 1);
  const loudnessScore = clamp((user.avgEnergy - 0.12) / 0.45, 0, 1);
  const burstScore = clamp((user.laughBurstRate - 0.05) / 0.4, 0, 1);
  let quality =
    durationScore * 0.5 + loudnessScore * 0.3 + burstScore * 0.2;

  if (raw.durationSec < 0.6) {
    quality *= 0.4;
  }

  return clamp(quality, 0, 1);
};

const buildBreakdownImitate = (
  user: NormalizedFeatures,
  target: NormalizedFeatures,
  sigma = 0.23
): ScoreBreakdown => {
  const energy =
    (componentSimilarity(user.avgEnergy, target.avgEnergy, sigma) +
      componentSimilarity(user.energyVariance, target.energyVariance, sigma)) /
    2;
  const rhythm = componentSimilarity(
    user.laughBurstRate,
    target.laughBurstRate,
    sigma
  );
  const pitch = componentSimilarity(user.avgPitch, target.avgPitch, sigma);
  return {
    energy: Math.round(energy * 100),
    rhythm: Math.round(rhythm * 100),
    pitch: Math.round(pitch * 100),
  };
};

export const buildLiveImitateCoach = (
  user: NormalizedFeatures,
  target: NormalizedFeatures
): ScoreBreakdown => {
  return buildBreakdownImitate(user, target);
};

const formatDelta = (value: number, threshold: number, higher: string, lower: string, close: string) => {
  if (Math.abs(value) < threshold) {
    return close;
  }
  return value > 0 ? higher : lower;
};

const buildImitateInsights = (
  user: NormalizedFeatures,
  target: NormalizedFeatures,
  breakdown: ScoreBreakdown
): string[] => {
  const loudnessDelta = user.avgEnergy - target.avgEnergy;
  const rhythmDelta = user.laughBurstRate - target.laughBurstRate;
  const pitchDelta = user.avgPitch - target.avgPitch;

  const energyDirection = formatDelta(
    loudnessDelta,
    0.08,
    "You were SCREAMING 😱 — try a bit softer",
    "Whisper laugh detected 🤫 — go louder!",
    "Energy on point! 🎯"
  );
  const rhythmDirection = formatDelta(
    rhythmDelta,
    0.08,
    "Speed demon! 🏎️ — slow down a bit",
    "Too chill 😴 — pick up the pace!",
    "Rhythm nailed! 🥁"
  );
  const pitchDirection = formatDelta(
    pitchDelta,
    0.08,
    "Squeaky! 🐭 — try going lower",
    "Deep voice vibes 🎸 — go higher!",
    "Pitch perfect! 🎵"
  );

  return [energyDirection, rhythmDirection, pitchDirection];
};

export const scoreImitate = (
  user: NormalizedFeatures,
  template: TemplateSignature,
  raw?: RawFeatures,
  calibration?: CalibrationProfile | null
): ScoreResult => {
  const calibratedUser = applyCalibration(user, calibration);
  const calibratedTemplate = applyCalibration(template.features, calibration);
  const vectorUser = toVector(calibratedUser);
  const vectorTemplate = toVector(calibratedTemplate);
  const cosine = clamp(cosineSimilarity(vectorUser, vectorTemplate), 0, 1);
  const weighted = weightedSimilarity(calibratedUser, calibratedTemplate);
  const quality = qualityMultiplier(user, raw);
  const similarity = clamp((cosine * 0.4 + weighted * 0.6) * quality, 0, 1);
  const breakdown = buildBreakdownImitate(calibratedUser, calibratedTemplate);
  const insights = buildImitateInsights(user, template.features, breakdown);

  return {
    score: Math.round(similarity * 100),
    similarity,
    breakdown,
    summary: `Imitate ${template.name}`,
    insights,
  };
};

export const scoreTogether = (
  raw: RawFeatures,
  normalized: NormalizedFeatures,
  calibration?: CalibrationProfile | null
): ScoreResult => {
  const calibrated = applyCalibration(normalized, calibration);
  const durationScore = clamp((raw.durationSec - 1) / 4, 0, 1);
  const loudnessScore = clamp(calibrated.avgEnergy, 0, 1);
  const stabilityScore = clamp(1 - calibrated.energyVariance, 0, 1);
  const burstScore = clamp(calibrated.laughBurstRate, 0, 1);
  const pitchScore = clamp(calibrated.avgPitch, 0, 1);

  const score =
    durationScore * 0.35 +
    loudnessScore * 0.25 +
    stabilityScore * 0.2 +
    burstScore * 0.1 +
    pitchScore * 0.1;

  const breakdown: ScoreBreakdown = {
    energy: Math.round((loudnessScore * 0.7 + stabilityScore * 0.3) * 100),
    rhythm: Math.round((durationScore * 0.6 + burstScore * 0.4) * 100),
    pitch: Math.round(pitchScore * 100),
  };

  return {
    score: Math.round(score * 100),
    similarity: score,
    breakdown,
    summary: "Together mode",
  };
};

export const dailyTarget = (date: Date): NormalizedFeatures => {
  const seed = seedDaily(date);
  const rand = mulberry32(seed);
  const pick = () => 0.3 + rand() * 0.6;
  return {
    avgEnergy: pick(),
    energyVariance: pick(),
    laughBurstRate: pick(),
    avgPitch: pick(),
  };
};

export const scoreDaily = (
  user: NormalizedFeatures,
  date: Date,
  raw?: RawFeatures,
  calibration?: CalibrationProfile | null,
  difficulty?: DailyDifficultyProfile
): ScoreResult => {
  const target = dailyTarget(date);
  const calibratedUser = applyCalibration(user, calibration);
  const calibratedTarget = applyCalibration(target, calibration);
  const vectorUser = toVector(calibratedUser);
  const vectorTarget = toVector(calibratedTarget);
  const dailySigma = clamp((difficulty?.toleranceScale ?? 1) * 0.23, 0.14, 0.3);
  const cosine = clamp(cosineSimilarity(vectorUser, vectorTarget), 0, 1);
  const weighted = weightedSimilarity(calibratedUser, calibratedTarget, dailySigma);
  const quality = qualityMultiplier(user, raw);
  const similarity = clamp((cosine * 0.4 + weighted * 0.6) * quality, 0, 1);
  const breakdown = buildBreakdownImitate(
    calibratedUser,
    calibratedTarget,
    dailySigma
  );
  const insights = difficulty
    ? [
        `Difficulty: ${difficulty.level} ${difficulty.level === "Expert" ? "🔥" : difficulty.level === "Hard" ? "💪" : difficulty.level === "Normal" ? "😄" : "🌱"}`,
        difficulty.dailyStreak > 0 ? `${difficulty.dailyStreak} day streak! Keep it up! 🔥` : "Start a streak by playing daily! 📅",
      ]
    : undefined;

  return {
    score: Math.round(similarity * 100),
    similarity,
    breakdown,
    summary: "Daily mode",
    insights,
  };
};
