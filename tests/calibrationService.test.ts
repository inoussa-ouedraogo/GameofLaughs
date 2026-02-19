import {
  applyCalibration,
  CALIBRATION_REQUIRED_SAMPLES,
  isCalibrationReady,
  updateCalibrationProfile,
} from "../src/services/calibrationService";
import { NormalizedFeatures } from "../src/types";

const featureSample = (value: number): NormalizedFeatures => ({
  avgEnergy: value,
  energyVariance: value,
  laughBurstRate: value,
  avgPitch: value,
});

describe("calibration service", () => {
  it("creates and updates calibration profile bounds", () => {
    const first = featureSample(0.2);
    const second = featureSample(0.7);
    const profileOne = updateCalibrationProfile(null, first);
    const profileTwo = updateCalibrationProfile(profileOne, second);

    expect(profileOne.sampleCount).toBe(1);
    expect(profileOne.min.avgEnergy).toBeCloseTo(0.2, 5);
    expect(profileOne.max.avgEnergy).toBeCloseTo(0.2, 5);
    expect(profileTwo.sampleCount).toBe(2);
    expect(profileTwo.min.avgEnergy).toBeCloseTo(0.2, 5);
    expect(profileTwo.max.avgEnergy).toBeCloseTo(0.7, 5);
    expect(typeof profileTwo.updatedAt).toBe("string");
  });

  it("is only ready after required sample count", () => {
    let profile = updateCalibrationProfile(null, featureSample(0.2));
    while (profile.sampleCount < CALIBRATION_REQUIRED_SAMPLES - 1) {
      profile = updateCalibrationProfile(profile, featureSample(0.4));
    }
    expect(isCalibrationReady(profile)).toBe(false);

    profile = updateCalibrationProfile(profile, featureSample(0.6));
    expect(isCalibrationReady(profile)).toBe(true);
  });

  it("returns unchanged features while calibration is not ready", () => {
    const profile = updateCalibrationProfile(null, featureSample(0.3));
    const input = featureSample(0.5);
    expect(applyCalibration(input, profile)).toEqual(input);
  });

  it("projects features into personalized range when calibration is ready", () => {
    let profile = updateCalibrationProfile(null, featureSample(0.2));
    profile = updateCalibrationProfile(profile, featureSample(0.4));
    profile = updateCalibrationProfile(profile, featureSample(0.6));

    const low = applyCalibration(featureSample(0.2), profile);
    const high = applyCalibration(featureSample(0.6), profile);
    const below = applyCalibration(featureSample(0), profile);
    const above = applyCalibration(featureSample(1), profile);

    expect(low.avgEnergy).toBeLessThan(high.avgEnergy);
    expect(low.avgPitch).toBeLessThan(high.avgPitch);
    expect(below.avgEnergy).toBe(0);
    expect(above.avgEnergy).toBe(1);
  });
});
