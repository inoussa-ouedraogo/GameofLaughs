import { buildLiveImitateCoach } from "../src/services/scoringService";
import { NormalizedFeatures } from "../src/types";
import { cosineSimilarity } from "../src/utils/math";

const makeFeatures = (value: number): NormalizedFeatures => ({
  avgEnergy: value,
  energyVariance: value,
  laughBurstRate: value,
  avgPitch: value,
});

describe("cosine similarity", () => {
  it("returns 1 for identical vectors", () => {
    expect(cosineSimilarity([1, 0, 0], [1, 0, 0])).toBeCloseTo(1, 5);
  });

  it("returns 0 for orthogonal vectors", () => {
    expect(cosineSimilarity([1, 0], [0, 1])).toBeCloseTo(0, 5);
  });

  it("returns 0 when a vector is zero", () => {
    expect(cosineSimilarity([0, 0], [0.5, 0.5])).toBe(0);
  });
});

describe("live imitate coach", () => {
  it("returns high scores for close features", () => {
    const target = makeFeatures(0.6);
    const user = makeFeatures(0.6);
    const coach = buildLiveImitateCoach(user, target);

    expect(coach.energy).toBeGreaterThanOrEqual(99);
    expect(coach.rhythm).toBeGreaterThanOrEqual(99);
    expect(coach.pitch).toBeGreaterThanOrEqual(99);
  });

  it("drops scores when user is far from target", () => {
    const target = makeFeatures(0.85);
    const user = makeFeatures(0.1);
    const coach = buildLiveImitateCoach(user, target);

    expect(coach.energy).toBeLessThan(40);
    expect(coach.rhythm).toBeLessThan(40);
    expect(coach.pitch).toBeLessThan(40);
  });
});
