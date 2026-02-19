import { dailyTarget, scoreDaily } from "../src/services/scoringService";
import { DailyDifficultyProfile, NormalizedFeatures } from "../src/types";

const withOffset = (base: NormalizedFeatures, offset: number): NormalizedFeatures => ({
  avgEnergy: Math.min(1, Math.max(0, base.avgEnergy + offset)),
  energyVariance: Math.min(1, Math.max(0, base.energyVariance + offset)),
  laughBurstRate: Math.min(1, Math.max(0, base.laughBurstRate + offset)),
  avgPitch: Math.min(1, Math.max(0, base.avgPitch + offset)),
});

const easyProfile: DailyDifficultyProfile = {
  level: "Easy",
  intensity: 0.05,
  toleranceScale: 1.15,
  dailyStreak: 0,
  recentAverage: 0,
  sampleCount: 0,
  nextLevelHint: "To reach Normal: at least 2 Daily runs and average 60+.",
};

const hardProfile: DailyDifficultyProfile = {
  level: "Expert",
  intensity: 0.95,
  toleranceScale: 0.72,
  dailyStreak: 9,
  recentAverage: 89,
  sampleCount: 20,
  nextLevelHint: "Max difficulty reached.",
};

describe("adaptive daily scoring", () => {
  it("scores the same attempt lower at higher difficulty", () => {
    const date = new Date("2026-02-14T10:00:00.000Z");
    const target = dailyTarget(date);
    const user = withOffset(target, 0.16);

    const easy = scoreDaily(user, date, undefined, null, easyProfile);
    const hard = scoreDaily(user, date, undefined, null, hardProfile);

    expect(easy.score).toBeGreaterThan(hard.score);
    expect(easy.breakdown.energy).toBeGreaterThanOrEqual(hard.breakdown.energy);
    expect(easy.breakdown.rhythm).toBeGreaterThanOrEqual(hard.breakdown.rhythm);
    expect(easy.breakdown.pitch).toBeGreaterThanOrEqual(hard.breakdown.pitch);
  });
});
