import { MeterSample, NormalizedFeatures, RawFeatures } from "../types";
import { clamp, mean, normalizeRange, variance } from "../utils/math";

const DEFAULT_DB_FLOOR = -60;

const RANGES = {
  avgEnergy: { min: -50, max: -5 },
  energyVariance: { min: 0, max: 200 },
  laughBurstRate: { min: 0, max: 6 },
  avgPitch: { min: 0.8, max: 6 },
};

const estimateModulationHz = (values: number[], intervalSec: number): number => {
  if (values.length < 6 || intervalSec <= 0) {
    return 0;
  }
  const avg = mean(values);
  const centered = values.map((value) => value - avg);
  const varianceValue = variance(centered, 0);
  const std = Math.sqrt(varianceValue);
  if (std < 0.001) {
    return 0;
  }
  const normalized = centered.map((value) => value / std);
  const minLag = Math.max(2, Math.round(0.2 / intervalSec));
  const maxLag = Math.min(
    normalized.length - 2,
    Math.round(1.2 / intervalSec)
  );
  let bestLag = 0;
  let bestScore = 0;
  for (let lag = minLag; lag <= maxLag; lag += 1) {
    let sum = 0;
    const n = normalized.length - lag;
    for (let i = 0; i < n; i += 1) {
      sum += normalized[i] * normalized[i + lag];
    }
    const score = sum / n;
    if (score > bestScore) {
      bestScore = score;
      bestLag = lag;
    }
  }
  if (bestLag === 0 || bestScore < 0.1) {
    return 0;
  }
  return 1 / (bestLag * intervalSec);
};

const detectBurstRate = (
  values: number[],
  timestamps: number[],
  durationSec: number
): number => {
  if (values.length === 0 || durationSec <= 0) {
    return 0;
  }
  const avg = mean(values);
  const std = Math.sqrt(variance(values, avg));
  const threshold = avg + Math.max(std * 0.75, 3);
  let bursts = 0;
  let lastBurstTime = -Infinity;
  const minGapSec = 0.25;
  for (let i = 0; i < values.length; i += 1) {
    const db = values[i];
    const timeSec = timestamps[i] / 1000;
    const isPeak = db > threshold;
    if (isPeak && timeSec - lastBurstTime >= minGapSec) {
      bursts += 1;
      lastBurstTime = timeSec;
    }
  }
  return bursts / durationSec;
};

export const extractFeatures = (
  samples: MeterSample[],
  durationMs: number
): RawFeatures => {
  if (!samples.length) {
    return {
      avgEnergy: DEFAULT_DB_FLOOR,
      energyVariance: 0,
      laughBurstRate: 0,
      avgPitch: 0,
      durationSec: durationMs / 1000,
    };
  }

  const dbValues = samples.map((sample) =>
    clamp(sample.db ?? DEFAULT_DB_FLOOR, DEFAULT_DB_FLOOR, 0)
  );
  const timestamps = samples.map((sample) => sample.t);
  const avgEnergy = mean(dbValues);
  const energyVariance = variance(dbValues, avgEnergy);
  const durationSec = Math.max(durationMs / 1000, 0.1);

  const intervals: number[] = [];
  for (let i = 1; i < timestamps.length; i += 1) {
    intervals.push(Math.max(1, timestamps[i] - timestamps[i - 1]));
  }
  const intervalMs = intervals.length ? mean(intervals) : 100;
  const intervalSec = intervalMs / 1000;

  const laughBurstRate = detectBurstRate(dbValues, timestamps, durationSec);
  const avgPitch = estimateModulationHz(dbValues, intervalSec);

  return {
    avgEnergy,
    energyVariance,
    laughBurstRate,
    avgPitch,
    durationSec,
  };
};

export const normalizeFeatures = (features: RawFeatures): NormalizedFeatures => {
  return {
    avgEnergy: normalizeRange(
      features.avgEnergy,
      RANGES.avgEnergy.min,
      RANGES.avgEnergy.max
    ),
    energyVariance: normalizeRange(
      features.energyVariance,
      RANGES.energyVariance.min,
      RANGES.energyVariance.max
    ),
    laughBurstRate: normalizeRange(
      features.laughBurstRate,
      RANGES.laughBurstRate.min,
      RANGES.laughBurstRate.max
    ),
    avgPitch: normalizeRange(
      features.avgPitch,
      RANGES.avgPitch.min,
      RANGES.avgPitch.max
    ),
  };
};

export const featureRanges = RANGES;
