import { extractFeatures, normalizeFeatures } from "../src/services/featureExtractor";
import { MeterSample } from "../src/types";

const buildSamples = (values: number[], intervalMs: number): MeterSample[] => {
  return values.map((db, index) => ({
    t: index * intervalMs,
    db,
  }));
};

describe("feature extraction", () => {
  it("extracts stable energy from flat signal", () => {
    const samples = buildSamples(Array(10).fill(-30), 100);
    const features = extractFeatures(samples, 900);
    expect(features.avgEnergy).toBeCloseTo(-30, 1);
    expect(features.energyVariance).toBeCloseTo(0, 1);
    expect(features.laughBurstRate).toBe(0);
  });

  it("detects bursts in spiky signal", () => {
    const samples = buildSamples([-50, -8, -50, -8, -50, -8, -50], 120);
    const features = extractFeatures(samples, 720);
    expect(features.laughBurstRate).toBeGreaterThan(0);
  });

  it("normalizes within 0-1 range", () => {
    const raw = {
      avgEnergy: -20,
      energyVariance: 50,
      laughBurstRate: 3,
      avgPitch: 3,
      durationSec: 2,
    };
    const normalized = normalizeFeatures(raw);
    expect(normalized.avgEnergy).toBeGreaterThanOrEqual(0);
    expect(normalized.avgEnergy).toBeLessThanOrEqual(1);
  });
});
