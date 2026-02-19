import { CalibrationProfile, NormalizedFeatures } from "../types";
import { clamp, normalizeRange } from "../utils/math";

export const CALIBRATION_REQUIRED_SAMPLES = 3;
const MIN_SPAN = 0.2;
const RANGE_PADDING_RATIO = 0.25;

export const isCalibrationReady = (
  profile?: CalibrationProfile | null
): profile is CalibrationProfile => {
  return !!profile && profile.sampleCount >= CALIBRATION_REQUIRED_SAMPLES;
};

export const createCalibrationProfile = (
  sample: NormalizedFeatures
): CalibrationProfile => {
  return {
    sampleCount: 1,
    min: { ...sample },
    max: { ...sample },
    updatedAt: new Date().toISOString(),
  };
};

export const updateCalibrationProfile = (
  profile: CalibrationProfile | null,
  sample: NormalizedFeatures
): CalibrationProfile => {
  if (!profile) {
    return createCalibrationProfile(sample);
  }

  return {
    sampleCount: profile.sampleCount + 1,
    min: {
      avgEnergy: Math.min(profile.min.avgEnergy, sample.avgEnergy),
      energyVariance: Math.min(
        profile.min.energyVariance,
        sample.energyVariance
      ),
      laughBurstRate: Math.min(
        profile.min.laughBurstRate,
        sample.laughBurstRate
      ),
      avgPitch: Math.min(profile.min.avgPitch, sample.avgPitch),
    },
    max: {
      avgEnergy: Math.max(profile.max.avgEnergy, sample.avgEnergy),
      energyVariance: Math.max(
        profile.max.energyVariance,
        sample.energyVariance
      ),
      laughBurstRate: Math.max(
        profile.max.laughBurstRate,
        sample.laughBurstRate
      ),
      avgPitch: Math.max(profile.max.avgPitch, sample.avgPitch),
    },
    updatedAt: new Date().toISOString(),
  };
};

const projectFeature = (value: number, min: number, max: number): number => {
  const rawSpan = Math.max(0, max - min);
  const span = Math.max(rawSpan, MIN_SPAN);
  const paddedMin = clamp(min - span * RANGE_PADDING_RATIO, 0, 1);
  const paddedMax = clamp(max + span * RANGE_PADDING_RATIO, 0, 1);
  return normalizeRange(value, paddedMin, paddedMax);
};

export const applyCalibration = (
  features: NormalizedFeatures,
  profile?: CalibrationProfile | null
): NormalizedFeatures => {
  if (!isCalibrationReady(profile)) {
    return features;
  }
  return {
    avgEnergy: projectFeature(
      features.avgEnergy,
      profile.min.avgEnergy,
      profile.max.avgEnergy
    ),
    energyVariance: projectFeature(
      features.energyVariance,
      profile.min.energyVariance,
      profile.max.energyVariance
    ),
    laughBurstRate: projectFeature(
      features.laughBurstRate,
      profile.min.laughBurstRate,
      profile.max.laughBurstRate
    ),
    avgPitch: projectFeature(
      features.avgPitch,
      profile.min.avgPitch,
      profile.max.avgPitch
    ),
  };
};
